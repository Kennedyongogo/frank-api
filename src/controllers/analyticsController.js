const { Voter, Supporter, PollingStation, Admin } = require("../models");
const { Op } = require("sequelize");

// 1. Heat Map Data - Voter/Supporter Density Across Polling Stations
const getHeatMapData = async (req, res) => {
  try {
    const pollingStations = await PollingStation.findAll({
      include: [
        {
          model: Voter,
          as: "voters",
          attributes: ["id"],
        },
        {
          model: Supporter,
          as: "supporters",
          attributes: ["id"],
        },
      ],
      attributes: [
        "id",
        "name",
        "xCoordinate",
        "yCoordinate",
        "registeredVoters",
        "ward",
        "constituency",
        "county",
      ],
    });

    const heatMapData = pollingStations.map((station) => {
      const voterCount = station.voters ? station.voters.length : 0;
      const supporterCount = station.supporters ? station.supporters.length : 0;
      const registeredVoters = station.registeredVoters || 0;

      // Calculate density metrics
      const voterDensity =
        registeredVoters > 0 ? (voterCount / registeredVoters) * 100 : 0;
      const supporterDensity =
        voterCount > 0 ? (supporterCount / voterCount) * 100 : 0;
      const capacityUtilization = voterDensity;

      return {
        id: station.id,
        name: station.name,
        coordinates: [
          parseFloat(station.xCoordinate),
          parseFloat(station.yCoordinate),
        ],
        ward: station.ward,
        constituency: station.constituency,
        county: station.county,
        registeredVoters,
        actualVoters: voterCount,
        supporters: supporterCount,
        voterDensity: Math.round(voterDensity * 100) / 100,
        supporterDensity: Math.round(supporterDensity * 100) / 100,
        capacityUtilization: Math.round(capacityUtilization * 100) / 100,
        // Heat intensity (0-1 scale)
        heatIntensity: Math.min(capacityUtilization / 100, 1),
      };
    });

    res.json({
      success: true,
      data: heatMapData,
      summary: {
        totalStations: pollingStations.length,
        totalRegisteredVoters: pollingStations.reduce(
          (sum, station) => sum + (station.registeredVoters || 0),
          0
        ),
        totalActualVoters: heatMapData.reduce(
          (sum, station) => sum + station.actualVoters,
          0
        ),
        totalSupporters: heatMapData.reduce(
          (sum, station) => sum + station.supporters,
          0
        ),
        averageVoterDensity:
          heatMapData.reduce((sum, station) => sum + station.voterDensity, 0) /
          pollingStations.length,
        averageSupporterDensity:
          heatMapData.reduce(
            (sum, station) => sum + station.supporterDensity,
            0
          ) / pollingStations.length,
      },
    });
  } catch (error) {
    console.error("Error fetching heat map data:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch heat map data",
      error: error.message,
    });
  }
};

// 2. Bar Chart Data - Performance Comparison Across Areas
const getBarChartData = async (req, res) => {
  try {
    const { groupBy = "ward" } = req.query; // ward, constituency, county

    const pollingStations = await PollingStation.findAll({
      include: [
        {
          model: Voter,
          as: "voters",
          attributes: ["id"],
        },
        {
          model: Supporter,
          as: "supporters",
          attributes: ["id"],
        },
      ],
      attributes: [
        "id",
        "name",
        "registeredVoters",
        "ward",
        "constituency",
        "county",
      ],
    });

    // Group data by specified field
    const groupedData = {};
    pollingStations.forEach((station) => {
      const groupKey = station[groupBy] || "Unknown";
      if (!groupedData[groupKey]) {
        groupedData[groupKey] = {
          name: groupKey,
          totalStations: 0,
          totalRegisteredVoters: 0,
          totalActualVoters: 0,
          totalSupporters: 0,
          voterRegistrationRate: 0,
          supporterDensity: 0,
          capacityUtilization: 0,
        };
      }

      const voterCount = station.voters ? station.voters.length : 0;
      const supporterCount = station.supporters ? station.supporters.length : 0;
      const registeredVoters = station.registeredVoters || 0;

      groupedData[groupKey].totalStations += 1;
      groupedData[groupKey].totalRegisteredVoters += registeredVoters;
      groupedData[groupKey].totalActualVoters += voterCount;
      groupedData[groupKey].totalSupporters += supporterCount;
    });

    // Calculate metrics for each group
    const barChartData = Object.values(groupedData).map((group) => {
      const voterRegistrationRate =
        group.totalRegisteredVoters > 0
          ? (group.totalActualVoters / group.totalRegisteredVoters) * 100
          : 0;
      const supporterDensity =
        group.totalActualVoters > 0
          ? (group.totalSupporters / group.totalActualVoters) * 100
          : 0;
      const capacityUtilization = voterRegistrationRate;

      return {
        ...group,
        voterRegistrationRate: Math.round(voterRegistrationRate * 100) / 100,
        supporterDensity: Math.round(supporterDensity * 100) / 100,
        capacityUtilization: Math.round(capacityUtilization * 100) / 100,
      };
    });

    // Sort by performance (voter registration rate)
    barChartData.sort(
      (a, b) => b.voterRegistrationRate - a.voterRegistrationRate
    );

    res.json({
      success: true,
      data: barChartData,
      groupBy,
      summary: {
        totalGroups: barChartData.length,
        bestPerformingGroup: barChartData[0]?.name || "N/A",
        worstPerformingGroup:
          barChartData[barChartData.length - 1]?.name || "N/A",
        averagePerformance:
          barChartData.reduce(
            (sum, group) => sum + group.voterRegistrationRate,
            0
          ) / barChartData.length,
      },
    });
  } catch (error) {
    console.error("Error fetching bar chart data:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch bar chart data",
      error: error.message,
    });
  }
};

// 3. Pie Chart Data - Resource Distribution
const getPieChartData = async (req, res) => {
  try {
    const { type = "voters" } = req.query; // voters, supporters, stations

    let pieChartData = [];

    if (type === "voters") {
      // Voter distribution by polling station
      const pollingStations = await PollingStation.findAll({
        include: [
          {
            model: Voter,
            as: "voters",
            attributes: ["id"],
          },
        ],
        attributes: ["id", "name", "ward", "constituency"],
      });

      pieChartData = pollingStations
        .map((station) => ({
          name: station.name,
          value: station.voters ? station.voters.length : 0,
          ward: station.ward,
          constituency: station.constituency,
        }))
        .filter((item) => item.value > 0)
        .sort((a, b) => b.value - a.value);
    } else if (type === "supporters") {
      // Supporter distribution by polling station
      const pollingStations = await PollingStation.findAll({
        include: [
          {
            model: Supporter,
            as: "supporters",
            attributes: ["id"],
          },
        ],
        attributes: ["id", "name", "ward", "constituency"],
      });

      pieChartData = pollingStations
        .map((station) => ({
          name: station.name,
          value: station.supporters ? station.supporters.length : 0,
          ward: station.ward,
          constituency: station.constituency,
        }))
        .filter((item) => item.value > 0)
        .sort((a, b) => b.value - a.value);
    } else if (type === "stations") {
      // Station distribution by ward/constituency
      const pollingStations = await PollingStation.findAll({
        attributes: ["ward", "constituency", "county"],
      });

      const wardDistribution = {};
      const constituencyDistribution = {};

      pollingStations.forEach((station) => {
        // Ward distribution
        const ward = station.ward || "Unknown";
        wardDistribution[ward] = (wardDistribution[ward] || 0) + 1;

        // Constituency distribution
        const constituency = station.constituency || "Unknown";
        constituencyDistribution[constituency] =
          (constituencyDistribution[constituency] || 0) + 1;
      });

      pieChartData = [
        {
          name: "By Ward",
          data: Object.entries(wardDistribution).map(([name, value]) => ({
            name,
            value,
          })),
        },
        {
          name: "By Constituency",
          data: Object.entries(constituencyDistribution).map(
            ([name, value]) => ({ name, value })
          ),
        },
      ];
    }

    res.json({
      success: true,
      data: pieChartData,
      type,
      summary: {
        totalItems: Array.isArray(pieChartData)
          ? pieChartData.length
          : pieChartData[0]?.data?.length || 0,
        totalValue: Array.isArray(pieChartData)
          ? pieChartData.reduce((sum, item) => sum + item.value, 0)
          : pieChartData[0]?.data?.reduce((sum, item) => sum + item.value, 0) ||
            0,
      },
    });
  } catch (error) {
    console.error("Error fetching pie chart data:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch pie chart data",
      error: error.message,
    });
  }
};

// 4. Trend Line Data - Progress Tracking Over Time
const getTrendLineData = async (req, res) => {
  try {
    const { period = "7d" } = req.query; // 7d, 30d, 90d, 1y
    const { metric = "voters" } = req.query; // voters, supporters, registration_rate

    // Calculate date range
    const now = new Date();
    let startDate;

    switch (period) {
      case "7d":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "90d":
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "1y":
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    let trendData = [];

    if (metric === "voters") {
      // Voter registration trend
      const voters = await Voter.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
          },
        },
        attributes: ["createdAt"],
        order: [["createdAt", "ASC"]],
      });

      // Group by day
      const dailyData = {};
      voters.forEach((voter) => {
        const date = voter.createdAt.toISOString().split("T")[0];
        dailyData[date] = (dailyData[date] || 0) + 1;
      });

      trendData = Object.entries(dailyData).map(([date, count]) => ({
        date,
        value: count,
        cumulative: 0, // Will be calculated below
      }));

      // Calculate cumulative values
      let cumulative = 0;
      trendData.forEach((item) => {
        cumulative += item.value;
        item.cumulative = cumulative;
      });
    } else if (metric === "supporters") {
      // Supporter registration trend
      const supporters = await Supporter.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
          },
        },
        attributes: ["createdAt"],
        order: [["createdAt", "ASC"]],
      });

      // Group by day
      const dailyData = {};
      supporters.forEach((supporter) => {
        const date = supporter.createdAt.toISOString().split("T")[0];
        dailyData[date] = (dailyData[date] || 0) + 1;
      });

      trendData = Object.entries(dailyData).map(([date, count]) => ({
        date,
        value: count,
        cumulative: 0,
      }));

      // Calculate cumulative values
      let cumulative = 0;
      trendData.forEach((item) => {
        cumulative += item.value;
        item.cumulative = cumulative;
      });
    } else if (metric === "registration_rate") {
      // Registration rate trend (daily)
      const pollingStations = await PollingStation.findAll({
        include: [
          {
            model: Voter,
            as: "voters",
            attributes: ["createdAt"],
          },
        ],
        attributes: ["id", "registeredVoters", "createdAt"],
      });

      // Group by day and calculate registration rates
      const dailyData = {};
      pollingStations.forEach((station) => {
        const stationCreatedDate = station.createdAt
          .toISOString()
          .split("T")[0];
        if (!dailyData[stationCreatedDate]) {
          dailyData[stationCreatedDate] = {
            totalRegistered: 0,
            totalActual: 0,
          };
        }
        dailyData[stationCreatedDate].totalRegistered +=
          station.registeredVoters || 0;
        dailyData[stationCreatedDate].totalActual += station.voters
          ? station.voters.length
          : 0;
      });

      trendData = Object.entries(dailyData).map(([date, data]) => ({
        date,
        value:
          data.totalRegistered > 0
            ? (data.totalActual / data.totalRegistered) * 100
            : 0,
        totalRegistered: data.totalRegistered,
        totalActual: data.totalActual,
      }));
    }

    res.json({
      success: true,
      data: trendData,
      period,
      metric,
      summary: {
        totalDataPoints: trendData.length,
        startDate: startDate.toISOString().split("T")[0],
        endDate: now.toISOString().split("T")[0],
        totalValue: trendData.reduce((sum, item) => sum + item.value, 0),
        averageValue:
          trendData.length > 0
            ? trendData.reduce((sum, item) => sum + item.value, 0) /
              trendData.length
            : 0,
      },
    });
  } catch (error) {
    console.error("Error fetching trend line data:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch trend line data",
      error: error.message,
    });
  }
};

// 5. Gauge Data - Capacity Utilization
const getGaugeData = async (req, res) => {
  try {
    const pollingStations = await PollingStation.findAll({
      include: [
        {
          model: Voter,
          as: "voters",
          attributes: ["id"],
        },
        {
          model: Supporter,
          as: "supporters",
          attributes: ["id"],
        },
      ],
      attributes: ["id", "name", "registeredVoters"],
    });

    // Calculate overall metrics
    const totalRegisteredVoters = pollingStations.reduce(
      (sum, station) => sum + (station.registeredVoters || 0),
      0
    );
    const totalActualVoters = pollingStations.reduce(
      (sum, station) => sum + (station.voters ? station.voters.length : 0),
      0
    );
    const totalSupporters = pollingStations.reduce(
      (sum, station) =>
        sum + (station.supporters ? station.supporters.length : 0),
      0
    );

    const voterRegistrationRate =
      totalRegisteredVoters > 0
        ? (totalActualVoters / totalRegisteredVoters) * 100
        : 0;
    const supporterDensity =
      totalActualVoters > 0 ? (totalSupporters / totalActualVoters) * 100 : 0;

    // Calculate capacity utilization by polling station
    const stationUtilization = pollingStations.map((station) => {
      const actualVoters = station.voters ? station.voters.length : 0;
      const registeredVoters = station.registeredVoters || 0;
      const utilization =
        registeredVoters > 0 ? (actualVoters / registeredVoters) * 100 : 0;

      return {
        stationId: station.id,
        stationName: station.name,
        utilization: Math.round(utilization * 100) / 100,
        actualVoters,
        registeredVoters,
        status:
          utilization >= 80 ? "High" : utilization >= 50 ? "Medium" : "Low",
      };
    });

    // Categorize utilization levels
    const utilizationLevels = {
      high: stationUtilization.filter((s) => s.utilization >= 80).length,
      medium: stationUtilization.filter(
        (s) => s.utilization >= 50 && s.utilization < 80
      ).length,
      low: stationUtilization.filter((s) => s.utilization < 50).length,
    };

    const gaugeData = {
      overall: {
        voterRegistrationRate: Math.round(voterRegistrationRate * 100) / 100,
        supporterDensity: Math.round(supporterDensity * 100) / 100,
        totalRegisteredVoters,
        totalActualVoters,
        totalSupporters,
        totalStations: pollingStations.length,
      },
      byStation: stationUtilization,
      utilizationLevels,
      performance: {
        excellent: stationUtilization.filter((s) => s.utilization >= 90).length,
        good: stationUtilization.filter(
          (s) => s.utilization >= 70 && s.utilization < 90
        ).length,
        fair: stationUtilization.filter(
          (s) => s.utilization >= 50 && s.utilization < 70
        ).length,
        poor: stationUtilization.filter((s) => s.utilization < 50).length,
      },
    };

    res.json({
      success: true,
      data: gaugeData,
      summary: {
        averageUtilization:
          stationUtilization.reduce(
            (sum, station) => sum + station.utilization,
            0
          ) / pollingStations.length,
        bestPerformingStation: stationUtilization.sort(
          (a, b) => b.utilization - a.utilization
        )[0],
        worstPerformingStation: stationUtilization.sort(
          (a, b) => a.utilization - b.utilization
        )[0],
        totalCapacity: totalRegisteredVoters,
        utilizedCapacity: totalActualVoters,
        utilizationRate: Math.round(voterRegistrationRate * 100) / 100,
      },
    });
  } catch (error) {
    console.error("Error fetching gauge data:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch gauge data",
      error: error.message,
    });
  }
};

// Internal helper functions that return data directly (for dashboard use)
const getHeatMapDataInternal = async () => {
  const pollingStations = await PollingStation.findAll({
    include: [
      {
        model: Voter,
        as: "voters",
        attributes: ["id"],
      },
      {
        model: Supporter,
        as: "supporters",
        attributes: ["id"],
      },
    ],
    attributes: [
      "id",
      "name",
      "xCoordinate",
      "yCoordinate",
      "registeredVoters",
      "ward",
      "constituency",
      "county",
    ],
  });

  return pollingStations.map((station) => {
    const voterCount = station.voters ? station.voters.length : 0;
    const supporterCount = station.supporters ? station.supporters.length : 0;
    const registeredVoters = station.registeredVoters || 0;

    const voterDensity =
      registeredVoters > 0 ? (voterCount / registeredVoters) * 100 : 0;
    const supporterDensity =
      voterCount > 0 ? (supporterCount / voterCount) * 100 : 0;
    const capacityUtilization = voterDensity;

    return {
      id: station.id,
      name: station.name,
      coordinates: [
        parseFloat(station.xCoordinate),
        parseFloat(station.yCoordinate),
      ],
      ward: station.ward,
      constituency: station.constituency,
      county: station.county,
      registeredVoters,
      actualVoters: voterCount,
      supporters: supporterCount,
      voterDensity: Math.round(voterDensity * 100) / 100,
      supporterDensity: Math.round(supporterDensity * 100) / 100,
      capacityUtilization: Math.round(capacityUtilization * 100) / 100,
      heatIntensity: Math.min(capacityUtilization / 100, 1),
    };
  });
};

const getBarChartDataInternal = async () => {
  const pollingStations = await PollingStation.findAll({
    include: [
      {
        model: Voter,
        as: "voters",
        attributes: ["id"],
      },
      {
        model: Supporter,
        as: "supporters",
        attributes: ["id"],
      },
    ],
    attributes: [
      "id",
      "name",
      "registeredVoters",
      "ward",
      "constituency",
      "county",
    ],
  });

  const groupedData = {};
  pollingStations.forEach((station) => {
    const groupKey = station.ward || "Unknown";
    if (!groupedData[groupKey]) {
      groupedData[groupKey] = {
        name: groupKey,
        totalStations: 0,
        totalRegisteredVoters: 0,
        totalActualVoters: 0,
        totalSupporters: 0,
        voterRegistrationRate: 0,
        supporterDensity: 0,
        capacityUtilization: 0,
      };
    }

    const voterCount = station.voters ? station.voters.length : 0;
    const supporterCount = station.supporters ? station.supporters.length : 0;
    const registeredVoters = station.registeredVoters || 0;

    groupedData[groupKey].totalStations += 1;
    groupedData[groupKey].totalRegisteredVoters += registeredVoters;
    groupedData[groupKey].totalActualVoters += voterCount;
    groupedData[groupKey].totalSupporters += supporterCount;
  });

  return Object.values(groupedData).map((group) => {
    const voterRegistrationRate =
      group.totalRegisteredVoters > 0
        ? (group.totalActualVoters / group.totalRegisteredVoters) * 100
        : 0;
    const supporterDensity =
      group.totalActualVoters > 0
        ? (group.totalSupporters / group.totalActualVoters) * 100
        : 0;
    const capacityUtilization = voterRegistrationRate;

    return {
      ...group,
      voterRegistrationRate: Math.round(voterRegistrationRate * 100) / 100,
      supporterDensity: Math.round(supporterDensity * 100) / 100,
      capacityUtilization: Math.round(capacityUtilization * 100) / 100,
    };
  });
};

const getPieChartDataInternal = async () => {
  const pollingStations = await PollingStation.findAll({
    include: [
      {
        model: Voter,
        as: "voters",
        attributes: ["id"],
      },
    ],
    attributes: ["id", "name", "ward", "constituency"],
  });

  return pollingStations
    .map((station) => ({
      name: station.name,
      value: station.voters ? station.voters.length : 0,
      ward: station.ward,
      constituency: station.constituency,
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
};

const getTrendLineDataInternal = async () => {
  const now = new Date();
  const startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const voters = await Voter.findAll({
    where: {
      createdAt: {
        [Op.gte]: startDate,
      },
    },
    attributes: ["createdAt"],
    order: [["createdAt", "ASC"]],
  });

  const dailyData = {};
  voters.forEach((voter) => {
    const date = voter.createdAt.toISOString().split("T")[0];
    dailyData[date] = (dailyData[date] || 0) + 1;
  });

  const trendData = Object.entries(dailyData).map(([date, count]) => ({
    date,
    value: count,
    cumulative: 0,
  }));

  let cumulative = 0;
  trendData.forEach((item) => {
    cumulative += item.value;
    item.cumulative = cumulative;
  });

  return trendData;
};

const getGaugeDataInternal = async () => {
  const pollingStations = await PollingStation.findAll({
    include: [
      {
        model: Voter,
        as: "voters",
        attributes: ["id"],
      },
      {
        model: Supporter,
        as: "supporters",
        attributes: ["id"],
      },
    ],
    attributes: ["id", "name", "registeredVoters"],
  });

  const totalRegisteredVoters = pollingStations.reduce(
    (sum, station) => sum + (station.registeredVoters || 0),
    0
  );
  const totalActualVoters = pollingStations.reduce(
    (sum, station) => sum + (station.voters ? station.voters.length : 0),
    0
  );
  const totalSupporters = pollingStations.reduce(
    (sum, station) =>
      sum + (station.supporters ? station.supporters.length : 0),
    0
  );

  const voterRegistrationRate =
    totalRegisteredVoters > 0
      ? (totalActualVoters / totalRegisteredVoters) * 100
      : 0;
  const supporterDensity =
    totalActualVoters > 0 ? (totalSupporters / totalActualVoters) * 100 : 0;

  const stationUtilization = pollingStations.map((station) => {
    const actualVoters = station.voters ? station.voters.length : 0;
    const registeredVoters = station.registeredVoters || 0;
    const utilization =
      registeredVoters > 0 ? (actualVoters / registeredVoters) * 100 : 0;

    return {
      stationId: station.id,
      stationName: station.name,
      utilization: Math.round(utilization * 100) / 100,
      actualVoters,
      registeredVoters,
      status: utilization >= 80 ? "High" : utilization >= 50 ? "Medium" : "Low",
    };
  });

  return {
    overall: {
      voterRegistrationRate: Math.round(voterRegistrationRate * 100) / 100,
      supporterDensity: Math.round(supporterDensity * 100) / 100,
      totalRegisteredVoters,
      totalActualVoters,
      totalSupporters,
      totalStations: pollingStations.length,
    },
    byStation: stationUtilization,
    utilizationLevels: {
      high: stationUtilization.filter((s) => s.utilization >= 80).length,
      medium: stationUtilization.filter(
        (s) => s.utilization >= 50 && s.utilization < 80
      ).length,
      low: stationUtilization.filter((s) => s.utilization < 50).length,
    },
    performance: {
      excellent: stationUtilization.filter((s) => s.utilization >= 90).length,
      good: stationUtilization.filter(
        (s) => s.utilization >= 70 && s.utilization < 90
      ).length,
      fair: stationUtilization.filter(
        (s) => s.utilization >= 50 && s.utilization < 70
      ).length,
      poor: stationUtilization.filter((s) => s.utilization < 50).length,
    },
  };
};

// 6. Comprehensive Analytics Dashboard
const getDashboardAnalytics = async (req, res) => {
  try {
    // Get all data in parallel for dashboard
    const [heatMapData, barChartData, pieChartData, trendLineData, gaugeData] =
      await Promise.all([
        getHeatMapDataInternal(),
        getBarChartDataInternal(),
        getPieChartDataInternal(),
        getTrendLineDataInternal(),
        getGaugeDataInternal(),
      ]);

    // Get additional summary statistics
    const totalVoters = await Voter.count();
    const totalSupporters = await Supporter.count();
    const totalPollingStations = await PollingStation.count();
    const totalAdmins = await Admin.count();

    const dashboardData = {
      overview: {
        totalVoters,
        totalSupporters,
        totalPollingStations,
        totalAdmins,
        voterSupporterRatio:
          totalVoters > 0
            ? Math.round((totalSupporters / totalVoters) * 100) / 100
            : 0,
      },
      heatMap: heatMapData,
      barChart: barChartData,
      pieChart: pieChartData,
      trendLine: trendLineData,
      gauge: gaugeData,
      lastUpdated: new Date().toISOString(),
    };

    res.json({
      success: true,
      data: dashboardData,
    });
  } catch (error) {
    console.error("Error fetching dashboard analytics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard analytics",
      error: error.message,
    });
  }
};

module.exports = {
  getHeatMapData,
  getBarChartData,
  getPieChartData,
  getTrendLineData,
  getGaugeData,
  getDashboardAnalytics,
};
