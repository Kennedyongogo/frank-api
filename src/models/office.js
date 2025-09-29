const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Office = sequelize.define(
    "Office",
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
      officeType: {
        type: DataTypes.ENUM(
          "headquarters",
          "branch",
          "field_office",
          "coordination_center"
        ),
        allowNull: false,
        defaultValue: "field_office",
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      phone: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
          isEmail: true,
        },
      },
      capacity: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: "Maximum number of people the office can accommodate",
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: "offices",
      timestamps: true,
    }
  );

  return Office;
};
