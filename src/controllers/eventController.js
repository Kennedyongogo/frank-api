const { Event, Admin } = require("../models");
const { Op } = require("sequelize");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const eventId = req.params.id || "temp";
    const uploadDir = path.join(
      __dirname,
      "..",
      "..",
      "uploads",
      "events",
      eventId
    );

    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `event_${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed!"), false);
    }
  },
});

// Helper function to handle base64 image uploads
const saveBase64Images = async (base64Images, eventId) => {
  if (!base64Images || !Array.isArray(base64Images)) {
    return [];
  }

  const uploadDir = path.join(
    __dirname,
    "..",
    "..",
    "uploads",
    "events",
    eventId.toString()
  );

  // Create directory if it doesn't exist
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const imagePaths = [];

  for (let i = 0; i < base64Images.length; i++) {
    const base64Data = base64Images[i];

    // Extract image format and data
    const matches = base64Data.match(/^data:image\/([a-zA-Z]+);base64,(.+)$/);
    if (!matches) {
      console.error(`Invalid base64 image format at index ${i}`);
      continue;
    }

    const imageFormat = matches[1];
    const imageData = matches[2];

    // Generate unique filename
    const filename = `event_${eventId}_${Date.now()}_${i}.${imageFormat}`;
    const filePath = path.join(uploadDir, filename);

    try {
      // Save the image
      fs.writeFileSync(filePath, imageData, "base64");

      // Store relative path for database
      const relativePath = `uploads/events/${eventId}/${filename}`;
      imagePaths.push(relativePath);
    } catch (error) {
      console.error(`Error saving image ${i}:`, error);
    }
  }

  return imagePaths;
};

// Get all events
const getAllEvents = async (req, res) => {
  try {
    const { page = 1, limit = 10, eventType, status, isPublic } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (eventType) whereClause.eventType = eventType;
    if (status) whereClause.status = status;
    if (isPublic !== undefined) whereClause.isPublic = isPublic === "true";

    const { count, rows: events } = await Event.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Admin,
          as: "creator",
          attributes: ["id", "name", "email"],
        },
      ],
      order: [["eventDate", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      success: true,
      data: events,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching events:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch events",
      error: error.message,
    });
  }
};

// Get event by ID
const getEventById = async (req, res) => {
  try {
    const { id } = req.params;
    const event = await Event.findByPk(id, {
      include: [
        {
          model: Admin,
          as: "creator",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    res.json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error("Error fetching event:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch event",
      error: error.message,
    });
  }
};

// Create new event
const createEvent = async (req, res) => {
  try {
    const {
      eventTitle,
      venue,
      description,
      eventDate,
      startTime,
      endTime,
      eventType,
      expectedAttendance,
      invites,
      isPublic,
      images, // Base64 images array
    } = req.body;

    // Validate event date
    if (!eventDate) {
      return res.status(400).json({
        success: false,
        message: "Event date is required",
      });
    }

    const event = await Event.create({
      eventTitle,
      venue,
      description,
      eventDate: new Date(eventDate),
      startTime,
      endTime,
      eventType: eventType || "meeting",
      expectedAttendance,
      invites: invites || [],
      isPublic: isPublic || false,
      images: [], // Will be updated after saving images
      createdBy: req.adminId || 1, // Assuming adminId is available from auth middleware
    });

    // Handle base64 image uploads
    let imagePaths = [];
    if (images && images.length > 0) {
      imagePaths = await saveBase64Images(images, event.id);
      // Update event with image paths
      await event.update({ images: imagePaths });
    }

    // Invites are now handled through JSON fields in the Event model

    // Fetch with associations
    const eventWithDetails = await Event.findByPk(event.id, {
      include: [
        {
          model: Admin,
          as: "creator",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: eventWithDetails,
    });
  } catch (error) {
    console.error("Error creating event:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create event",
      error: error.message,
    });
  }
};

// Update event
const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      eventTitle,
      venue,
      description,
      eventDate,
      startTime,
      endTime,
      eventType,
      status,
      expectedAttendance,
      actualAttendance,
      invites,
      isPublic,
      images, // Base64 images array
    } = req.body;

    const event = await Event.findByPk(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Handle base64 image uploads if provided
    let imagePaths = event.images || [];
    if (images && images.length > 0) {
      imagePaths = await saveBase64Images(images, event.id);
    }

    await event.update({
      eventTitle: eventTitle || event.eventTitle,
      venue: venue || event.venue,
      description: description !== undefined ? description : event.description,
      eventDate: eventDate ? new Date(eventDate) : event.eventDate,
      startTime: startTime !== undefined ? startTime : event.startTime,
      endTime: endTime !== undefined ? endTime : event.endTime,
      eventType: eventType || event.eventType,
      status: status || event.status,
      expectedAttendance:
        expectedAttendance !== undefined
          ? expectedAttendance
          : event.expectedAttendance,
      actualAttendance:
        actualAttendance !== undefined
          ? actualAttendance
          : event.actualAttendance,
      invites: invites !== undefined ? invites : event.invites,
      isPublic: isPublic !== undefined ? isPublic : event.isPublic,
      images: imagePaths,
    });

    // Invites are now handled through JSON fields in the Event model

    // Fetch with associations
    const eventWithDetails = await Event.findByPk(event.id, {
      include: [
        {
          model: Admin,
          as: "creator",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    res.json({
      success: true,
      message: "Event updated successfully",
      data: eventWithDetails,
    });
  } catch (error) {
    console.error("Error updating event:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update event",
      error: error.message,
    });
  }
};

// Delete event
const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const event = await Event.findByPk(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    await event.destroy();

    res.json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting event:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete event",
      error: error.message,
    });
  }
};

// Accept event invitation
const acceptEventInvitation = async (req, res) => {
  try {
    const { id } = req.params;
    const { inviteeId } = req.body;

    const event = await Event.findByPk(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Check if invitee is invited
    if (!event.invites.includes(inviteeId)) {
      return res.status(400).json({
        success: false,
        message: "Person is not invited to this event",
      });
    }

    // For now, just confirm the invitation was received
    // The invites array remains unchanged as it represents who was invited

    res.json({
      success: true,
      message: "Event invitation accepted successfully",
    });
  } catch (error) {
    console.error("Error accepting event invitation:", error);
    res.status(500).json({
      success: false,
      message: "Failed to accept event invitation",
      error: error.message,
    });
  }
};

// Get events by location (within radius)
const getEventsByLocation = async (req, res) => {
  try {
    const { latitude, longitude, radius = 10 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: "Latitude and longitude are required",
      });
    }

    const events = await Event.findAll({
      where: {
        isPublic: true,
      },
    });

    const nearbyEvents = events.filter((event) => {
      const distance = Math.sqrt(
        Math.pow(event.xCoordinate - parseFloat(longitude), 2) +
          Math.pow(event.yCoordinate - parseFloat(latitude), 2)
      );
      return distance <= parseFloat(radius);
    });

    res.json({
      success: true,
      data: nearbyEvents,
      count: nearbyEvents.length,
    });
  } catch (error) {
    console.error("Error fetching events by location:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch events by location",
      error: error.message,
    });
  }
};

// Get upcoming events
const getUpcomingEvents = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const events = await Event.findAll({
      where: {
        eventDate: {
          [Event.sequelize.Op.gte]: new Date(),
        },
        status: {
          [Event.sequelize.Op.in]: ["planned", "confirmed"],
        },
      },
      include: [
        {
          model: Admin,
          as: "creator",
          attributes: ["id", "name", "email"],
        },
      ],
      order: [["eventDate", "ASC"]],
      limit: parseInt(limit),
    });

    res.json({
      success: true,
      data: events,
      count: events.length,
    });
  } catch (error) {
    console.error("Error fetching upcoming events:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch upcoming events",
      error: error.message,
    });
  }
};

// Get event statistics
const getEventStats = async (req, res) => {
  try {
    const totalEvents = await Event.count();

    // Get actual counts from database
    const eventsByStatusRaw = await Event.findAll({
      attributes: [
        "status",
        [Event.sequelize.fn("COUNT", Event.sequelize.col("id")), "count"],
      ],
      group: ["status"],
      raw: true,
    });

    const eventsByTypeRaw = await Event.findAll({
      attributes: [
        "eventType",
        [Event.sequelize.fn("COUNT", Event.sequelize.col("id")), "count"],
      ],
      group: ["eventType"],
      raw: true,
    });

    // Define all possible enum values
    const allStatusValues = [
      "planned",
      "confirmed",
      "in_progress",
      "upcoming",
      "completed",
      "cancelled",
    ];
    const allEventTypeValues = [
      "rally",
      "meeting",
      "conference",
      "workshop",
      "sports_tournament",
      "fundraiser",
      "volunteer_training",
      "community_outreach",
      "other",
    ];

    // Create maps for quick lookup
    const statusCountMap = {};
    eventsByStatusRaw.forEach((item) => {
      statusCountMap[item.status] = parseInt(item.count);
    });

    const typeCountMap = {};
    eventsByTypeRaw.forEach((item) => {
      typeCountMap[item.eventType] = parseInt(item.count);
    });

    // Build complete arrays with all enum values, including zeros
    const eventsByStatus = allStatusValues.map((status) => ({
      status,
      count: statusCountMap[status] || 0,
    }));

    const eventsByType = allEventTypeValues.map((eventType) => ({
      eventType,
      count: typeCountMap[eventType] || 0,
    }));

    const upcomingEvents = await Event.count({
      where: {
        eventDate: {
          [Op.gte]: new Date(),
        },
        status: {
          [Op.in]: ["planned", "confirmed"],
        },
      },
    });

    const totalExpectedAttendance = await Event.sum("expectedAttendance", {
      where: {
        expectedAttendance: {
          [Op.ne]: null,
        },
      },
    });

    res.json({
      success: true,
      data: {
        totalEvents,
        eventsByStatus,
        eventsByType,
        upcomingEvents,
        totalExpectedAttendance: totalExpectedAttendance || 0,
      },
    });
  } catch (error) {
    console.error("Error fetching event statistics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch event statistics",
      error: error.message,
    });
  }
};

// Upload images for an event
const uploadEventImages = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if event exists
    const event = await Event.findByPk(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Get uploaded files
    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No images uploaded",
      });
    }

    // Generate file paths
    const imagePaths = files.map((file) => {
      const relativePath = `uploads/events/${id}/${file.filename}`;
      return relativePath;
    });

    // Update event with new image paths
    const currentImages = event.images || [];
    const updatedImages = [...currentImages, ...imagePaths];

    await event.update({ images: updatedImages });

    res.json({
      success: true,
      message: "Images uploaded successfully",
      data: {
        eventId: id,
        uploadedImages: imagePaths,
        totalImages: updatedImages.length,
      },
    });
  } catch (error) {
    console.error("Error uploading images:", error);
    res.status(500).json({
      success: false,
      message: "Failed to upload images",
      error: error.message,
    });
  }
};

// Delete specific image from event
const deleteEventImage = async (req, res) => {
  try {
    const { id } = req.params;
    const { imagePath } = req.body;

    if (!imagePath) {
      return res.status(400).json({
        success: false,
        message: "Image path is required",
      });
    }

    const event = await Event.findByPk(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Remove the image from the event's images array
    const currentImages = event.images || [];
    const updatedImages = currentImages.filter((img) => img !== imagePath);

    await event.update({ images: updatedImages });

    // Delete the physical file
    try {
      const fullPath = path.join(__dirname, "..", "..", imagePath);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        console.log(`Deleted image file: ${fullPath}`);
      }
    } catch (fileError) {
      console.error("Error deleting file:", fileError);
      // Don't fail the request if file deletion fails
    }

    res.json({
      success: true,
      message: "Image deleted successfully",
      data: {
        eventId: event.id,
        remainingImages: updatedImages,
      },
    });
  } catch (error) {
    console.error("Error deleting event image:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete image",
      error: error.message,
    });
  }
};

module.exports = {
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
  upload, // Export multer upload middleware
};
