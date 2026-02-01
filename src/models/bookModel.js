const pool = require('../config/database');

const bookModel = {
  create: async (bookData) => {
    const { title, author, isbn, available_quantity, shelf_location } = bookData;
    const query = `
      INSERT INTO books (title, author, isbn, available_quantity, shelf_location)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const result = await pool.query(query, [title, author, isbn, available_quantity, shelf_location]);
    return result.rows[0];
  },

  findAll: async (page = 1, limit = 10, search = '') => {
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM books';
    let countQuery = 'SELECT COUNT(*) FROM books';
    const params = [];

    if (search) {
      query += ' WHERE title ILIKE $1 OR author ILIKE $1 OR isbn = $2';
      countQuery += ' WHERE title ILIKE $1 OR author ILIKE $1 OR isbn = $2';
      params.push(`%${search}%`, search);
    }

    query += ` ORDER BY id LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const [books, count] = await Promise.all([
      pool.query(query, params),
      pool.query(countQuery, search ? [`%${search}%`, search] : [])
    ]);

    return {
      books: books.rows,
      total: parseInt(count.rows[0].count, 10)
    };
  },

  findById: async (id) => {
    const result = await pool.query('SELECT * FROM books WHERE id = $1', [id]);
    return result.rows[0];
  },

  update: async (id, bookData) => {
    const { title, author, isbn, available_quantity, shelf_location } = bookData;
    const query = `
      UPDATE books
      SET title = $1, author = $2, isbn = $3, available_quantity = $4,
          shelf_location = $5, updated_at = CURRENT_TIMESTAMP
      WHERE id = $6
      RETURNING *
    `;
    const result = await pool.query(query, [title, author, isbn, available_quantity, shelf_location, id]);
    return result.rows[0];
  },

  remove: async (id) => {
    await pool.query('DELETE FROM books WHERE id = $1', [id]);
  }
};

module.exports = bookModel;
