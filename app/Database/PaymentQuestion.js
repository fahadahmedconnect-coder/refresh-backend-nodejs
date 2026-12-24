module.exports = (sequelize, Sequelize) => {

    const PaymentQuestion = sequelize.define("payment_questions", {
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
            type: Sequelize.TEXT,
            allowNull: true,
            get() {
                return this.getDataValue('options') ? JSON.parse(this.getDataValue('options')) : [];
            },
            set(value) {
                this.setDataValue('options', JSON.stringify(value));
            }
        },
        allow_multiple: {
            type: Sequelize.TINYINT(1),
            allowNull: false
        },
        has_text_input: {
            type: Sequelize.TINYINT(1),
            allowNull: false
        },
        is_text_area: {
            type: Sequelize.TINYINT(1),
            allowNull: false
        },
        max_length: {
            type: Sequelize.INTEGER,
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

    return PaymentQuestion;
};
  