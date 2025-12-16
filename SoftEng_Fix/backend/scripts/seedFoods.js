const { pool } = require('../config/db');
const fs = require('fs');
const path = require('path');

async function seed() {
  try {
    const filePath = path.join(__dirname, "../data/foods.json");
    const jsonData = fs.readFileSync(filePath, "utf8");
    const foods = JSON.parse(jsonData);

    for (let f of foods) {
      await pool.query(
        `INSERT INTO foods (name, category, calories, protein, carbs, fat, image_url, description)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          f.name,
          f.category,
          f.calories,
          f.protein,
          f.carbs,
          f.fat,
          f.image_url,
          f.description
        ]
      );
    }

    console.log("Foods seeded successfully from JSON!");
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

seed();
