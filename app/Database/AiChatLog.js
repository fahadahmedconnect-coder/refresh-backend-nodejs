module.exports = (sequelize, DataTypes) => {
    const AiChatLog = sequelize.define("ai_chat_logs", {
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        user_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        question: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        answer: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        sources: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Document IDs and chunk IDs used'
        },
        tokens_used: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
            comment: 'Total tokens (prompt + completion)'
        },
        response_time_ms: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true
        },
        status: {
            type: DataTypes.ENUM('success', 'no_results', 'error'),
            defaultValue: 'success'
        },
        error_message: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        ip_address: {
            type: DataTypes.STRING(45),
            allowNull: true
        },
        createdAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
            allowNull: false
        },
        updatedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
            allowNull: false
        }
    }, {
        timestamps: true,
        indexes: [
            {
                fields: ['user_id']
            },
            {
                fields: ['createdAt']
            }
        ]
    });

    return AiChatLog;
};
