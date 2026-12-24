const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
    const QuickReply = sequelize.define(
        "QuickReply",
        {
            id: {
                type: DataTypes.BIGINT.UNSIGNED,
                autoIncrement: true,
                primaryKey: true,
            },
            title: {
                type: DataTypes.STRING(100),
                allowNull: false,
                comment: 'Button text shown to user'
            },
            message: {
                type: DataTypes.TEXT,
                allowNull: false,
                comment: 'Message sent when button is clicked'
            },
            category: {
                type: DataTypes.STRING(50),
                allowNull: true,
                comment: 'Group quick replies by category'
            },
            icon: {
                type: DataTypes.STRING(50),
                allowNull: true,
                comment: 'Icon name for the button'
            },
            sort_order: {
                type: DataTypes.INTEGER,
                defaultValue: 0,
            },
            is_active: {
                type: DataTypes.BOOLEAN,
                defaultValue: true,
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
            tableName: "quick_replies",
            timestamps: true,
            createdAt: "created_at",
            updatedAt: "updated_at",
        }
    );

    return QuickReply;
};
