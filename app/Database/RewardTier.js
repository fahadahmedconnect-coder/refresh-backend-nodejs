module.exports = (sequelize, Sequelize) => {

    const RewardTier = sequelize.define("reward_tiers", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        title: {
            type: Sequelize.STRING(200),
            allowNull: false
        },
        description: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        referral_count: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        reward_points: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        icon_url: {
            type: Sequelize.STRING(255),
            allowNull: true
        },
        createdAt: {
            type: Sequelize.DATE,
            defaultValue: Sequelize.NOW,
            allowNull: false
        },
        updatedAt: {
            type: Sequelize.DATE,
            defaultValue: Sequelize.NOW,
            allowNull: false
        },
        deletedAt: {
            type: Sequelize.DATE,
            allowNull: true
        }
    }, {
        timestamps: true,
        paranoid: true,
    });

    return RewardTier;
};
