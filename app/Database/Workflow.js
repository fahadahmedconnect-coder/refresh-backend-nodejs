module.exports = (sequelize, Sequelize) => {
    const Workflow = sequelize.define("workflows", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: Sequelize.STRING(255),
            allowNull: false,
        },
        description: {
            type: Sequelize.TEXT,
            allowNull: true,
        },
        location_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: true,
            comment: 'Optional: limit workflow to specific location'
        },
        is_active: {
            type: Sequelize.BOOLEAN,
            defaultValue: true,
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
        deletedAt: {
            type: Sequelize.DATE,
            allowNull: true,
        },
    }, {
        timestamps: true,
        paranoid: true,
    });

    return Workflow;
};
