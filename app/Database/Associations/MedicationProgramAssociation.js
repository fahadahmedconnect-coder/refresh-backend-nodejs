module.exports = (db) => {
    db.user_medication_program_details.belongsTo(db.users, {
        foreignKey: "user_id",
        targetKey: 'id',
        as: "medication_program_user"
    });
}