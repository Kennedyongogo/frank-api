const express = require("express");
const router = express.Router();
const {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  acceptEventInvitation,
  getEventsByLocation,
  getUpcomingEvents,
  getEventStats,
  uploadEventImages,
  deleteEventImage,
  upload,
} = require("../controllers/eventController");
const { authenticateToken } = require("../middleware/auth");

// All routes require authentication
router.use(authenticateToken);

// Event management routes
router.get("/", getAllEvents);
router.get("/:id", getEventById);
router.post("/", createEvent);
router.put("/:id", updateEvent);
router.delete("/:id", deleteEvent);

// Event invitation routes
router.post("/:id/accept-invitation", acceptEventInvitation);

// Location-based routes
router.get("/location/nearby", getEventsByLocation);

// Time-based routes
router.get("/upcoming/list", getUpcomingEvents);

// Statistics routes
router.get("/stats/overview", getEventStats);

// Image upload for events
router.post(
  "/:id/upload-images",
  upload.array("images", 10),
  uploadEventImages
);

// Delete specific image from event
router.delete("/:id/delete-image", deleteEventImage);

module.exports = router;
