const pool = require('../config/database');

const borrowModel = {
  checkout: async (borrowData) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { book_id, borrower_id, due_date } = borrowData;

      const bookResult = await client.query(
        'SELECT id, available_quantity FROM books WHERE id = $1 FOR UPDATE',
        [book_id]
      );

      if (!bookResult.rows[0]) {
        const err = new Error('Book not found');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }

      if (bookResult.rows[0].available_quantity <= 0) {
        const err = new Error('Book is currently not available for borrowing');
        err.status = 409;
        err.code = 'BOOK_UNAVAILABLE';
        throw err;
      }

      const borrowerResult = await client.query(
        'SELECT id FROM borrowers WHERE id = $1',
        [borrower_id]
      );

      if (!borrowerResult.rows[0]) {
        const err = new Error('Borrower not found');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }

      const borrowResult = await client.query(
        `
          INSERT INTO borrows (book_id, borrower_id, due_date)
          VALUES ($1, $2, $3)
          RETURNING *
        `,
        [book_id, borrower_id, due_date]
      );

      await client.query(
        'UPDATE books SET available_quantity = available_quantity - 1 WHERE id = $1',
        [book_id]
      );

      await client.query('COMMIT');
      return borrowResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  return: async (borrowId) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const borrowResult = await client.query(
        'SELECT * FROM borrows WHERE id = $1 FOR UPDATE',
        [borrowId]
      );

      if (!borrowResult.rows[0]) {
        const err = new Error('Borrow record not found');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }

      const borrow = borrowResult.rows[0];

      if (borrow.status === 'returned') {
        const err = new Error('Book already returned');
        err.status = 409;
        err.code = 'ALREADY_RETURNED';
        throw err;
      }

      const updateResult = await client.query(
        `
          UPDATE borrows
          SET return_date = CURRENT_DATE, status = 'returned'
          WHERE id = $1
          RETURNING *
        `,
        [borrowId]
      );

      await client.query(
        'UPDATE books SET available_quantity = available_quantity + 1 WHERE id = $1',
        [borrow.book_id]
      );

      await client.query('COMMIT');
      return updateResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  findByBorrower: async (borrowerId) => {
    const result = await pool.query(
      `
        SELECT b.*, bk.title, bk.author, bk.isbn
        FROM borrows b
        JOIN books bk ON b.book_id = bk.id
        WHERE b.borrower_id = $1 AND b.status IN ('borrowed', 'overdue')
        ORDER BY b.due_date
      `,
      [borrowerId]
    );
    return result.rows;
  },

  findOverdue: async () => {
    const result = await pool.query(
      `
        SELECT
          b.*,
          bk.title AS book_title,
          bk.author AS book_author,
          br.name AS borrower_name,
          br.email AS borrower_email,
          CURRENT_DATE - b.due_date AS days_overdue
        FROM borrows b
        JOIN books bk ON b.book_id = bk.id
        JOIN borrowers br ON b.borrower_id = br.id
        WHERE b.status IN ('borrowed', 'overdue') AND b.due_date < CURRENT_DATE
        ORDER BY b.due_date
      `
    );
    return result.rows;
  }
};

module.exports = borrowModel;
