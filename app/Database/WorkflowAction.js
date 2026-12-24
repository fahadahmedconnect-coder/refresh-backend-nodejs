module.exports = (sequelize, Sequelize) => {
    const WorkflowAction = sequelize.define("workflow_actions", {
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
        action_order: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 1,
            comment: 'Execution order: 1, 2, 3...'
        },
        action_type: {
            type: Sequelize.ENUM(
                'send_push',
                'send_sms',
                'send_email',
                'wait'
            ),
            allowNull: false,
        },
        config: {
            type: Sequelize.JSON,
            allowNull: false,
            comment: 'Action configuration: {"title": "...", "message": "...", "delay_minutes": 60}'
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

    return WorkflowAction;
};
