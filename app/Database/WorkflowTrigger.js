module.exports = (sequelize, Sequelize) => {
    const WorkflowTrigger = sequelize.define("workflow_triggers", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
        },
        workflow_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
        },
        trigger_type: {
            type: Sequelize.ENUM(
                'order_created',
                'order_paid',
                'order_approved',
                'order_cancelled',
                'order_shipped',
                'order_delivered',
                'refill_due',
                'patient_created',
                'payment_failed'
            ),
            allowNull: false,
        },
        conditions: {
            type: Sequelize.JSON,
            allowNull: true,
            comment: 'Filter conditions: {"days_before": 3, "location_id": 1, "medication_id": 5}'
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
    });

    return WorkflowTrigger;
};
