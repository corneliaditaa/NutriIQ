const { body } = require("express-validator");

const registerValidator = [
  body("name").notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Invalid email format"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
];

const loginValidator = [
  body("email").isEmail().withMessage("Enter a valid email"),
  body("password").notEmpty().withMessage("Password is required"),
];

const foodInputValidator = [
  body("food_name").notEmpty().withMessage("Food name required"),
];

module.exports = {
  registerValidator,
  loginValidator,
  foodInputValidator,
};
