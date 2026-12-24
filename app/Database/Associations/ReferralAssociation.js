module.exports = (db) => {
    db.referrals.hasMany(db.referral_timelines, {foreignKey: "referral_id", sourceKey: 'id', as: "referral_timelines"});
    db.referrals.belongsTo(db.users, {
        foreignKey: "referral_user_id",
        targetKey: 'id',
        as: "referral_user"
    });
    db.referrals.belongsTo(db.locations, {
        foreignKey: "location_id",
        targetKey: 'id',
        as: "referral_location"
    });
    db.transactions.belongsTo(db.referrals, {
        foreignKey: "referral_id",
        targetKey: 'id',
        as: "transaction_referral"
    });

    /* redeem requests */
    db.redeem_requests.belongsTo(db.users, {
        foreignKey: "user_id",
        targetKey: 'id',
        as: "redeem_request_user"
    });
}