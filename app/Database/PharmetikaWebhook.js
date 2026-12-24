module.exports = (sequelize, Sequelize) => {

    const PharmetikaWebhook = sequelize.define("pharmetika_webhooks", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        event_hook_identifier: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        event_request_id: {
            type: Sequelize.BIGINT,
            allowNull: true
        },
        event_timestamp: {
            type: Sequelize.DATE,
            allowNull: true
        },
        event_type: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        order_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'orders',
                key: 'id'
            },
            allowNull: true
        },
        order_item_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'order_items',
                key: 'id'
            },
            allowNull: true
        },
        patient_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'users',
                key: 'id'
            },
            allowNull: true
        },
        workflow_status: {
            type: Sequelize.STRING(50),
            allowNull: true
        },
        status_description: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        rx_number: {
            type: Sequelize.BIGINT,
            allowNull: true
        },
        tracking_id: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        raw_payload: {
            type: Sequelize.JSON,
            allowNull: true
        },
        processed: {
            type: Sequelize.BOOLEAN,
            defaultValue: false
        },
        error_message: {
            type: Sequelize.TEXT,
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
        }
    }, {
        timestamps: true,
        paranoid: false,
    });

    return PharmetikaWebhook;
};
