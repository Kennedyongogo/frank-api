const express = require("express");
const router = express.Router();
const {
  getAllPollingStations,
  getPollingStationById,
  createPollingStation,
  updatePollingStation,
  deletePollingStation,
  getPollingStationsByLocation,
  getPollingStationsByCounty,
  getPollingStationStats,
} = require("../controllers/pollingStationController");
const { authenticateToken } = require("../middleware/auth");

// All routes require authentication
router.use(authenticateToken);

// Polling station management routes
router.get("/", getAllPollingStations);
router.get("/:id", getPollingStationById);
router.post("/", createPollingStation);
router.put("/:id", updatePollingStation);
router.delete("/:id", deletePollingStation);

// Location-based routes
router.get("/location/nearby", getPollingStationsByLocation);

// Geographic routes
router.get("/county/:county", getPollingStationsByCounty);

// Statistics routes
router.get("/:id/stats", getPollingStationStats);

module.exports = router;
