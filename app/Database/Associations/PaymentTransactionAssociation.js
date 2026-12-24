module.exports = (db) => {
    // PaymentTransaction belongs to User
    db.payment_transactions.belongsTo(db.users, {
        foreignKey: "user_id",
        as: "payment_user"
    });

    // PaymentTransaction belongs to Order
    db.payment_transactions.belongsTo(db.orders, {
        foreignKey: "order_id",
        as: "payment_order"
    });

    // PaymentTransaction belongs to Location
    db.payment_transactions.belongsTo(db.locations, {
        foreignKey: "location_id",
        as: "payment_location"
    });

    // Order has many PaymentTransactions
    db.orders.hasMany(db.payment_transactions, {
        foreignKey: "order_id",
        as: "payment_transactions"
    });

    // User has many PaymentTransactions
    db.users.hasMany(db.payment_transactions, {
        foreignKey: "user_id",
        as: "user_payment_transactions"
    });
};
