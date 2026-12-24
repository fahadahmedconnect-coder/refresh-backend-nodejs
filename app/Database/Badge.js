module.exports = (sequelize, DataTypes) => {
    const Badge = sequelize.define("badges", {
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
            comment: 'e.g., Skin Maintenance, Referral Bestie'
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
        background_color: {
            type: DataTypes.STRING(20),
            allowNull: true,
            defaultValue: '#FFD700',
            comment: 'Hex color code e.g., #FFD700, #4CAF50'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        badge_type: {
            type: DataTypes.ENUM('streak', 'referral', 'milestone', 'special'),
            allowNull: false,
            defaultValue: 'streak'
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

    return Badge;
};
