const { pool } = require('../config/db');

// Create table if not exists
const createRecommendationTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS food_intake (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE CASCADE,
      food_id INT REFERENCES foods(id) ON DELETE CASCADE,
      quantity FLOAT DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
};

createRecommendationTable();

// Model functions
const RecommendationModel = {
  addFoodIntake: (user_id, food_id, quantity) => {
    return pool.query(
      `INSERT INTO food_intake (user_id, food_id, quantity)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [user_id, food_id, quantity]
    );
  },

  getUserFoodHistory: (user_id) => {
    return pool.query(
      `SELECT fi.*, f.name, f.calories, f.protein, f.carbs, f.fat
       FROM food_intake fi
       JOIN foods f ON fi.food_id = f.id
       WHERE fi.user_id = $1
       ORDER BY fi.created_at DESC`,
      [user_id]
    );
  },

  getTopFoodsForRecommendation: () => {
    return pool.query(`
      SELECT * FROM foods
      ORDER BY calories ASC  -- example rule
      LIMIT 5;
    `);
  }
};

module.exports = RecommendationModel;
