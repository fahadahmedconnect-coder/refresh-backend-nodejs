module.exports = (db) => {
    db.user_tiers.belongsTo(db.reward_tiers, {
        foreignKey: "reward_tier_id",
        targetKey: 'id',
        as: "user_reward_tier"
    });
}