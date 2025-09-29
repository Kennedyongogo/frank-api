const express = require("express");
const router = express.Router();
const {
  getAllAdmins,
  getAdminById,
  createAdmin,
  updateAdmin,
  changePassword,
  deleteAdmin,
  loginAdmin,
} = require("../controllers/adminController");
const { authenticateToken } = require("../middleware/auth");

// Public routes
router.post("/login", loginAdmin);
router.post("/", createAdmin); // Allow admin creation without authentication

// Protected routes (require authentication)
router.use(authenticateToken);

// Admin management routes
router.get("/", getAllAdmins);
router.get("/:id", getAdminById);
router.put("/:id", updateAdmin);
router.delete("/:id", deleteAdmin);

// Password management
router.put("/:id/change-password", changePassword);

module.exports = router;
