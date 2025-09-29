const express = require("express");
const router = express.Router();
const { getCampaignStats } = require("../controllers/campaignController");
const { authenticateToken } = require("../middleware/auth");

// Apply authentication middleware to all routes
router.use(authenticateToken);

// Statistics routes
router.get("/stats/overview", getCampaignStats);

module.exports = router;
