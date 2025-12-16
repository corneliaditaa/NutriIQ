const express = require('express');
const router = express.Router();

const { registerUser, loginUser, forgotPassword, resetPassword, sendVerificationOtp, verifyOtp, sendSignupOtp, verifySignupOtp } = require('../controllers/authController');
const { registerValidator, loginValidator } = require("../utils/validators");
const validate = require("../middleware/validationMiddleware");
const auth = require("../middleware/authMiddleware");

// Public routes
router.post("/register", registerValidator, validate, registerUser);
router.post("/login", loginValidator, validate, loginUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/send-verification-otp", auth, sendVerificationOtp);
router.post("/send-signup-otp", auth, sendSignupOtp);
router.post("/verify-signup-otp", auth, verifySignupOtp);
router.post("/verify-otp", auth, verifyOtp);

// Protected test route
router.get("/me", auth, (req, res) => {
  res.json({
    success: true,
    message: "Authentication successful!",
    user: req.user
  });
});

module.exports = router;
