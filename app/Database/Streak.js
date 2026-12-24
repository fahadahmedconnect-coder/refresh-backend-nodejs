module.exports = (sequelize, DataTypes) => {
    const Streak = sequelize.define("streaks", {
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
            comment: 'e.g., Visit Streak, Laser Consistency'
        },
        slug: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true
        },
        icon: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        streak_type: {
            type: DataTypes.ENUM('visit', 'service', 'referral', 'membership', 'custom'),
            allowNull: false,
            defaultValue: 'visit'
        },
        service_type: {
            type: DataTypes.STRING(100),
            allowNull: true,
            comment: 'For service streaks: laser, hydrafacial, skin, etc.'
        },
        target_count: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 7,
            comment: 'Number of weeks/sessions/months to complete'
        },
        target_unit: {
            type: DataTypes.ENUM('days', 'weeks', 'months', 'sessions', 'referrals'),
            allowNull: false,
            defaultValue: 'weeks'
        },
        reward_points: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        badge_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
            comment: 'Badge awarded on completion'
        },
        sort_order: {
            type: DataTypes.INTEGER,
            defaultValue: 0
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        },
        createdAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
            allowNull: false
        },
        updatedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
            allowNull: false
        },
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        timestamps: true,
        paranoid: true
    });

    return Streak;
};
