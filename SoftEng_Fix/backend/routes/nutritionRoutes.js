const express = require('express');
const router = express.Router();
const { getDashboardData, addFoodLog, getDailyTracking, getWeeklyTracking, getMonthlyTracking } = require('../controllers/nutritionController');
const auth = require('../middleware/authMiddleware');

router.get('/dashboard', auth, getDashboardData);
router.post("/food", auth, addFoodLog);
router.get("/daily-tracking", auth, getDailyTracking);
router.get("/weekly-tracking", auth, getWeeklyTracking);
router.get("/monthly-tracking", auth, getMonthlyTracking);

module.exports = router;
