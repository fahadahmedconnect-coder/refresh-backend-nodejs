module.exports = (db) => {
    // Category has many treatments
    db.gallery_categories.hasMany(db.gallery_treatments, {
        foreignKey: 'category_id',
        as: 'treatments'
    });
    db.gallery_treatments.belongsTo(db.gallery_categories, {
        foreignKey: 'category_id',
        as: 'category'
    });

    // Treatment has many results
    db.gallery_treatments.hasMany(db.gallery_results, {
        foreignKey: 'treatment_id',
        as: 'results'
    });
    db.gallery_results.belongsTo(db.gallery_treatments, {
        foreignKey: 'treatment_id',
        as: 'treatment'
    });
};
