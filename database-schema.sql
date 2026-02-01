-- ============================================================================
-- Library Management System - Database Schema
-- PostgreSQL 15+
-- ============================================================================

-- Drop existing tables if they exist (for clean setup)
DROP TABLE IF EXISTS borrows CASCADE;
DROP TABLE IF EXISTS books CASCADE;
DROP TABLE IF EXISTS borrowers CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================================
-- Table: books
-- Purpose: Store book inventory information
-- ============================================================================
CREATE TABLE books (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    isbn VARCHAR(13) UNIQUE NOT NULL,
    available_quantity INTEGER NOT NULL DEFAULT 0 CHECK (available_quantity >= 0),
    shelf_location VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Performance indexes for books table
CREATE INDEX idx_books_title ON books(title);
CREATE INDEX idx_books_author ON books(author);
CREATE INDEX idx_books_isbn ON books(isbn);
CREATE INDEX idx_books_title_author ON books(title, author); -- Composite for combined search

-- Comments
COMMENT ON TABLE books IS 'Library book inventory';
COMMENT ON COLUMN books.isbn IS '13-digit International Standard Book Number';
COMMENT ON COLUMN books.available_quantity IS 'Number of copies currently available for borrowing';
COMMENT ON COLUMN books.shelf_location IS 'Physical location in library (e.g., A-12, B-05)';

-- ============================================================================
-- Table: borrowers
-- Purpose: Store library member information
-- ============================================================================
CREATE TABLE borrowers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    registered_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Performance indexes for borrowers table
CREATE INDEX idx_borrowers_email ON borrowers(email);
CREATE INDEX idx_borrowers_name ON borrowers(name);

-- Comments
COMMENT ON TABLE borrowers IS 'Library members who can borrow books';
COMMENT ON COLUMN borrowers.email IS 'Unique email address for borrower identification';
COMMENT ON COLUMN borrowers.registered_date IS 'Date when borrower joined the library';

-- ============================================================================
-- Table: borrows
-- Purpose: Track book borrowing transactions and history
-- ============================================================================
CREATE TABLE borrows (
    id SERIAL PRIMARY KEY,
    book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    borrower_id INTEGER NOT NULL REFERENCES borrowers(id) ON DELETE CASCADE,
    checkout_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    return_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'borrowed' 
        CHECK (status IN ('borrowed', 'returned', 'overdue')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Business constraints
    CONSTRAINT check_due_date CHECK (due_date > checkout_date),
    CONSTRAINT check_return_date CHECK (return_date IS NULL OR return_date >= checkout_date)
);

-- Performance indexes for borrows table (optimized for read operations)
CREATE INDEX idx_borrows_book_id ON borrows(book_id);
CREATE INDEX idx_borrows_borrower_id ON borrows(borrower_id);
CREATE INDEX idx_borrows_status ON borrows(status);
CREATE INDEX idx_borrows_due_date ON borrows(due_date);
CREATE INDEX idx_borrows_checkout_date ON borrows(checkout_date);

-- Composite indexes for common query patterns
CREATE INDEX idx_borrows_borrower_status ON borrows(borrower_id, status);
CREATE INDEX idx_borrows_book_status ON borrows(book_id, status);
CREATE INDEX idx_borrows_status_due_date ON borrows(status, due_date); -- For overdue queries

-- Comments
COMMENT ON TABLE borrows IS 'Book borrowing transactions and history';
COMMENT ON COLUMN borrows.status IS 'Current status: borrowed (active), returned (completed), overdue (past due date)';
COMMENT ON COLUMN borrows.due_date IS 'Date by which book must be returned';
COMMENT ON COLUMN borrows.return_date IS 'Actual date book was returned (NULL if not yet returned)';

-- ============================================================================
-- Table: users
-- Purpose: Store admin/librarian authentication credentials
-- ============================================================================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'admin' 
        CHECK (role IN ('admin', 'librarian')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Performance index
CREATE INDEX idx_users_email ON users(email);

-- Comments
COMMENT ON TABLE users IS 'System users for authentication (admins and librarians)';
COMMENT ON COLUMN users.password_hash IS 'bcrypt hashed password';
COMMENT ON COLUMN users.role IS 'User role: admin (full access) or librarian (limited access)';

-- ============================================================================
-- Trigger: Update updated_at timestamp automatically
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to books table
CREATE TRIGGER update_books_updated_at
    BEFORE UPDATE ON books
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Apply trigger to borrowers table
CREATE TRIGGER update_borrowers_updated_at
    BEFORE UPDATE ON borrowers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- Function: Check and update overdue borrows
-- Purpose: Automatically mark borrows as overdue when due date passes
-- ============================================================================
CREATE OR REPLACE FUNCTION update_overdue_borrows()
RETURNS INTEGER AS $$
DECLARE
    updated_count INTEGER;
BEGIN
    UPDATE borrows
    SET status = 'overdue'
    WHERE status = 'borrowed'
      AND due_date < CURRENT_DATE
      AND return_date IS NULL;
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RETURN updated_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- View: Active Borrows (currently borrowed books)
-- ============================================================================
CREATE OR REPLACE VIEW active_borrows AS
SELECT 
    b.id AS borrow_id,
    b.checkout_date,
    b.due_date,
    b.status,
    CURRENT_DATE - b.due_date AS days_overdue,
    bk.id AS book_id,
    bk.title AS book_title,
    bk.author AS book_author,
    bk.isbn,
    br.id AS borrower_id,
    br.name AS borrower_name,
    br.email AS borrower_email
FROM borrows b
JOIN books bk ON b.book_id = bk.id
JOIN borrowers br ON b.borrower_id = br.id
WHERE b.status IN ('borrowed', 'overdue')
ORDER BY b.due_date ASC;

COMMENT ON VIEW active_borrows IS 'Currently active borrows with book and borrower details';

-- ============================================================================
-- View: Overdue Borrows
-- ============================================================================
CREATE OR REPLACE VIEW overdue_borrows AS
SELECT 
    b.id AS borrow_id,
    b.checkout_date,
    b.due_date,
    CURRENT_DATE - b.due_date AS days_overdue,
    bk.title AS book_title,
    bk.author AS book_author,
    bk.isbn,
    br.name AS borrower_name,
    br.email AS borrower_email
FROM borrows b
JOIN books bk ON b.book_id = bk.id
JOIN borrowers br ON b.borrower_id = br.id
WHERE b.status = 'overdue'
   OR (b.status = 'borrowed' AND b.due_date < CURRENT_DATE)
ORDER BY b.due_date ASC;

COMMENT ON VIEW overdue_borrows IS 'All overdue borrows with borrower and book information';

-- ============================================================================
-- View: Borrowing Statistics
-- ============================================================================
CREATE OR REPLACE VIEW borrowing_statistics AS
SELECT 
    COUNT(*) AS total_borrows,
    COUNT(*) FILTER (WHERE status = 'borrowed') AS currently_borrowed,
    COUNT(*) FILTER (WHERE status = 'returned') AS total_returned,
    COUNT(*) FILTER (WHERE status = 'overdue') AS currently_overdue,
    AVG(CASE 
        WHEN return_date IS NOT NULL 
        THEN return_date - checkout_date 
    END) AS avg_borrow_duration_days
FROM borrows;

COMMENT ON VIEW borrowing_statistics IS 'Overall borrowing statistics and metrics';

-- ============================================================================
-- Sample Data (for testing)
-- ============================================================================

-- Insert sample books
INSERT INTO books (title, author, isbn, available_quantity, shelf_location) VALUES
('The Great Gatsby', 'F. Scott Fitzgerald', '9780743273565', 5, 'A-12'),
('To Kill a Mockingbird', 'Harper Lee', '9780061120084', 3, 'A-15'),
('1984', 'George Orwell', '9780451524935', 4, 'B-08'),
('Pride and Prejudice', 'Jane Austen', '9780141439518', 2, 'C-04'),
('The Catcher in the Rye', 'J.D. Salinger', '9780316769174', 3, 'A-20'),
('Animal Farm', 'George Orwell', '9780451526342', 6, 'B-09'),
('Brave New World', 'Aldous Huxley', '9780060850524', 4, 'B-11'),
('The Hobbit', 'J.R.R. Tolkien', '9780547928227', 5, 'D-03'),
('Harry Potter and the Sorcerer''s Stone', 'J.K. Rowling', '9780439708180', 8, 'D-10'),
('The Lord of the Rings', 'J.R.R. Tolkien', '9780544003415', 3, 'D-05');

-- Insert sample borrowers
INSERT INTO borrowers (name, email, registered_date) VALUES
('John Doe', 'john.doe@email.com', '2024-01-15'),
('Jane Smith', 'jane.smith@email.com', '2024-02-20'),
('Bob Johnson', 'bob.johnson@email.com', '2024-03-10'),
('Alice Williams', 'alice.williams@email.com', '2024-04-05'),
('Charlie Brown', 'charlie.brown@email.com', '2024-05-12');

-- Insert sample borrows (mix of active, returned, and overdue)
INSERT INTO borrows (book_id, borrower_id, checkout_date, due_date, return_date, status) VALUES
-- Active borrows
(1, 1, CURRENT_DATE - INTERVAL '5 days', CURRENT_DATE + INTERVAL '9 days', NULL, 'borrowed'),
(3, 2, CURRENT_DATE - INTERVAL '3 days', CURRENT_DATE + INTERVAL '11 days', NULL, 'borrowed'),
(5, 3, CURRENT_DATE - INTERVAL '1 day', CURRENT_DATE + INTERVAL '13 days', NULL, 'borrowed'),

-- Overdue borrows
(2, 1, CURRENT_DATE - INTERVAL '20 days', CURRENT_DATE - INTERVAL '6 days', NULL, 'overdue'),
(4, 4, CURRENT_DATE - INTERVAL '18 days', CURRENT_DATE - INTERVAL '4 days', NULL, 'overdue'),

-- Returned borrows
(6, 2, CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE - INTERVAL '16 days', CURRENT_DATE - INTERVAL '15 days', 'returned'),
(7, 3, CURRENT_DATE - INTERVAL '25 days', CURRENT_DATE - INTERVAL '11 days', CURRENT_DATE - INTERVAL '10 days', 'returned'),
(8, 5, CURRENT_DATE - INTERVAL '20 days', CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE - INTERVAL '5 days', 'returned');

-- Insert sample admin user (password: 'admin123', hashed with bcrypt)
-- Note: In production, this should be created through the application
INSERT INTO users (email, password_hash, role) VALUES
('admin@library.com', '$2b$10$YourHashedPasswordHere', 'admin');

-- ============================================================================
-- Verification Queries
-- ============================================================================

-- Check table counts
SELECT 
    'books' AS table_name, COUNT(*) AS record_count FROM books
UNION ALL
SELECT 'borrowers', COUNT(*) FROM borrowers
UNION ALL
SELECT 'borrows', COUNT(*) FROM borrows
UNION ALL
SELECT 'users', COUNT(*) FROM users;

-- Check active borrows
SELECT * FROM active_borrows;

-- Check overdue borrows
SELECT * FROM overdue_borrows;

-- Check borrowing statistics
SELECT * FROM borrowing_statistics;

-- ============================================================================
-- Database Maintenance Recommendations
-- ============================================================================

-- Run VACUUM ANALYZE periodically to maintain performance
-- VACUUM ANALYZE;

-- Reindex tables if performance degrades over time
-- REINDEX TABLE books;
-- REINDEX TABLE borrowers;
-- REINDEX TABLE borrows;

-- Update overdue status regularly (can be scheduled as cron job)
-- SELECT update_overdue_borrows();

-- ============================================================================
-- End of Schema
-- ============================================================================
