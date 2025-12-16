const { pool } = require('../config/db');

// Create table if not exists
const createUserTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
};

createUserTable();

// Model functions
const UserModel = {
  createUser: (name, email, password) => {
    return pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name, email, password]
    );
  },

  findByEmail: (email) => {
    return pool.query(
      `SELECT * FROM users WHERE email = $1`,
      [email]
    );
  }
};

module.exports = UserModel;
