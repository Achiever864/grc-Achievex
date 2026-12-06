
const express = require("express");
const router = express.Router();

const membershipController = require("../controllers/membershipController");

// Submit application
router.post("/apply", membershipController.submitApplication);



// Get application by ID
router.get("/:id", membershipController.getApplicationById);

module.exports = router;
