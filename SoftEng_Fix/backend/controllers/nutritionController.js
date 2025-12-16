const { pool } = require('../config/db');

const getAllNutrition = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM nutrition ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch nutrition content' });
  }
};

const addNutrition = async (req, res) => {
  const { title, description, category, image_url } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO nutrition (title, description, category, image_url) VALUES ($1, $2, $3, $4) RETURNING *',
      [title, description, category, image_url]
    );
    res.status(201).json({ message: 'Nutrition added', nutrition: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to add nutrition' });
  }
};

const getDashboardData = async (req, res) => {
  try {
    const userId = req.user.id;

    const profileRes = await global.pgPool.query(
      "SELECT display_name FROM user_profiles WHERE user_id = $1",
      [userId]
    );

    const displayName = profileRes.rows[0]?.display_name || "";

    // SUM TODAY'S FOOD LOGS
    const result = await global.pgPool.query(`
      SELECT 
        COALESCE(SUM(calories), 0) AS calories,
        COALESCE(SUM(carbs), 0) AS carbs,
        COALESCE(SUM(protein), 0) AS protein,
        COALESCE(SUM(fat), 0) AS fat
      FROM food_logs
      WHERE user_id = $1
      AND DATE(created_at) = CURRENT_DATE
    `, [userId]);

    const {
      calories,
      carbs,
      protein,
      fat
    } = result.rows[0];

    // DAILY TARGETS
    const caloriesMax = 2000;
    const carbsMax = 250;
    const proteinMax = 120;
    const fatMax = 60;

    res.json({
      success: true,
      user: {
        display_name: displayName
      },
      caloriesLeft: Math.max(caloriesMax - calories, 0),
      caloriesMax,
      carbsNow: carbs,
      carbsMax,
      proteinNow: protein,
      proteinMax,
      fatNow: fat,
      fatMax
    });

  } catch (err) {
    console.error("DASHBOARD ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

const USDA_API_KEY = "fa3QVIQMDV5zxlOi2NI5QuQo8XrhHth5hLQvUKwB";

const addFoodLog = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { food_name, weight } = req.body;

    console.log("HIT addFoodLog:", { userId, food_name, weight });

    if (!food_name || !weight) {
      console.log("VALIDATION FAIL");
      return res.status(400).json({
        success: false,
        message: "Food name and weight are required"
      });
    }

    // SEARCH FOOD FROM USDA
    const searchUrl = `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(
      food_name
    )}&pageSize=1&api_key=${USDA_API_KEY}`;

    console.log("USDA URL:", searchUrl);

    const searchRes = await fetch(searchUrl);
    console.log("USDA STATUS:", searchRes.status);

    const searchData = await searchRes.json();
    console.log("USDA FIRST FOOD:", searchData.foods?.[0]);

    if (!searchData.foods || searchData.foods.length === 0) {
      console.log("NO FOODS FOUND");
      return res.status(404).json({
        success: false,
        message: "Food not found in USDA database"
      });
    }

    const nutrients = searchData.foods[0].foodNutrients || [];
    console.log("USDA NUTRIENTS:", nutrients);

    const getNutrientById = (id) => {
      const item = nutrients.find((n) => n.nutrientId === id);
      return item ? Number(item.value) : 0;
    };

    const caloriesPer100g = getNutrientById(1008); // Energy (kcal)
    const carbsPer100g = getNutrientById(1005);    // Carbs
    const proteinPer100g = getNutrientById(1003);  // Protein
    const fatPer100g = getNutrientById(1004);      // Fat

    const factor = Number(weight) / 100;

    const calories = Math.round(caloriesPer100g * factor);
    const carbs = Math.round(carbsPer100g * factor);
    const protein = Math.round(proteinPer100g * factor);
    const fat = Math.round(fatPer100g * factor);

    console.log("FINAL NUTRIENTS:", {
      caloriesPer100g,
      carbsPer100g,
      proteinPer100g,
      fatPer100g,
      calories,
      carbs,
      protein,
      fat
    });

    await global.pgPool.query(
      `
      INSERT INTO food_logs
      (user_id, food_name, weight, calories, carbs, protein, fat)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      `,
      [userId, food_name, weight, calories, carbs, protein, fat]
    );

    res.json({
      success: true,
      message: "Food log saved with USDA nutrition"
    });
  } catch (err) {
    console.error("ADD FOOD LOG ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

// GET TODAY'S TOTAL FOR HOME & CHART
const getDailyTracking = async (req, res) => {
  const userId = req.user.id;

  const result = await global.pgPool.query(`
    SELECT
      COALESCE(SUM(calories),0) AS calories,
      COALESCE(SUM(carbs),0) AS carbs,
      COALESCE(SUM(protein),0) AS protein,
      COALESCE(SUM(fat),0) AS fat
    FROM food_logs
    WHERE user_id=$1 AND DATE(created_at)=CURRENT_DATE
  `,[userId]);

  res.json({
    success:true,
    ...result.rows[0]
  });
};

function getWeekNumber(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

const getWeeklyTracking = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await global.pgPool.query(`
      SELECT
        EXTRACT(WEEK FROM created_at)::INT AS week,
        COALESCE(SUM(calories),0) AS calories,
        COALESCE(SUM(carbs),0)    AS carbs,
        COALESCE(SUM(protein),0)  AS protein,
        COALESCE(SUM(fat),0)      AS fat
      FROM food_logs
      WHERE user_id = $1
      AND created_at >= CURRENT_DATE - INTERVAL '84 days'
      GROUP BY week
      ORDER BY week
    `, [userId]);

    const map = new Map();
    result.rows.forEach(r => map.set(r.week, r));

    const currentWeek = getWeekNumber();
    const weeks = [];

    for (let i = 0; i < 12; i++) {
      const weekNum = ((currentWeek - 11 + i - 1 + 52) % 52) + 1;
      const row = map.get(weekNum) || {};

      weeks.push({
        calories: row.calories || 0,
        carbs: row.carbs || 0,
        protein: row.protein || 0,
        fat: row.fat || 0,
        active: i === 11
      });
    }

    res.json({ success: true, weeks });

  } catch (err) {
    console.error("WEEKLY ERROR:", err);
    res.json({ success: false, weeks: [] });
  }
};

const getMonthlyTracking = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await global.pgPool.query(`
      SELECT
        EXTRACT(MONTH FROM created_at)::INT AS month,
        COALESCE(SUM(calories),0) AS calories,
        COALESCE(SUM(carbs),0)    AS carbs,
        COALESCE(SUM(protein),0)  AS protein,
        COALESCE(SUM(fat),0)      AS fat
      FROM food_logs
      WHERE user_id = $1
      AND created_at >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY month
      ORDER BY month
    `, [userId]);

    const map = new Map();
    result.rows.forEach(r => map.set(r.month, r));

    const currentMonth = new Date().getMonth() + 1;
    const months = [];

    for (let i = 1; i <= 12; i++) {
      const m = ((currentMonth - 12 + i - 1 + 12) % 12) + 1;
      const row = map.get(m) || {};

      months.push({
        calories: row.calories || 0,
        carbs: row.carbs || 0,
        protein: row.protein || 0,
        fat: row.fat || 0,
        active: m === currentMonth
      });
    }

    res.json({ success: true, months });

  } catch (err) {
    console.error("MONTHLY ERROR:", err);
    res.json({ success: false, months: [] });
  }
};

module.exports = { 
  getAllNutrition, 
  addNutrition, 
  getDashboardData,
  addFoodLog,
  getDailyTracking,
  getWeeklyTracking,
  getMonthlyTracking,
};
