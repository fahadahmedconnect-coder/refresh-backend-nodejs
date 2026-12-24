const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
    const SupportChatMessage = sequelize.define(
        "SupportChatMessage",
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
            sender_type: {
                type: DataTypes.ENUM('user', 'bot', 'admin'),
                allowNull: false,
            },
            message: {
                type: DataTypes.TEXT,
                allowNull: false,
            },
            message_type: {
                type: DataTypes.ENUM('text', 'quick_reply', 'welcome', 'admin_response'),
                defaultValue: 'text',
            },
            quick_reply_id: {
                type: DataTypes.BIGINT.UNSIGNED,
                allowNull: true,
                comment: 'If message was from a quick reply button'
            },
            feedback: {
                type: DataTypes.ENUM('resolved', 'unresolved'),
                allowNull: true,
                comment: 'User feedback on bot response'
            },
            tokens_used: {
                type: DataTypes.INTEGER,
                allowNull: true,
            },
            response_time_ms: {
                type: DataTypes.INTEGER,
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
            tableName: "support_chat_messages",
            timestamps: true,
            createdAt: "created_at",
            updatedAt: "updated_at",
        }
    );

    return SupportChatMessage;
};
