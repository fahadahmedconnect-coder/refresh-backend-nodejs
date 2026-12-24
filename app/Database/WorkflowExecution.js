module.exports = (sequelize, Sequelize) => {
    const WorkflowExecution = sequelize.define("workflow_executions", {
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
            type: Sequelize.STRING(50),
            allowNull: false,
        },
        reference_type: {
            type: Sequelize.STRING(50),
            allowNull: true,
            comment: 'orders, users, etc.'
        },
        reference_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: true,
            comment: 'order_id, patient_id, etc.'
        },
        patient_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: true,
        },
        status: {
            type: Sequelize.ENUM('pending', 'running', 'completed', 'failed', 'cancelled'),
            defaultValue: 'pending',
        },
        current_step_order: {
            type: Sequelize.INTEGER,
            defaultValue: 1,
            comment: 'Current step order being executed'
        },
        next_step_at: {
            type: Sequelize.DATE,
            allowNull: true,
            comment: 'When to execute next step (for delayed steps)'
        },
        context: {
            type: Sequelize.JSON,
            allowNull: true,
            comment: 'Execution context data (order details, patient info, etc.)'
        },
        started_at: {
            type: Sequelize.DATE,
            allowNull: true,
        },
        completed_at: {
            type: Sequelize.DATE,
            allowNull: true,
        },
        error_message: {
            type: Sequelize.TEXT,
            allowNull: true,
        },
        execution_log: {
            type: Sequelize.JSON,
            allowNull: true,
            comment: 'Log of each step execution'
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

    return WorkflowExecution;
};
