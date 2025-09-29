const express = require("express");
const router = express.Router();
const {
  getAllSupporters,
  getSupporterById,
  createSupporter,
  updateSupporter,
  deleteSupporter,
  getSupportersByPollingStation,
  getSupportersByType,
  getSupporterStatistics,
} = require("../controllers/supporterController");
const { authenticateToken } = require("../middleware/auth");

// All routes require authentication
router.use(authenticateToken);

// Supporter management routes
router.get("/", getAllSupporters);
router.post("/", createSupporter);

// Specific routes (must come before parameterized routes)
router.get("/statistics", getSupporterStatistics);
router.get("/polling-station/:pollingStationId", getSupportersByPollingStation);
router.get("/type/:type", getSupportersByType);

// Parameterized routes (must come last)
router.get("/:id", getSupporterById);
router.put("/:id", updateSupporter);
router.delete("/:id", deleteSupporter);

module.exports = router;
