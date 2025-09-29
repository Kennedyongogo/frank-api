const { Office, Admin } = require("../models");

// Get all offices
const getAllOffices = async (req, res) => {
  try {
    const { page = 1, limit = 10, officeType, isActive } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (officeType) whereClause.officeType = officeType;
    if (isActive !== undefined) whereClause.isActive = isActive === "true";

    const { count, rows: offices } = await Office.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Admin,
          as: "manager",
          attributes: ["id", "name", "email"],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      success: true,
      data: offices,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching offices:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch offices",
      error: error.message,
    });
  }
};

// Get office by ID
const getOfficeById = async (req, res) => {
  try {
    const { id } = req.params;
    const office = await Office.findByPk(id, {
      include: [
        {
          model: Admin,
          as: "manager",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    if (!office) {
      return res.status(404).json({
        success: false,
        message: "Office not found",
      });
    }

    res.json({
      success: true,
      data: office,
    });
  } catch (error) {
    console.error("Error fetching office:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch office",
      error: error.message,
    });
  }
};

// Create new office
const createOffice = async (req, res) => {
  try {
    const {
      name,
      xCoordinate,
      yCoordinate,
      officeType,
      address,
      phone,
      email,
      capacity,
      managedBy,
      notes,
    } = req.body;

    // Validate coordinates
    if (!xCoordinate || !yCoordinate) {
      return res.status(400).json({
        success: false,
        message: "X and Y coordinates are required",
      });
    }

    const office = await Office.create({
      name,
      xCoordinate: parseFloat(xCoordinate),
      yCoordinate: parseFloat(yCoordinate),
      officeType: officeType || "field_office",
      address,
      phone,
      email,
      capacity: capacity || null,
      managedBy,
      notes,
    });

    // Fetch with associations
    const officeWithManager = await Office.findByPk(office.id, {
      include: [
        {
          model: Admin,
          as: "manager",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    res.status(201).json({
      success: true,
      message: "Office created successfully",
      data: officeWithManager,
    });
  } catch (error) {
    console.error("Error creating office:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create office",
      error: error.message,
    });
  }
};

// Update office
const updateOffice = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      xCoordinate,
      yCoordinate,
      officeType,
      address,
      phone,
      email,
      capacity,
      managedBy,
      isActive,
      notes,
    } = req.body;

    const office = await Office.findByPk(id);
    if (!office) {
      return res.status(404).json({
        success: false,
        message: "Office not found",
      });
    }

    await office.update({
      name: name || office.name,
      xCoordinate:
        xCoordinate !== undefined
          ? parseFloat(xCoordinate)
          : office.xCoordinate,
      yCoordinate:
        yCoordinate !== undefined
          ? parseFloat(yCoordinate)
          : office.yCoordinate,
      officeType: officeType || office.officeType,
      address: address !== undefined ? address : office.address,
      phone: phone !== undefined ? phone : office.phone,
      email: email !== undefined ? email : office.email,
      capacity: capacity !== undefined ? capacity : office.capacity,
      managedBy: managedBy !== undefined ? managedBy : office.managedBy,
      isActive: isActive !== undefined ? isActive : office.isActive,
      notes: notes !== undefined ? notes : office.notes,
    });

    // Fetch with associations
    const officeWithManager = await Office.findByPk(office.id, {
      include: [
        {
          model: Admin,
          as: "manager",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    res.json({
      success: true,
      message: "Office updated successfully",
      data: officeWithManager,
    });
  } catch (error) {
    console.error("Error updating office:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update office",
      error: error.message,
    });
  }
};

// Delete office
const deleteOffice = async (req, res) => {
  try {
    const { id } = req.params;

    const office = await Office.findByPk(id);
    if (!office) {
      return res.status(404).json({
        success: false,
        message: "Office not found",
      });
    }

    await office.destroy();

    res.json({
      success: true,
      message: "Office deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting office:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete office",
      error: error.message,
    });
  }
};

// Get offices by location (within radius)
const getOfficesByLocation = async (req, res) => {
  try {
    const { latitude, longitude, radius = 10 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: "Latitude and longitude are required",
      });
    }

    const offices = await Office.findAll({
      where: {
        isActive: true,
      },
    });

    const nearbyOffices = offices.filter((office) => {
      const distance = Math.sqrt(
        Math.pow(office.xCoordinate - parseFloat(longitude), 2) +
          Math.pow(office.yCoordinate - parseFloat(latitude), 2)
      );
      return distance <= parseFloat(radius);
    });

    res.json({
      success: true,
      data: nearbyOffices,
      count: nearbyOffices.length,
    });
  } catch (error) {
    console.error("Error fetching offices by location:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch offices by location",
      error: error.message,
    });
  }
};

// Get offices by type
const getOfficesByType = async (req, res) => {
  try {
    const { type } = req.params;

    const offices = await Office.findAll({
      where: {
        officeType: type,
        isActive: true,
      },
      include: [
        {
          model: Admin,
          as: "manager",
          attributes: ["id", "name", "email"],
        },
      ],
      order: [["name", "ASC"]],
    });

    res.json({
      success: true,
      data: offices,
      count: offices.length,
    });
  } catch (error) {
    console.error("Error fetching offices by type:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch offices by type",
      error: error.message,
    });
  }
};

// Get office statistics
const getOfficeStats = async (req, res) => {
  try {
    const totalOffices = await Office.count();
    const activeOffices = await Office.count({ where: { isActive: true } });
    const officesByType = await Office.findAll({
      attributes: [
        "officeType",
        [Office.sequelize.fn("COUNT", Office.sequelize.col("id")), "count"],
      ],
      group: ["officeType"],
      raw: true,
    });

    const officesWithCapacity = await Office.count({
      where: {
        capacity: {
          [Office.sequelize.Op.ne]: null,
        },
      },
    });

    const totalCapacity = await Office.sum("capacity", {
      where: {
        capacity: {
          [Office.sequelize.Op.ne]: null,
        },
      },
    });

    res.json({
      success: true,
      data: {
        totalOffices,
        activeOffices,
        inactiveOffices: totalOffices - activeOffices,
        officesByType,
        officesWithCapacity,
        totalCapacity: totalCapacity || 0,
      },
    });
  } catch (error) {
    console.error("Error fetching office statistics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch office statistics",
      error: error.message,
    });
  }
};

module.exports = {
  getAllOffices,
  getOfficeById,
  createOffice,
  updateOffice,
  deleteOffice,
  getOfficesByLocation,
  getOfficesByType,
  getOfficeStats,
};
