const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const PollingStation = sequelize.define(
    "PollingStation",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      xCoordinate: {
        type: DataTypes.DECIMAL(10, 8),
        allowNull: false,
        comment: "Longitude coordinate",
      },
      yCoordinate: {
        type: DataTypes.DECIMAL(11, 8),
        allowNull: false,
        comment: "Latitude coordinate",
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      ward: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      constituency: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      county: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      registeredVoters: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 0,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: "polling_stations",
      timestamps: true,
    }
  );

  return PollingStation;
};
