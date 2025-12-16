const express = require("express");
const router = express.Router();
const personalizedController = require("../controllers/personalizedController");
const auth = require("../middleware/authMiddleware");

router.get("/get", auth, personalizedController.getTarget);
router.post("/save", auth, personalizedController.saveTarget);

module.exports = router;
