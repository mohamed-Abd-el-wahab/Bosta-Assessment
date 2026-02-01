const pool = require('../config/database');

const userModel = {
  create: async (email, passwordHash, role = 'admin') => {
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, email, role',
      [email, passwordHash, role]
    );
    return result.rows[0];
  },

  findByEmail: async (email) => {
    const result = await pool.query(
      'SELECT id, email, role, password_hash FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  }
};

module.exports = userModel;
