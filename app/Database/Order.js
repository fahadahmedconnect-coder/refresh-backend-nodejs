module.exports = (sequelize, Sequelize) => {

    const Order = sequelize.define("orders", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        patient_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'users',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: false
        },
        provider_id: {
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
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: false
        },
        order_number: {
            type: Sequelize.STRING(100),
            unique: true,
            allowNull: false
        },
        total_amount: {
            type: Sequelize.FLOAT(20, 2),
            defaultValue: 0.00,
            allowNull: false
        },
        payment_status: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        paid_at: {
            type: Sequelize.DATE,
            allowNull: true
        },
        approved_at: {
            type: Sequelize.DATE,
            allowNull: true
        },
        due_date: {
            type: Sequelize.DATEONLY,
            allowNull: false
        },
        status: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        parent_order_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'orders',
                key: 'id'
            },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE',
            allowNull: true
        },
        total_refills: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            allowNull: false
        },
        remaining_refills: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            allowNull: false
        },
        refill_number: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            allowNull: false
        },
        refill_interval: {
            type: Sequelize.STRING(20),
            allowNull: true,
            comment: "Refill interval: 2_WEEKS, 4_WEEKS, 6_WEEKS, 8_WEEKS, 10_WEEKS, 12_WEEKS"
        },
        next_refill_date: {
            type: Sequelize.DATEONLY,
            allowNull: true
        },
        // Pharmetika Order Fields
        pharmetika_order_identifier: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        medication_order_group_identifier: {
            type: Sequelize.STRING(100),
            allowNull: true,
            comment: 'UUIDv7 generated when submitting order'
        },
        external_order_id: {
            type: Sequelize.STRING(100),
            allowNull: true,
            comment: 'e.g., MY-REFRESH-123456'
        },
        pharmetika_workflow_status: {
            type: Sequelize.STRING(50),
            allowNull: true
        },
        // Shipping Method
        shipping_method_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'shipping_methods',
                key: 'id'
            },
            allowNull: true
        },
        // Delivery Options
        delivery_type: {
            type: Sequelize.ENUM('patient', 'clinic'),
            defaultValue: 'patient'
        },
        delivery_location_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'locations',
                key: 'id'
            },
            allowNull: true,
            comment: 'Clinic ID if delivery_type is clinic'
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

    return Order;
};
