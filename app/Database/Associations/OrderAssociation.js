module.exports = (db) => {
    db.orders.hasMany(db.order_items, { foreignKey: "order_id", sourceKey: 'id', as: "order_items" });

    db.orders.belongsTo(db.users, {
        foreignKey: "patient_id",
        targetKey: 'id',
        as: "order_patient"
    });

    db.orders.belongsTo(db.users, {
        foreignKey: "provider_id",
        targetKey: 'id',
        as: "order_provider"
    });

    db.orders.belongsTo(db.locations, {
        foreignKey: "location_id",
        targetKey: 'id',
        as: "order_location"
    });

    db.order_items.belongsTo(db.medications, {
        foreignKey: "medication_id",
        targetKey: 'id',
        as: "item_medication"
    });

    // Self-referencing associations for refills
    db.orders.hasMany(db.orders, {
        foreignKey: "parent_order_id",
        sourceKey: 'id',
        as: "refills"
    });

    db.orders.belongsTo(db.orders, {
        foreignKey: "parent_order_id",
        targetKey: 'id',
        as: "parent_order"
    });

    // Shipping method association
    db.orders.belongsTo(db.shipping_methods, {
        foreignKey: "shipping_method_id",
        targetKey: 'id',
        as: "order_shipping_method"
    });

    // Delivery location (for clinic delivery)
    db.orders.belongsTo(db.locations, {
        foreignKey: "delivery_location_id",
        targetKey: 'id',
        as: "delivery_location"
    });

    // Order items to order
    db.order_items.belongsTo(db.orders, {
        foreignKey: "order_id",
        targetKey: 'id',
        as: "order"
    });
}