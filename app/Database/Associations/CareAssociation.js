module.exports = (db) => {
    // Category has many guides
    db.care_categories.hasMany(db.care_guides, {
        foreignKey: 'category_id',
        as: 'guides'
    });
    db.care_guides.belongsTo(db.care_categories, {
        foreignKey: 'category_id',
        as: 'category'
    });
};
