const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Event = sequelize.define(
    "Event",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      eventTitle: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      venue: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      eventDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      startTime: {
        type: DataTypes.TIME,
        allowNull: true,
      },
      endTime: {
        type: DataTypes.TIME,
        allowNull: true,
      },
      eventType: {
        type: DataTypes.ENUM(
          "rally",
          "meeting",
          "conference",
          "workshop",
          "sports_tournament",
          "fundraiser",
          "volunteer_training",
          "community_outreach",
          "other"
        ),
        allowNull: false,
        defaultValue: "meeting",
      },
      status: {
        type: DataTypes.ENUM(
          "planned",
          "confirmed",
          "in_progress",
          "upcoming",
          "completed",
          "cancelled"
        ),
        allowNull: false,
        defaultValue: "planned",
      },
      expectedAttendance: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      actualAttendance: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      invites: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: [],
        comment: "Array of invited supporter IDs or contact information",
      },
      isPublic: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      images: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: [],
        comment: "Array of image file paths as strings",
      },
      createdBy: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "admins",
          key: "id",
        },
        comment: "Admin who created the event",
      },
    },
    {
      tableName: "events",
      timestamps: true,
    }
  );

  return Event;
};
