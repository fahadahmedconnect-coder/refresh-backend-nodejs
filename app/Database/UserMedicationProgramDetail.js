module.exports = (sequelize, Sequelize) => {

    const UserMedicationProgramDetail = sequelize.define("user_medication_program_details", {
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
        questionnaire: {
            type: Sequelize.TEXT('long'),
            allowNull: false,
            get() {
                return this.getDataValue('questionnaire') ? JSON.parse(this.getDataValue('questionnaire')) : [];
            },
            set(value) {
                this.setDataValue('questionnaire', JSON.stringify(value));
            }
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

    return UserMedicationProgramDetail;
};
  