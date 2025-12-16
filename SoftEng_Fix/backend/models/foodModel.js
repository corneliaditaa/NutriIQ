const { pool } = require('../config/db');

// Create table if not exists
const createFoodTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS foods (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      category VARCHAR(100),
      calories INT,
      protein FLOAT,
      carbs FLOAT,
      fat FLOAT,
      image_url TEXT,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
};

createFoodTable();

// Model functions
const FoodModel = {
  getAll: () => {
    return pool.query(`SELECT * FROM foods ORDER BY created_at DESC`);
  },

  createFood: (name, category, calories, protein, carbs, fat, image_url, description) => {
    return pool.query(
      `INSERT INTO foods (name, category, calories, protein, carbs, fat, image_url, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [name, category, calories, protein, carbs, fat, image_url, description]
    );
  },

  findByCategory: (category) => {
    return pool.query(
      `SELECT * FROM foods WHERE category = $1`,
      [category]
    );
  },

  findTop: (limit = 5) => {
    return pool.query(
      `SELECT * FROM foods LIMIT $1`,
      [limit]
    );
  }
};

module.exports = FoodModel;
