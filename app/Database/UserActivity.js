module.exports = (sequelize, Sequelize) => {

    const UserActivity = sequelize.define("user_activities", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        user_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'users',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: false
        },
        location_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'locations',
                key: 'id'
            },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE',
            allowNull: true
        },
        activity_type: {
            type: Sequelize.STRING(50),
            allowNull: false
        },
        reference_type: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        reference_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: true
        },
        metadata: {
            type: Sequelize.JSON,
            allowNull: true
        },
        createdAt: {
            type: Sequelize.DATE,
            defaultValue: Sequelize.NOW,
            allowNull: false
        },
        updatedAt: {
            type: Sequelize.DATE,
            defaultValue: Sequelize.NOW,
            allowNull: false
        },
        deletedAt: {
            type: Sequelize.DATE,
            allowNull: true
        }
    }, {
        timestamps: true,
        paranoid: true,
    });

    return UserActivity;
};
