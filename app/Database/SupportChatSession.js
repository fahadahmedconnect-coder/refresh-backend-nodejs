const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
    const SupportChatSession = sequelize.define(
        "SupportChatSession",
        {
            id: {
                type: DataTypes.BIGINT.UNSIGNED,
                autoIncrement: true,
                primaryKey: true,
            },
            user_id: {
                type: DataTypes.INTEGER.UNSIGNED,
                allowNull: false,
            },
            title: {
                type: DataTypes.STRING(255),
                allowNull: true,
                comment: 'Auto-generated from first message'
            },
            status: {
                type: DataTypes.ENUM('active', 'resolved', 'escalated'),
                defaultValue: 'active',
            },
            unresolved_count: {
                type: DataTypes.INTEGER,
                defaultValue: 0,
                comment: 'Number of "No, Still Open" clicks'
            },
            escalated_at: {
                type: DataTypes.DATE,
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
        },
        {
            tableName: "support_chat_sessions",
            timestamps: true,
            createdAt: "created_at",
            updatedAt: "updated_at",
        }
    );

    return SupportChatSession;
};
