module.exports = (sequelize, Sequelize) => {
    const WorkflowStep = sequelize.define("workflow_steps", {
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
        step_order: {
            type: Sequelize.INTEGER,
            allowNull: false,
            comment: 'Position in workflow: 1, 2, 3...'
        },
        step_type: {
            type: Sequelize.ENUM(
                'trigger',
                'action',
                'delay'
            ),
            allowNull: false,
        },
        config: {
            type: Sequelize.JSON,
            allowNull: false,
            comment: 'Step configuration based on type'
        },
        next_step_order: {
            type: Sequelize.INTEGER,
            allowNull: true,
            comment: 'Next step to execute, null means end of flow'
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

    return WorkflowStep;
};
