const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
    const SupportTicket = sequelize.define(
        "SupportTicket",
        {
            id: {
                type: DataTypes.BIGINT.UNSIGNED,
                autoIncrement: true,
                primaryKey: true,
            },
            session_id: {
                type: DataTypes.BIGINT.UNSIGNED,
                allowNull: false,
            },
            user_id: {
                type: DataTypes.INTEGER.UNSIGNED,
                allowNull: false,
            },
            status: {
                type: DataTypes.ENUM('pending', 'in_progress', 'resolved'),
                defaultValue: 'pending',
            },
            failed_messages: {
                type: DataTypes.JSON,
                allowNull: true,
                comment: 'Array of messages that got "No, Still Open" feedback'
            },
            admin_notes: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            resolved_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },
            created_at: {
                type: DataTypes.DATE,
                defaultValue: DataTypes.NOW,
            },
            updated_at: {
                type: DataTypes.DATE,
                defaultValue: DataTypes.NOW,
            },
            deletedAt: {
                type: DataTypes.DATE,
                allowNull: true,
            },
        },
        {
            tableName: "support_tickets",
            timestamps: true,
            createdAt: "created_at",
            updatedAt: "updated_at",
            paranoid: true,
        }
    );

    return SupportTicket;
};
