const express = require("express");
const router = express.Router();
const controller = require("../controllers/consultationController");

router.post("/create", controller.createConsultation);

module.exports = router;