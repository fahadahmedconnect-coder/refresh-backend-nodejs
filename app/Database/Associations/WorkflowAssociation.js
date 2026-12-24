module.exports = (db) => {
    // Workflow has many steps
    db.workflows.hasMany(db.workflow_steps, {
        foreignKey: 'workflow_id',
        as: 'steps'
    });
    db.workflow_steps.belongsTo(db.workflows, {
        foreignKey: 'workflow_id',
        as: 'workflow'
    });

    // Workflow has many executions
    db.workflows.hasMany(db.workflow_executions, {
        foreignKey: 'workflow_id',
        as: 'executions'
    });
    db.workflow_executions.belongsTo(db.workflows, {
        foreignKey: 'workflow_id',
        as: 'workflow'
    });

    // Workflow belongs to location (optional)
    db.workflows.belongsTo(db.locations, {
        foreignKey: 'location_id',
        as: 'location'
    });

    // Execution belongs to patient
    db.workflow_executions.belongsTo(db.users, {
        foreignKey: 'patient_id',
        as: 'patient'
    });
};
