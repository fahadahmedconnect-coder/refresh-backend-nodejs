module.exports = (sequelize, Sequelize) => {

    const MedicationQuestion = sequelize.define("medication_questions", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        question: {
            type: Sequelize.STRING(255),
            allowNull: false
        },
        options: {
            type: Sequelize.TEXT('long'),
            allowNull: true,
            get() {
                return this.getDataValue('options') ? JSON.parse(this.getDataValue('options')) : [];
            },
            set(value) {
                this.setDataValue('options', JSON.stringify(value));
            }
        },
        input_type: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        is_required: {
            type: Sequelize.INTEGER,
            defaultValue: 1,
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

    return MedicationQuestion;
};
  