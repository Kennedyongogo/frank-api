const express = require("express");
const path = require("path");
const cors = require("cors");

const { setupAssociations } = require("./models");
const { errorHandler } = require("./middleware/errorHandler");

// Import campaign management routes
const adminRoutes = require("./routes/adminRoutes");
const supporterRoutes = require("./routes/supporterRoutes");
const pollingStationRoutes = require("./routes/pollingStationRoutes");
const officeRoutes = require("./routes/officeRoutes");
const eventRoutes = require("./routes/eventRoutes");
const voterRoutes = require("./routes/voterRoutes");
const campaignRoutes = require("./routes/campaignRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");

const app = express();

// Middleware
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cors());

// Static file serving for event images
app.use(
  "/uploads/events",
  express.static(path.join(__dirname, "..", "uploads", "events"))
);

// Strip /api from URLs before route matching
app.use(function (req, res, next) {
  if (req.url.startsWith("/api")) {
    req.url = req.url.replace("/api", "");
  }
  next();
});

// Campaign management routes
app.use("/campaign/admins", adminRoutes);
app.use("/campaign/supporters", supporterRoutes);
app.use("/campaign/polling-stations", pollingStationRoutes);
app.use("/campaign/offices", officeRoutes);
app.use("/campaign/events", eventRoutes);
app.use("/campaign/voters", voterRoutes);
app.use("/campaign", campaignRoutes);
app.use("/analytics", analyticsRoutes);

// Error handling middleware
app.use(errorHandler);

// Set up associations (models are already synced when imported)
setupAssociations();

module.exports = app;
