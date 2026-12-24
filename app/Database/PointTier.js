
module.exports = (sequelize, Sequelize) => {

    const PointTier = sequelize.define("point_tiers", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        title: {
            type: Sequelize.STRING(200),
            allowNull: false
        },
        description: {
            type: Sequelize.TEXT,
            allowNull: false
        },
        icon_url: {
            type: Sequelize.STRING(255),
            allowNull: false
        },
        minimum_points: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            allowNull: false
        },
        maximum_points: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            allowNull: false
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

    return PointTier;
};
