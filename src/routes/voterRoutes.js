const express = require("express");
const router = express.Router();
const {
  getAllVoters,
  getVoterById,
  createVoter,
  updateVoter,
  deleteVoter,
  getVotersByPollingStation,
  getVotersByPollingStationId,
  searchVoters,
  getVoterStats,
  bulkCreateVoters,
} = require("../controllers/voterController");
const { authenticateToken } = require("../middleware/auth");

// All routes require authentication
router.use(authenticateToken);

// Voter management routes
router.get("/", getAllVoters);
router.get("/:id", getVoterById);
router.post("/", createVoter);
router.put("/:id", updateVoter);
router.delete("/:id", deleteVoter);

// Search routes
router.get("/search/query", searchVoters);

// Polling station routes
router.get("/polling-station/:pollingStationId", getVotersByPollingStation);

// Polling station routes (alternative)
router.get(
  "/polling-station-id/:pollingStationId",
  getVotersByPollingStationId
);

// Statistics routes
router.get("/stats/overview", getVoterStats);

// Bulk operations
router.post("/bulk", bulkCreateVoters);

module.exports = router;
