const { Voter, Admin, PollingStation } = require("../models");

// Get all voters
const getAllVoters = async (req, res) => {
  try {
    const { page = 1, limit = 10, pollingStationId, isActive } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (pollingStationId) whereClause.pollingStationId = pollingStationId;
    if (isActive !== undefined) whereClause.isActive = isActive === "true";

    const { count, rows: voters } = await Voter.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: PollingStation,
          as: "pollingStation",
          attributes: ["id", "name", "address"],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      success: true,
      data: voters,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching voters:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch voters",
      error: error.message,
    });
  }
};

// Get voter by ID
const getVoterById = async (req, res) => {
  try {
    const { id } = req.params;
    const voter = await Voter.findByPk(id, {
      include: [
        {
          model: PollingStation,
          as: "pollingStation",
          attributes: ["id", "name", "address"],
        },
      ],
    });

    if (!voter) {
      return res.status(404).json({
        success: false,
        message: "Voter not found",
      });
    }

    res.json({
      success: true,
      data: voter,
    });
  } catch (error) {
    console.error("Error fetching voter:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch voter",
      error: error.message,
    });
  }
};

// Create new voter
const createVoter = async (req, res) => {
  try {
    const { voterNumber, name, idNumber, pollingStationId } = req.body;

    // Check if voter number already exists
    if (voterNumber) {
      const existingVoter = await Voter.findOne({ where: { voterNumber } });
      if (existingVoter) {
        return res.status(400).json({
          success: false,
          message: "Voter with this number already exists",
        });
      }
    }

    // Check if ID number already exists
    if (idNumber) {
      const existingVoter = await Voter.findOne({ where: { idNumber } });
      if (existingVoter) {
        return res.status(400).json({
          success: false,
          message: "Voter with this ID number already exists",
        });
      }
    }

    const voter = await Voter.create({
      voterNumber,
      name,
      idNumber,
      pollingStationId,
    });

    res.status(201).json({
      success: true,
      message: "Voter created successfully",
      data: voter,
    });
  } catch (error) {
    console.error("Error creating voter:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create voter",
      error: error.message,
    });
  }
};

// Update voter
const updateVoter = async (req, res) => {
  try {
    const { id } = req.params;
    const { voterNumber, name, idNumber, pollingStationId, isActive } =
      req.body;

    const voter = await Voter.findByPk(id);
    if (!voter) {
      return res.status(404).json({
        success: false,
        message: "Voter not found",
      });
    }

    // Check if voter number is being changed and if it already exists
    if (voterNumber && voterNumber !== voter.voterNumber) {
      const existingVoter = await Voter.findOne({ where: { voterNumber } });
      if (existingVoter) {
        return res.status(400).json({
          success: false,
          message: "Voter with this number already exists",
        });
      }
    }

    // Check if ID number is being changed and if it already exists
    if (idNumber && idNumber !== voter.idNumber) {
      const existingVoter = await Voter.findOne({ where: { idNumber } });
      if (existingVoter) {
        return res.status(400).json({
          success: false,
          message: "Voter with this ID number already exists",
        });
      }
    }

    await voter.update({
      voterNumber: voterNumber !== undefined ? voterNumber : voter.voterNumber,
      name: name !== undefined ? name : voter.name,
      idNumber: idNumber !== undefined ? idNumber : voter.idNumber,
      pollingStationId:
        pollingStationId !== undefined
          ? pollingStationId
          : voter.pollingStationId,
      isActive: isActive !== undefined ? isActive : voter.isActive,
    });

    res.json({
      success: true,
      message: "Voter updated successfully",
      data: voter,
    });
  } catch (error) {
    console.error("Error updating voter:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update voter",
      error: error.message,
    });
  }
};

// Delete voter
const deleteVoter = async (req, res) => {
  try {
    const { id } = req.params;

    const voter = await Voter.findByPk(id);
    if (!voter) {
      return res.status(404).json({
        success: false,
        message: "Voter not found",
      });
    }

    await voter.destroy();

    res.json({
      success: true,
      message: "Voter deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting voter:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete voter",
      error: error.message,
    });
  }
};

// Get voters by polling station
const getVotersByPollingStation = async (req, res) => {
  try {
    const { pollingStationId } = req.params;
    const { isActive } = req.query;

    const whereClause = { pollingStationId };
    if (isActive !== undefined) whereClause.isActive = isActive === "true";

    const voters = await Voter.findAll({
      where: whereClause,
      include: [
        {
          model: PollingStation,
          as: "pollingStation",
          attributes: ["id", "name", "address"],
        },
      ],
      order: [["name", "ASC"]],
    });

    res.json({
      success: true,
      data: voters,
      count: voters.length,
    });
  } catch (error) {
    console.error("Error fetching voters by polling station:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch voters by polling station",
      error: error.message,
    });
  }
};

// Get voters by polling station (renamed from county)
const getVotersByPollingStationId = async (req, res) => {
  try {
    const { pollingStationId } = req.params;
    const { isActive } = req.query;

    const whereClause = { pollingStationId };
    if (isActive !== undefined) whereClause.isActive = isActive === "true";

    const voters = await Voter.findAll({
      where: whereClause,
      include: [
        {
          model: PollingStation,
          as: "pollingStation",
          attributes: ["id", "name", "address"],
        },
      ],
      order: [["name", "ASC"]],
    });

    res.json({
      success: true,
      data: voters,
      count: voters.length,
    });
  } catch (error) {
    console.error("Error fetching voters by polling station:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch voters by polling station",
      error: error.message,
    });
  }
};

// Search voters
const searchVoters = async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    if (!q) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const { count, rows: voters } = await Voter.findAndCountAll({
      where: {
        [Voter.sequelize.Op.or]: [
          { name: { [Voter.sequelize.Op.iLike]: `%${q}%` } },
          { voterId: { [Voter.sequelize.Op.iLike]: `%${q}%` } },
          { idNumber: { [Voter.sequelize.Op.iLike]: `%${q}%` } },
        ],
      },
      include: [
        {
          model: PollingStation,
          as: "pollingStation",
          attributes: ["id", "name", "address"],
        },
      ],
      order: [["name", "ASC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      success: true,
      data: voters,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Error searching voters:", error);
    res.status(500).json({
      success: false,
      message: "Failed to search voters",
      error: error.message,
    });
  }
};

// Get voter statistics
const getVoterStats = async (req, res) => {
  try {
    const totalVoters = await Voter.count();
    const activeVoters = await Voter.count({ where: { isActive: true } });

    const votersBySupportLevel = await Voter.findAll({
      attributes: [
        "supportLevel",
        [Voter.sequelize.fn("COUNT", Voter.sequelize.col("id")), "count"],
      ],
      group: ["supportLevel"],
      raw: true,
    });

    const votersByGender = await Voter.findAll({
      attributes: [
        "gender",
        [Voter.sequelize.fn("COUNT", Voter.sequelize.col("id")), "count"],
      ],
      group: ["gender"],
      raw: true,
    });

    const votersByCounty = await Voter.findAll({
      attributes: [
        "county",
        [Voter.sequelize.fn("COUNT", Voter.sequelize.col("id")), "count"],
      ],
      group: ["county"],
      raw: true,
    });

    const votersByConstituency = await Voter.findAll({
      attributes: [
        "constituency",
        [Voter.sequelize.fn("COUNT", Voter.sequelize.col("id")), "count"],
      ],
      group: ["constituency"],
      raw: true,
    });

    res.json({
      success: true,
      data: {
        totalVoters,
        activeVoters,
        inactiveVoters: totalVoters - activeVoters,
        votersBySupportLevel,
        votersByGender,
        votersByCounty,
        votersByConstituency,
      },
    });
  } catch (error) {
    console.error("Error fetching voter statistics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch voter statistics",
      error: error.message,
    });
  }
};

// Bulk create voters
const bulkCreateVoters = async (req, res) => {
  const transaction = await Voter.sequelize.transaction();

  try {
    console.log("Bulk create voters request received");
    const { voters } = req.body;
    console.log("Received voters data:", voters);

    if (!voters || !Array.isArray(voters) || voters.length === 0) {
      console.log("No voters data provided");
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Voters array is required and must not be empty",
      });
    }

    const results = {
      created: 0,
      errors: [],
      total: voters.length,
    };

    // Process voters in batches to avoid overwhelming the database
    const batchSize = 50;
    for (let i = 0; i < voters.length; i += batchSize) {
      const batch = voters.slice(i, i + batchSize);

      for (const voterData of batch) {
        try {
          // Validate required fields
          if (!voterData.voterNumber || !voterData.name) {
            results.errors.push({
              row: voterData.rowNumber || i + 1,
              error:
                "Missing required fields: voterNumber and name are required",
              data: voterData,
            });
            continue;
          }

          // Check for duplicate voter number
          const existingVoter = await Voter.findOne({
            where: { voterNumber: voterData.voterNumber },
            transaction,
          });

          if (existingVoter) {
            results.errors.push({
              row: voterData.rowNumber || i + 1,
              error: `Voter Number ${voterData.voterNumber} already exists`,
              data: voterData,
            });
            continue;
          }

          // Check for duplicate ID number if provided
          if (voterData.idNumber) {
            const existingIdNumber = await Voter.findOne({
              where: { idNumber: voterData.idNumber },
              transaction,
            });

            if (existingIdNumber) {
              results.errors.push({
                row: voterData.rowNumber || i + 1,
                error: `ID Number ${voterData.idNumber} already exists`,
                data: voterData,
              });
              continue;
            }
          }

          // Create voter
          console.log("Creating voter:", voterData);
          const newVoter = await Voter.create(
            {
              voterNumber: voterData.voterNumber,
              name: voterData.name,
              idNumber: voterData.idNumber || null,
              pollingStationId: voterData.pollingStationId || null,
              isActive:
                voterData.isActive !== undefined ? voterData.isActive : true,
            },
            { transaction }
          );
          console.log("Voter created successfully:", newVoter.id);

          results.created++;
        } catch (error) {
          results.errors.push({
            row: voterData.rowNumber || i + 1,
            error: error.message,
            data: voterData,
          });
        }
      }
    }

    // Commit the transaction
    await transaction.commit();
    console.log("Bulk upload completed. Results:", results);
    res.json({
      success: true,
      message: `Bulk upload completed. Created ${results.created} out of ${results.total} voters.`,
      data: results,
    });
  } catch (error) {
    // Rollback the transaction on error
    await transaction.rollback();
    console.error("Error in bulk create voters:", error);
    res.status(500).json({
      success: false,
      message: "Failed to process bulk voter creation",
      error: error.message,
    });
  }
};

module.exports = {
  getAllVoters,
  getVoterById,
  createVoter,
  updateVoter,
  deleteVoter,
  getVotersByPollingStation,
  getVotersByPollingStationId,
  searchVoters,
  getVoterStats,
  bulkCreateVoters,
};
