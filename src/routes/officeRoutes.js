const express = require("express");
const router = express.Router();
const {
  getAllOffices,
  getOfficeById,
  createOffice,
  updateOffice,
  deleteOffice,
  getOfficesByLocation,
  getOfficesByType,
  getOfficeStats,
} = require("../controllers/officeController");
const { authenticateToken } = require("../middleware/auth");

// All routes require authentication
router.use(authenticateToken);

// Office management routes
router.get("/", getAllOffices);
router.get("/:id", getOfficeById);
router.post("/", createOffice);
router.put("/:id", updateOffice);
router.delete("/:id", deleteOffice);

// Location-based routes
router.get("/location/nearby", getOfficesByLocation);

// Type-based routes
router.get("/type/:type", getOfficesByType);

// Statistics routes
router.get("/stats/overview", getOfficeStats);

module.exports = router;
