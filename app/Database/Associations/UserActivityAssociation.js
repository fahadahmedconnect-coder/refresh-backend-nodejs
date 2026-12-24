module.exports = (db) => {
    /* User Activity belongs to User */
    db.user_activities.belongsTo(db.users, {
        foreignKey: "user_id",
        targetKey: 'id',
        as: "activity_user"
    });

    /* User Activity belongs to Location */
    db.user_activities.belongsTo(db.locations, {
        foreignKey: "location_id",
        targetKey: 'id',
        as: "activity_location"
    });

    /* User has many activities */
    db.users.hasMany(db.user_activities, {
        foreignKey: "user_id",
        sourceKey: 'id',
        as: "user_activities"
    });

    /* Location has many activities */
    db.locations.hasMany(db.user_activities, {
        foreignKey: "location_id",
        sourceKey: 'id',
        as: "location_activities"
    });
}
