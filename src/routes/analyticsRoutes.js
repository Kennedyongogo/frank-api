const express = require("express");
const router = express.Router();
const {
  getHeatMapData,
  getBarChartData,
  getPieChartData,
  getTrendLineData,
  getGaugeData,
  getDashboardAnalytics,
} = require("../controllers/analyticsController");
const { authenticateToken } = require("../middleware/auth");

// All routes require authentication
router.use(authenticateToken);

// 1. Heat Map Data - Voter/Supporter Density Across Polling Stations
router.get("/heatmap", getHeatMapData);

// 2. Bar Chart Data - Performance Comparison Across Areas
// Query params: groupBy (ward, constituency, county)
router.get("/bar-chart", getBarChartData);

// 3. Pie Chart Data - Resource Distribution
// Query params: type (voters, supporters, stations)
router.get("/pie-chart", getPieChartData);

// 4. Trend Line Data - Progress Tracking Over Time
// Query params: period (7d, 30d, 90d, 1y), metric (voters, supporters, registration_rate)
router.get("/trend-line", getTrendLineData);

// 5. Gauge Data - Capacity Utilization
router.get("/gauge", getGaugeData);

// 6. Comprehensive Dashboard Analytics
router.get("/dashboard", getDashboardAnalytics);

module.exports = router;
