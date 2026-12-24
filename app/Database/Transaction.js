module.exports = (sequelize, Sequelize) => {

    const Transaction = sequelize.define("transactions", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        user_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'users',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: false
        },
        referral_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'referrals',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: true
        },
        reference_type: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        reference_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: true
        },
        transaction_type: {
            type: Sequelize.STRING(100),
            allowNull: false
        },
        previous_points: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            allowNull: false
        },
        new_points: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            allowNull: false
        },
        transaction_points: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            allowNull: false
        },
        status: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        description: {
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

    return Transaction;
};
  