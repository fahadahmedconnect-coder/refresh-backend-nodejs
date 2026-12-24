
module.exports = (sequelize, Sequelize) => {

    const OrderItem = sequelize.define("order_items", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        order_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'orders',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: false
        },
        medication_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'medications',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: false
        },
        rx_number: {
            type: Sequelize.STRING(200),
            allowNull: true
        },
        lot_number: {
            type: Sequelize.STRING(200),
            allowNull: true
        },
        sig: {
            type: Sequelize.STRING(200),
            allowNull: true
        },
        price: {
            type: Sequelize.FLOAT(20, 2),
            allowNull: false
        },
        quantity: {
            type: Sequelize.INTEGER,
            defaultValue: 1,
            allowNull: false
        },
        date_prescribed: {
            type: Sequelize.DATE,
            allowNull: true
        },
        // Pharmetika Fields
        medication_order_entry_identifier: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        prescription_entry_identifier: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        pharmetika_transaction_id: {
            type: Sequelize.BIGINT,
            allowNull: true
        },
        tracking_id: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        pharmetika_workflow_status: {
            type: Sequelize.STRING(50),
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

    return OrderItem;
};
