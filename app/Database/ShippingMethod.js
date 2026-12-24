module.exports = (sequelize, Sequelize) => {

    const ShippingMethod = sequelize.define("shipping_methods", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        location_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'locations',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: true,
            comment: 'NULL means available for all locations'
        },
        identifier: {
            type: Sequelize.STRING(100),
            allowNull: false,
            comment: 'Pharmetika shipping method identifier'
        },
        customer_description: {
            type: Sequelize.STRING(255),
            allowNull: true
        },
        allow_cold_pack_items: {
            type: Sequelize.BOOLEAN,
            defaultValue: false
        },
        price: {
            type: Sequelize.DECIMAL(10, 2),
            defaultValue: 0.00,
            allowNull: true
        },
        is_active: {
            type: Sequelize.BOOLEAN,
            defaultValue: true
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

    return ShippingMethod;
};
