module.exports = (sequelize, Sequelize) => {
    const GalleryCategory = sequelize.define("gallery_categories", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: Sequelize.STRING(100),
            allowNull: false,
            comment: 'Category name (e.g., Injectables, Skin, Laser, Body)'
        },
        slug: {
            type: Sequelize.STRING(100),
            allowNull: false,
            unique: true,
            comment: 'URL-friendly slug'
        },
        icon: {
            type: Sequelize.STRING(255),
            allowNull: true,
            comment: 'Icon URL or icon name'
        },
        sort_order: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            comment: 'Display order'
        },
        is_active: {
            type: Sequelize.BOOLEAN,
            defaultValue: true,
        },
        createdAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.NOW,
        },
        updatedAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.NOW,
        },
        deletedAt: {
            type: Sequelize.DATE,
            allowNull: true,
        },
    }, {
        timestamps: true,
        paranoid: true,
    });

    return GalleryCategory;
};
