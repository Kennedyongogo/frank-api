const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Voter = sequelize.define(
    "Voter",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      voterNumber: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        comment: "Official voter registration number",
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      idNumber: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
      },
      pollingStationId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: "polling_stations",
          key: "id",
        },
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: "voters",
      timestamps: true,
    }
  );

  return Voter;
};
