module.exports = (sequelize, DataTypes) => {
    const UserStreak = sequelize.define("user_streaks", {
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        user_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        streak_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            references: {
                model: 'streaks',
                key: 'id'
            }
        },
        current_count: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            comment: 'Current progress (e.g., 5 weeks completed)'
        },
        last_activity_at: {
            type: DataTypes.DATE,
            allowNull: true,
            comment: 'Last activity date for this streak'
        },
        status: {
            type: DataTypes.ENUM('in_progress', 'completed', 'broken'),
            allowNull: false,
            defaultValue: 'in_progress'
        },
        started_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        completed_at: {
            type: DataTypes.DATE,
            allowNull: true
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

    return UserStreak;
};
