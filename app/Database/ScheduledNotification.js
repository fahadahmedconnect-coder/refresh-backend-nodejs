module.exports = (sequelize, Sequelize) => {
    const ScheduledNotification = sequelize.define("scheduled_notifications", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
        },
        title: {
            type: Sequelize.STRING(100),
            allowNull: false,
        },
        message: {
            type: Sequelize.STRING(300),
            allowNull: false,
        },
        image_url: {
            type: Sequelize.TEXT,
            allowNull: true,
        },
        user_type: {
            type: Sequelize.JSON,
            allowNull: false,
            defaultValue: ["user"],
        },
        target_type: {
            type: Sequelize.ENUM('all', 'users', 'locations'),
            allowNull: false,
            defaultValue: 'all',
        },
        target_users: {
            type: Sequelize.JSON,
            allowNull: true,
            defaultValue: null,
        },
        target_locations: {
            type: Sequelize.JSON,
            allowNull: true,
            defaultValue: null,
        },
        cron_expression: {
            type: Sequelize.STRING(100),
            allowNull: true,
        },
        is_recurring: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        scheduled_at: {
            type: Sequelize.DATE,
            allowNull: true,
        },
        last_run_at: {
            type: Sequelize.DATE,
            allowNull: true,
        },
        next_run_at: {
            type: Sequelize.DATE,
            allowNull: true,
        },
        is_active: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        created_by: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: true,
            references: {
                model: require("./User.js")(sequelize, Sequelize),
                key: 'id'
            },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE',
        },
        deletedAt: {
            type: Sequelize.DATE,
            allowNull: true,
        },
        createdAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.NOW,
        },
        updatedAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.NOW,
        },
    }, {
        timestamps: true,
        paranoid: true,
    });

    return ScheduledNotification;
};
