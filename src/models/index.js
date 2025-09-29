const { sequelize } = require("../config/database");

// Import all models
const Admin = require("./admin")(sequelize);
const Supporter = require("./supporter")(sequelize);
const PollingStation = require("./pollingStation")(sequelize);
const Office = require("./office")(sequelize);
const Event = require("./event")(sequelize);
const Voter = require("./voter")(sequelize);

const models = {
  Admin,
  Supporter,
  PollingStation,
  Office,
  Event,
  Voter,
};

// Initialize models
Admin.sync({ force: false });
Office.sync({ force: false });
PollingStation.sync({ force: false });
Supporter.sync({ force: false });
Voter.sync({ force: false });
Event.sync({ force: false });

const setupAssociations = () => {
  try {
    // Voter belongs to PollingStation
    models.Voter.belongsTo(models.PollingStation, {
      foreignKey: "pollingStationId",
      as: "pollingStation",
    });

    // PollingStation has many Voters
    models.PollingStation.hasMany(models.Voter, {
      foreignKey: "pollingStationId",
      as: "voters",
    });

    // Supporter belongs to PollingStation
    models.Supporter.belongsTo(models.PollingStation, {
      foreignKey: "pollingStationId",
      as: "pollingStation",
    });

    // PollingStation has many Supporters
    models.PollingStation.hasMany(models.Supporter, {
      foreignKey: "pollingStationId",
      as: "supporters",
    });

    // Admin can create/manage Events
    models.Event.belongsTo(models.Admin, {
      foreignKey: "createdBy",
      as: "creator",
    });

    models.Admin.hasMany(models.Event, {
      foreignKey: "createdBy",
      as: "createdEvents",
    });

    // Admin can manage Offices
    models.Admin.hasMany(models.Office, {
      foreignKey: "managedBy",
      as: "managedOffices",
    });

    models.Office.belongsTo(models.Admin, {
      foreignKey: "managedBy",
      as: "manager",
    });

    // Admin can manage PollingStations
    models.Admin.hasMany(models.PollingStation, {
      foreignKey: "assignedTo",
      as: "assignedPollingStations",
    });

    models.PollingStation.belongsTo(models.Admin, {
      foreignKey: "assignedTo",
      as: "assignedAdmin",
    });
  } catch (error) {
    console.error("❌ Error during setupAssociations:", error);
  }
};

module.exports = { ...models, setupAssociations, sequelize };
