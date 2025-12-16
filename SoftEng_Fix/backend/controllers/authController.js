const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// REGISTER USER
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    const userExists = await global.pgPool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (userExists.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: "User already exists"
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // CREATE USER
    const result = await global.pgPool.query(
      `
      INSERT INTO users (email, password_hash)
      VALUES ($1, $2)
      RETURNING id, email, created_at
      `,
      [email, hashedPassword]
    );

    const newUser = result.rows[0];

    // CREATE PROFILE
    await global.pgPool.query(
      `
      INSERT INTO user_profiles (user_id, display_name)
      VALUES ($1, $2)
      `,
      [newUser.id, name]
    );

    // AUTO GENERATE OTP AFTER SIGNUP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await global.pgPool.query(`
      INSERT INTO email_verification_otps (user_id, otp_code, expires_at)
      VALUES ($1, $2, now() + interval '10 minutes')
    `, [newUser.id, otp]);

    console.log("SIGNUP OTP:", otp);
    
    const token = jwt.sign(
      { id: newUser.id },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    // RESPOND SUCCESS
    res.status(201).json({
      success: true,
      message: "User registered successfully. Please verify OTP.",
      token,
      user: newUser
    });

  } catch (error) {
    console.error("REGISTER ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

// REAL LOGIN WITH PASSWORD + JWT
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Always define user FIRST
    const result = await global.pgPool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    const user = result.rows[0];

    // Only check AFTER it's defined
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};


// FORGOT PASSWORD
const forgotPassword = async (req, res) => {
  const { email } = req.body;

  const result = await global.pgPool.query(
    "SELECT id FROM users WHERE email=$1",
    [email]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ message: "Email not found" });
  }

  const userId = result.rows[0].id;
  const token = crypto.randomBytes(32).toString("hex");

  await global.pgPool.query(`
    INSERT INTO password_reset_tokens (user_id, reset_token, expires_at)
    VALUES ($1, $2, now() + interval '15 minutes')
  `, [userId, token]);

  // FRONTEND LINK
  const resetLink = `http://localhost:5500/03_ResetPassword.html?token=${token}`;

  console.log("RESET LINK:", resetLink); // later replace with email sender

  res.json({ success: true, message: "Reset link sent to email" });
};

// RESET PASSWORD
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    // Validate input
    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Token and new password are required"
      });
    }

    // Check token
    const result = await global.pgPool.query(`
      SELECT user_id FROM password_reset_tokens
      WHERE reset_token = $1
        AND used = false
        AND expires_at > now()
    `, [token]);

    if (result.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired token"
      });
    }

    const userId = result.rows[0].user_id;

    // Hash password
    const hashed = await bcrypt.hash(newPassword, 10);

    // Update user password
    await global.pgPool.query(
      "UPDATE users SET password_hash = $1 WHERE id = $2",
      [hashed, userId]
    );

    // Mark token as used
    await global.pgPool.query(
      "UPDATE password_reset_tokens SET used = true WHERE reset_token = $1",
      [token]
    );

    // Final response
    res.json({
      success: true,
      message: "Password reset successful"
    });

  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};


// SEND OTP
const sendVerificationOtp = async (req, res) => {
  const userId = req.user.id; // from JWT
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  await global.pgPool.query(`
    INSERT INTO email_verification_otps (user_id, otp_code, expires_at)
    VALUES ($1, $2, now() + interval '10 minutes')
  `, [userId, otp]);

  console.log("LOGIN OTP:", otp);

  res.json({ success: true, message: "OTP sent to email" });
};

// VERIFY OTP
const verifyOtp = async (req, res) => {
  const { otp } = req.body;
  const userId = req.user.id;

  const result = await global.pgPool.query(`
    SELECT * FROM email_verification_otps
    WHERE user_id=$1 AND otp_code=$2
    AND verified=false AND expires_at > now()
  `, [userId, otp]);

  if (result.rows.length === 0) {
    return res.status(400).json({ message: "Invalid or expired OTP" });
  }

  await global.pgPool.query(`
    UPDATE email_verification_otps SET verified=true
    WHERE user_id=$1
  `, [userId]);

  await global.pgPool.query(`
    UPDATE users SET is_verified=true WHERE id=$1
  `, [userId]);

  res.json({ success: true, message: "Account verified successfully" });
};

const sendSignupOtp = async (req, res) => {
    const userId = req.user.id;
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await global.pgPool.query(`
        INSERT INTO email_verification_otps (user_id, otp_code, expires_at)
        VALUES ($1, $2, now() + interval '3 minutes')
    `, [userId, otp]);

    console.log("SIGNUP OTP:", otp);

    res.json({ success: true, message: "Signup OTP sent" });
};

const verifySignupOtp = async (req, res) => {
    const { otp } = req.body;
    const userId = req.user.id;

    const result = await global.pgPool.query(`
        SELECT * FROM email_verification_otps
        WHERE user_id=$1 AND otp_code=$2 AND verified=false AND expires_at > now()
    `, [userId, otp]);

    if (result.rows.length === 0) {
        return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    await global.pgPool.query(`
        UPDATE email_verification_otps SET verified=true WHERE user_id=$1
    `, [userId]);

    await global.pgPool.query(`
        UPDATE users SET is_verified=true WHERE id=$1
    `, [userId]);

    const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "1d"
    });

    res.json({
        success: true,
        message: "Signup verified successfully",
        token
    });
};

module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  sendVerificationOtp,
  verifyOtp,
  sendSignupOtp,
  verifySignupOtp
};
