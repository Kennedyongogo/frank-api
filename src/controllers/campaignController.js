const {
  Voter,
  Supporter,
  PollingStation,
  Event,
  Office,
} = require("../models");

// Get overall campaign statistics
const getCampaignStats = async (req, res) => {
  try {
    // Get counts from all models
    const [
      totalVoters,
      totalSupporters,
      totalPollingStations,
      totalEvents,
      totalOffices,
    ] = await Promise.all([
      Voter.count(),
      Supporter.count(),
      PollingStation.count(),
      Event.count(),
      Office.count(),
    ]);

    // Return the data in the format expected by the frontend
    res.json({
      success: true,
      data: {
        Voters: totalVoters,
        PollingStations: totalPollingStations,
        Events: totalEvents,
        Supporters: totalSupporters,
        // Additional data if needed
        totalOffices: totalOffices,
      },
    });
  } catch (error) {
    console.error("Error fetching campaign statistics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch campaign statistics",
      error: error.message,
    });
  }
};

module.exports = {
  getCampaignStats,
};
