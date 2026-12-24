module.exports = (sequelize, Sequelize) => {

    const PaymentTransaction = sequelize.define("payment_transactions", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        order_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            comment: "Reference to orders table"
        },
        user_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            comment: "User who made the payment"
        },
        location_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            comment: "Location/merchant used for payment"
        },
        // Payrix Transaction Details
        payrix_txn_id: {
            type: Sequelize.STRING(100),
            allowNull: true,
            comment: "Payrix transaction ID"
        },
        payrix_merchant_id: {
            type: Sequelize.STRING(100),
            allowNull: true,
            comment: "Merchant ID used for this transaction"
        },
        // Payment Details
        amount: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: false,
            comment: "Payment amount in dollars"
        },
        currency: {
            type: Sequelize.STRING(3),
            defaultValue: "USD",
            allowNull: false
        },
        // Status tracking
        status: {
            type: Sequelize.ENUM("pending", "success", "failed", "refunded"),
            defaultValue: "pending",
            allowNull: false
        },
        // Card info (masked)
        card_last_four: {
            type: Sequelize.STRING(4),
            allowNull: true
        },
        card_brand: {
            type: Sequelize.STRING(20),
            allowNull: true,
            comment: "visa, mastercard, amex, etc."
        },
        // Response data
        payrix_response: {
            type: Sequelize.JSON,
            allowNull: true,
            comment: "Full response from Payrix API"
        },
        error_message: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        // Metadata
        ip_address: {
            type: Sequelize.STRING(45),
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
        }
    }, {
        timestamps: true,
        paranoid: false,
        indexes: [
            { fields: ['order_id'] },
            { fields: ['user_id'] },
            { fields: ['payrix_txn_id'] },
            { fields: ['status'] }
        ]
    });

    return PaymentTransaction;
};
