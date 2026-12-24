module.exports = (sequelize, Sequelize) => {

    const Referral = sequelize.define("referrals", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        first_name: {
            type: Sequelize.STRING(100),
            allowNull: false
        },
        last_name: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        dob: {
            type: Sequelize.DATE,
            allowNull: true
        },
        phone: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        email: {
            type: Sequelize.STRING(200),
            allowNull: true
        },
        location: {
            type: Sequelize.STRING(255),
            allowNull: true
        },
        referral_code: {
            type: Sequelize.STRING(100),
            allowNull: false
        },
        referral_user_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'users',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: true
        },
        location_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'locations',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: true
        },
        points_rewarded: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            allowNull: false
        },
        lead_id: {
            type: Sequelize.STRING(200),
            allowNull: true
        },
        status: {
            type: Sequelize.INTEGER,
            allowNull: false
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

    return Referral;
};
  