const express = require('express');
const cors = require('cors');
const path = require('path')
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const nutritionRoutes = require('./routes/nutritionRoutes');
const recipesRoutes = require('./routes/recipesRoutes');
const educationRoutes = require('./routes/educationRoutes');
const expertRoutes = require("./routes/expertRoutes");
const consultationRoutes = require("./routes/consultationRoutes");
const personalizedRoutes = require("./routes/personalizedRoutes");
const { connectDB } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Test
app.get('/', (req, res) => {
  res.send('Nutrition Education Backend is running');
});

// Database Test Route
app.get('/api/db-test', async (req, res) => {
  try {
    const result = await global.pgPool.query('SELECT NOW()');
    res.json({
      ok: true,
      time: result.rows[0].now,
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      error: error.message,
    });
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/nutrition', nutritionRoutes);
app.use('/api/recipes', recipesRoutes);
app.use('/pictures', express.static(path.join(__dirname, 'data/pictures')));
app.use('/articles', express.static(path.join(__dirname, '/data/articles')));
app.use("/api/articles", educationRoutes);
app.use("/api/experts", expertRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/personalized', personalizedRoutes);

// Error handler
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});