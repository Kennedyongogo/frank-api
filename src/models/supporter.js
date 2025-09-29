const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Supporter = sequelize.define(
    "Supporter",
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
      phone: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      supporterType: {
        type: DataTypes.ENUM("volunteer", "donor", "advocate", "organizer"),
        allowNull: false,
        defaultValue: "volunteer",
      },
      pollingStationId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: "polling_stations",
          key: "id",
        },
      },
    },
    {
      tableName: "supporters",
      timestamps: true,
    }
  );

  return Supporter;
};
