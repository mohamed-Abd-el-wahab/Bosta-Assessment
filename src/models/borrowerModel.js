const pool = require('../config/database');

const borrowerModel = {
  create: async (borrowerData) => {
    const { name, email } = borrowerData;
    const result = await pool.query(
      'INSERT INTO borrowers (name, email) VALUES ($1, $2) RETURNING *',
      [name, email]
    );
    return result.rows[0];
  },

  findAll: async (page = 1, limit = 10) => {
    const offset = (page - 1) * limit;
    const [borrowers, count] = await Promise.all([
      pool.query('SELECT * FROM borrowers ORDER BY id LIMIT $1 OFFSET $2', [limit, offset]),
      pool.query('SELECT COUNT(*) FROM borrowers')
    ]);

    return {
      borrowers: borrowers.rows,
      total: parseInt(count.rows[0].count, 10)
    };
  },

  findById: async (id) => {
    const result = await pool.query('SELECT * FROM borrowers WHERE id = $1', [id]);
    return result.rows[0];
  },

  update: async (id, borrowerData) => {
    const { name, email } = borrowerData;
    const result = await pool.query(
      `
        UPDATE borrowers
        SET name = $1, email = $2, updated_at = CURRENT_TIMESTAMP
        WHERE id = $3
        RETURNING *
      `,
      [name, email, id]
    );
    return result.rows[0];
  },

  remove: async (id) => {
    await pool.query('DELETE FROM borrowers WHERE id = $1', [id]);
  }
};

module.exports = borrowerModel;
