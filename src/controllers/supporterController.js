const { Supporter, PollingStation } = require("../models");
const { Op } = require("sequelize");
const { sequelize } = require("../config/database");

// Get all supporters
const getAllSupporters = async (req, res) => {
  try {
    const { page = 1, limit = 10, supporterType } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (supporterType) whereClause.supporterType = supporterType;

    const { count, rows: supporters } = await Supporter.findAndCountAll({
      where: whereClause,
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      success: true,
      data: supporters,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching supporters:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch supporters",
      error: error.message,
    });
  }
};

// Get supporter by ID
const getSupporterById = async (req, res) => {
  try {
    const { id } = req.params;
    const supporter = await Supporter.findByPk(id);

    if (!supporter) {
      return res.status(404).json({
        success: false,
        message: "Supporter not found",
      });
    }

    res.json({
      success: true,
      data: supporter,
    });
  } catch (error) {
    console.error("Error fetching supporter:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch supporter",
      error: error.message,
    });
  }
};

// Create new supporter
const createSupporter = async (req, res) => {
  try {
    const { name, phone, supporterType, pollingStationId } = req.body;

    const supporter = await Supporter.create({
      name,
      phone,
      supporterType: supporterType || "volunteer",
      pollingStationId,
    });

    res.status(201).json({
      success: true,
      message: "Supporter created successfully",
      data: supporter,
    });
  } catch (error) {
    console.error("Error creating supporter:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create supporter",
      error: error.message,
    });
  }
};

// Update supporter
const updateSupporter = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, supporterType, pollingStationId } = req.body;

    const supporter = await Supporter.findByPk(id);
    if (!supporter) {
      return res.status(404).json({
        success: false,
        message: "Supporter not found",
      });
    }

    await supporter.update({
      name: name || supporter.name,
      phone: phone !== undefined ? phone : supporter.phone,
      supporterType: supporterType || supporter.supporterType,
      pollingStationId:
        pollingStationId !== undefined
          ? pollingStationId
          : supporter.pollingStationId,
    });

    res.json({
      success: true,
      message: "Supporter updated successfully",
      data: supporter,
    });
  } catch (error) {
    console.error("Error updating supporter:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update supporter",
      error: error.message,
    });
  }
};

// Delete supporter
const deleteSupporter = async (req, res) => {
  try {
    const { id } = req.params;

    const supporter = await Supporter.findByPk(id);
    if (!supporter) {
      return res.status(404).json({
        success: false,
        message: "Supporter not found",
      });
    }

    await supporter.destroy();

    res.json({
      success: true,
      message: "Supporter deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting supporter:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete supporter",
      error: error.message,
    });
  }
};

// Get supporters by polling station (paginated)
const getSupportersByPollingStation = async (req, res) => {
  try {
    const { pollingStationId } = req.params;
    const { page = 1, limit = 10, supporterType } = req.query;
    const offset = (page - 1) * limit;

    if (!pollingStationId) {
      return res.status(400).json({
        success: false,
        message: "Polling station ID is required",
      });
    }

    const whereClause = {
      pollingStationId: parseInt(pollingStationId),
    };

    if (supporterType) {
      whereClause.supporterType = supporterType;
    }

    const { count, rows: supporters } = await Supporter.findAndCountAll({
      where: whereClause,
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      success: true,
      data: supporters,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching supporters by polling station:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch supporters by polling station",
      error: error.message,
    });
  }
};

// Get supporters by type
const getSupportersByType = async (req, res) => {
  try {
    const { type } = req.params;

    const supporters = await Supporter.findAll({
      where: {
        supporterType: type,
      },
      order: [["createdAt", "DESC"]],
    });

    res.json({
      success: true,
      data: supporters,
      count: supporters.length,
    });
  } catch (error) {
    console.error("Error fetching supporters by type:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch supporters by type",
      error: error.message,
    });
  }
};

// Get supporter statistics
const getSupporterStatistics = async (req, res) => {
  try {
    // Get total count of supporters
    const totalSupporters = await Supporter.count();

    // Get count by supporter type
    const supportersByType = await Supporter.findAll({
      attributes: [
        "supporterType",
        [sequelize.fn("COUNT", sequelize.col("Supporter.id")), "count"],
      ],
      group: ["supporterType"],
      raw: true,
    });

    // Get all polling stations first
    const allPollingStations = await PollingStation.findAll({
      attributes: ["id", "name", "ward", "constituency", "county"],
    });

    // Get count by polling station (only those with supporters)
    const supportersByStation = await Supporter.findAll({
      attributes: [
        "pollingStationId",
        [sequelize.fn("COUNT", sequelize.col("Supporter.id")), "count"],
      ],
      include: [
        {
          model: PollingStation,
          as: "pollingStation",
          attributes: ["id", "name", "ward", "constituency", "county"],
          required: true,
        },
      ],
      group: [
        "pollingStationId",
        "pollingStation.id",
        "pollingStation.name",
        "pollingStation.ward",
        "pollingStation.constituency",
        "pollingStation.county",
      ],
      raw: false,
    });

    // Define all possible supporter types
    const allSupporterTypes = ["volunteer", "donor", "advocate", "organizer"];

    // Format the data and ensure all types are included
    const formattedByType = allSupporterTypes.map((type) => {
      const foundType = supportersByType.find(
        (item) => item.supporterType === type
      );
      return {
        type: type,
        count: foundType ? parseInt(foundType.count) : 0,
      };
    });

    // Format polling station data and ensure all stations are included
    const formattedByStation = allPollingStations.map((station) => {
      const foundStation = supportersByStation.find(
        (item) => item.pollingStationId === station.id
      );
      return {
        pollingStationId: station.id,
        pollingStation: {
          id: station.id,
          name: station.name,
          ward: station.ward,
          constituency: station.constituency,
          county: station.county,
        },
        count: foundStation ? parseInt(foundStation.dataValues.count) : 0,
      };
    });

    // Calculate summary statistics
    const summary = {
      totalSupporters,
      totalPollingStations: formattedByStation.length,
      supportersByType: formattedByType,
      supportersByStation: formattedByStation,
      typeBreakdown: {
        volunteer:
          formattedByType.find((item) => item.type === "volunteer")?.count || 0,
        donor:
          formattedByType.find((item) => item.type === "donor")?.count || 0,
        advocate:
          formattedByType.find((item) => item.type === "advocate")?.count || 0,
        organizer:
          formattedByType.find((item) => item.type === "organizer")?.count || 0,
      },
    };

    res.json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error("Error fetching supporter statistics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch supporter statistics",
      error: error.message,
    });
  }
};

module.exports = {
  getAllSupporters,
  getSupporterById,
  createSupporter,
  updateSupporter,
  deleteSupporter,
  getSupportersByPollingStation,
  getSupportersByType,
  getSupporterStatistics,
};
