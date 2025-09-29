const { PollingStation, Voter, Admin, Supporter } = require("../models");
const { Op } = require("sequelize");
const { sequelize } = require("../config/database");

// Get all polling stations
const getAllPollingStations = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      county,
      constituency,
      ward,
      isActive,
      search,
      searchColumn,
      searchValue,
    } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};

    // Basic filters
    if (county) whereClause.county = county;
    if (constituency) whereClause.constituency = constituency;
    if (ward) whereClause.ward = ward;
    if (isActive !== undefined) whereClause.isActive = isActive === "true";

    // Search functionality
    if (search && search.trim()) {
      // Global search across multiple fields (case-insensitive)
      const searchTerm = search.trim();
      const searchConditions = [
        { name: { [Op.iLike]: `%${searchTerm}%` } },
        { address: { [Op.iLike]: `%${searchTerm}%` } },
        { ward: { [Op.iLike]: `%${searchTerm}%` } },
        { constituency: { [Op.iLike]: `%${searchTerm}%` } },
        { county: { [Op.iLike]: `%${searchTerm}%` } },
      ];

      // Add numeric field searches only if search term is numeric
      if (!isNaN(searchTerm)) {
        searchConditions.push(
          { registeredVoters: parseInt(searchTerm) },
          // Use raw SQL for coordinate search with string casting
          {
            xCoordinate: {
              [Op.and]: [
                sequelize.where(
                  sequelize.cast(sequelize.col("xCoordinate"), "TEXT"),
                  { [Op.iLike]: `%${searchTerm}%` }
                ),
              ],
            },
          },
          {
            yCoordinate: {
              [Op.and]: [
                sequelize.where(
                  sequelize.cast(sequelize.col("yCoordinate"), "TEXT"),
                  { [Op.iLike]: `%${searchTerm}%` }
                ),
              ],
            },
          }
        );
      }

      whereClause[Op.or] = searchConditions;
    } else if (searchColumn && searchValue && searchValue.trim()) {
      // Column-specific search (case-insensitive)
      const searchTerm = searchValue.trim();

      switch (searchColumn) {
        case "name":
          whereClause.name = { [Op.iLike]: `%${searchTerm}%` };
          break;
        case "address":
          whereClause.address = { [Op.iLike]: `%${searchTerm}%` };
          break;
        case "ward":
          whereClause.ward = { [Op.iLike]: `%${searchTerm}%` };
          break;
        case "constituency":
          whereClause.constituency = { [Op.iLike]: `%${searchTerm}%` };
          break;
        case "county":
          whereClause.county = { [Op.iLike]: `%${searchTerm}%` };
          break;
        case "isActive":
          // Handle status search (Active/Inactive)
          const isActiveValue = searchTerm.toLowerCase();
          if (
            isActiveValue === "active" ||
            isActiveValue === "true" ||
            isActiveValue === "1"
          ) {
            whereClause.isActive = true;
          } else if (
            isActiveValue === "inactive" ||
            isActiveValue === "false" ||
            isActiveValue === "0"
          ) {
            whereClause.isActive = false;
          }
          break;
        case "registeredVoters":
          // Search in registered voters - exact match for numeric values
          if (!isNaN(searchTerm)) {
            whereClause.registeredVoters = parseInt(searchTerm);
          }
          break;
        case "coordinates":
          // Search in both x and y coordinates using string casting
          whereClause[Op.or] = [
            {
              xCoordinate: {
                [Op.and]: [
                  sequelize.where(
                    sequelize.cast(sequelize.col("xCoordinate"), "TEXT"),
                    { [Op.iLike]: `%${searchTerm}%` }
                  ),
                ],
              },
            },
            {
              yCoordinate: {
                [Op.and]: [
                  sequelize.where(
                    sequelize.cast(sequelize.col("yCoordinate"), "TEXT"),
                    { [Op.iLike]: `%${searchTerm}%` }
                  ),
                ],
              },
            },
          ];
          break;
        default:
          // If column is not recognized, search in name as fallback
          whereClause.name = { [Op.iLike]: `%${searchTerm}%` };
      }
    }

    const { count, rows: pollingStations } =
      await PollingStation.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Admin,
            as: "assignedAdmin",
            attributes: ["id", "name", "email"],
          },
        ],
        order: [["createdAt", "DESC"]],
        limit: parseInt(limit),
        offset: parseInt(offset),
      });

    res.json({
      success: true,
      data: pollingStations,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching polling stations:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch polling stations",
      error: error.message,
    });
  }
};

// Get polling station by ID
const getPollingStationById = async (req, res) => {
  try {
    const { id } = req.params;
    const pollingStation = await PollingStation.findByPk(id, {
      include: [
        {
          model: Admin,
          as: "assignedAdmin",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    if (!pollingStation) {
      return res.status(404).json({
        success: false,
        message: "Polling station not found",
      });
    }

    res.json({
      success: true,
      data: pollingStation,
    });
  } catch (error) {
    console.error("Error fetching polling station:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch polling station",
      error: error.message,
    });
  }
};

// Create new polling station
const createPollingStation = async (req, res) => {
  try {
    const {
      name,
      xCoordinate,
      yCoordinate,
      address,
      ward,
      constituency,
      county,
      registeredVoters,
      assignedTo,
    } = req.body;

    // Validate coordinates
    if (!xCoordinate || !yCoordinate) {
      return res.status(400).json({
        success: false,
        message: "X and Y coordinates are required",
      });
    }

    const pollingStation = await PollingStation.create({
      name,
      xCoordinate: parseFloat(xCoordinate),
      yCoordinate: parseFloat(yCoordinate),
      address,
      ward,
      constituency,
      county,
      registeredVoters: registeredVoters || 0,
      assignedTo,
    });

    // Fetch with associations
    const stationWithDetails = await PollingStation.findByPk(
      pollingStation.id,
      {
        include: [
          {
            model: Admin,
            as: "assignedAdmin",
            attributes: ["id", "name", "email"],
          },
        ],
      }
    );

    res.status(201).json({
      success: true,
      message: "Polling station created successfully",
      data: stationWithDetails,
    });
  } catch (error) {
    console.error("Error creating polling station:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create polling station",
      error: error.message,
    });
  }
};

// Update polling station
const updatePollingStation = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      xCoordinate,
      yCoordinate,
      address,
      ward,
      constituency,
      county,
      registeredVoters,
      assignedTo,
      isActive,
    } = req.body;

    const pollingStation = await PollingStation.findByPk(id);
    if (!pollingStation) {
      return res.status(404).json({
        success: false,
        message: "Polling station not found",
      });
    }

    await pollingStation.update({
      name: name || pollingStation.name,
      xCoordinate:
        xCoordinate !== undefined
          ? parseFloat(xCoordinate)
          : pollingStation.xCoordinate,
      yCoordinate:
        yCoordinate !== undefined
          ? parseFloat(yCoordinate)
          : pollingStation.yCoordinate,
      address: address !== undefined ? address : pollingStation.address,
      ward: ward !== undefined ? ward : pollingStation.ward,
      constituency:
        constituency !== undefined ? constituency : pollingStation.constituency,
      county: county !== undefined ? county : pollingStation.county,
      registeredVoters:
        registeredVoters !== undefined
          ? registeredVoters
          : pollingStation.registeredVoters,
      assignedTo:
        assignedTo !== undefined ? assignedTo : pollingStation.assignedTo,
      isActive: isActive !== undefined ? isActive : pollingStation.isActive,
    });

    // Fetch with associations
    const stationWithDetails = await PollingStation.findByPk(
      pollingStation.id,
      {
        include: [
          {
            model: Admin,
            as: "assignedAdmin",
            attributes: ["id", "name", "email"],
          },
        ],
      }
    );

    res.json({
      success: true,
      message: "Polling station updated successfully",
      data: stationWithDetails,
    });
  } catch (error) {
    console.error("Error updating polling station:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update polling station",
      error: error.message,
    });
  }
};

// Delete polling station
const deletePollingStation = async (req, res) => {
  try {
    const { id } = req.params;

    const pollingStation = await PollingStation.findByPk(id);
    if (!pollingStation) {
      return res.status(404).json({
        success: false,
        message: "Polling station not found",
      });
    }

    await pollingStation.destroy();

    res.json({
      success: true,
      message: "Polling station deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting polling station:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete polling station",
      error: error.message,
    });
  }
};

// Get polling stations by location (within radius)
const getPollingStationsByLocation = async (req, res) => {
  try {
    const { latitude, longitude, radius = 10 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: "Latitude and longitude are required",
      });
    }

    const pollingStations = await PollingStation.findAll({
      where: {
        isActive: true,
      },
    });

    const nearbyStations = pollingStations.filter((station) => {
      const distance = Math.sqrt(
        Math.pow(station.xCoordinate - parseFloat(longitude), 2) +
          Math.pow(station.yCoordinate - parseFloat(latitude), 2)
      );
      return distance <= parseFloat(radius);
    });

    res.json({
      success: true,
      data: nearbyStations,
      count: nearbyStations.length,
    });
  } catch (error) {
    console.error("Error fetching polling stations by location:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch polling stations by location",
      error: error.message,
    });
  }
};

// Get polling stations by county
const getPollingStationsByCounty = async (req, res) => {
  try {
    const { county } = req.params;

    const pollingStations = await PollingStation.findAll({
      where: {
        county: county,
        isActive: true,
      },
      include: [
        {
          model: Admin,
          as: "assignedAdmin",
          attributes: ["id", "name", "email"],
        },
      ],
      order: [["name", "ASC"]],
    });

    res.json({
      success: true,
      data: pollingStations,
      count: pollingStations.length,
    });
  } catch (error) {
    console.error("Error fetching polling stations by county:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch polling stations by county",
      error: error.message,
    });
  }
};

// Get polling station statistics
const getPollingStationStats = async (req, res) => {
  try {
    const { id } = req.params;

    const pollingStation = await PollingStation.findByPk(id);

    if (!pollingStation) {
      return res.status(404).json({
        success: false,
        message: "Polling station not found",
      });
    }

    res.json({
      success: true,
      data: {
        pollingStation: {
          id: pollingStation.id,
          name: pollingStation.name,
          registeredVoters: pollingStation.registeredVoters,
          address: pollingStation.address,
          county: pollingStation.county,
          constituency: pollingStation.constituency,
          ward: pollingStation.ward,
          isActive: pollingStation.isActive,
        },
        statistics: {
          message:
            "Voter statistics not available - voters are managed independently",
        },
      },
    });
  } catch (error) {
    console.error("Error fetching polling station stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch polling station statistics",
      error: error.message,
    });
  }
};

module.exports = {
  getAllPollingStations,
  getPollingStationById,
  createPollingStation,
  updatePollingStation,
  deletePollingStation,
  getPollingStationsByLocation,
  getPollingStationsByCounty,
  getPollingStationStats,
};
