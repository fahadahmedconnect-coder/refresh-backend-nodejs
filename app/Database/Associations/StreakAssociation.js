module.exports = (db) => {
    // Streak belongs to Badge (awarded on completion)
    db.streaks.belongsTo(db.badges, {
        foreignKey: 'badge_id',
        as: 'badge'
    });

    // Badge has many Streaks
    db.badges.hasMany(db.streaks, {
        foreignKey: 'badge_id',
        as: 'streaks'
    });

    // UserStreak belongs to User
    db.user_streaks.belongsTo(db.users, {
        foreignKey: 'user_id',
        as: 'user'
    });

    // UserStreak belongs to Streak
    db.user_streaks.belongsTo(db.streaks, {
        foreignKey: 'streak_id',
        as: 'streak'
    });

    // User has many UserStreaks
    db.users.hasMany(db.user_streaks, {
        foreignKey: 'user_id',
        as: 'user_streaks'
    });

    // Streak has many UserStreaks
    db.streaks.hasMany(db.user_streaks, {
        foreignKey: 'streak_id',
        as: 'user_streaks'
    });

    // UserBadge belongs to User
    db.user_badges.belongsTo(db.users, {
        foreignKey: 'user_id',
        as: 'user'
    });

    // UserBadge belongs to Badge
    db.user_badges.belongsTo(db.badges, {
        foreignKey: 'badge_id',
        as: 'badge'
    });

    // User has many UserBadges
    db.users.hasMany(db.user_badges, {
        foreignKey: 'user_id',
        as: 'user_badges'
    });

    // Badge has many UserBadges
    db.badges.hasMany(db.user_badges, {
        foreignKey: 'badge_id',
        as: 'user_badges'
    });
};
