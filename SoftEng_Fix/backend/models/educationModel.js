const { pool } = require('../config/db');

// Create the table
const createEducationTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS education (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      category VARCHAR(100),
      image_url TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
};

createEducationTable();

const EducationModel = {
  getAll: () => {
    return pool.query(`SELECT * FROM education ORDER BY created_at DESC`);
  },

  createEducation: (title, content, category, image_url) => {
    return pool.query(
      `INSERT INTO education (title, content, category, image_url)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [title, content, category, image_url]
    );
  },

  findByCategory: (category) => {
    return pool.query(
      `SELECT * FROM education WHERE category = $1`,
      [category]
    );
  }
};

module.exports = EducationModel;
