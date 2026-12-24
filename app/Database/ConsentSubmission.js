module.exports = (sequelize, Sequelize) => {

    const ConsentSubmission = sequelize.define("consent_submissions", {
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
        location_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'locations',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: false
        },
        submission_date: {
            type: Sequelize.DATE,
            allowNull: false
        },
        questionnaire_details: {
            type: Sequelize.TEXT('long'),
            allowNull: false,
            get() {
                return this.getDataValue('questionnaire_details') ? JSON.parse(this.getDataValue('questionnaire_details')) : [];
            },
            set(value) {
                this.setDataValue('questionnaire_details', JSON.stringify(value));
            }
        },
        status: {
            type: Sequelize.INTEGER,
            defaultValue: 10,
            allowNull: false,
            comment: '10=PENDING, 20=APPROVED, 30=REJECTED'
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

    return ConsentSubmission;
};
  