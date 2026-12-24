module.exports = (sequelize, Sequelize) => {
    const GalleryTreatment = sequelize.define("gallery_treatments", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
        },
        category_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
        },
        name: {
            type: Sequelize.STRING(150),
            allowNull: false,
            comment: 'Treatment name (e.g., Botox / Daxxify)'
        },
        slug: {
            type: Sequelize.STRING(150),
            allowNull: false,
            unique: true,
        },
        description: {
            type: Sequelize.TEXT,
            allowNull: true,
            comment: 'About this treatment'
        },
        cover_image: {
            type: Sequelize.STRING(500),
            allowNull: true,
            comment: 'Main display image'
        },
        treatment_time: {
            type: Sequelize.STRING(50),
            allowNull: true,
            comment: 'e.g., 15-30 min'
        },
        downtime: {
            type: Sequelize.STRING(50),
            allowNull: true,
            comment: 'e.g., None, 1-2 days'
        },
        results_last: {
            type: Sequelize.STRING(50),
            allowNull: true,
            comment: 'e.g., 3-6 months'
        },
        tag: {
            type: Sequelize.ENUM('popular', 'trending', 'premium', 'permanent', 'new'),
            allowNull: true,
            comment: 'Display tag/badge'
        },
        treatment_url: {
            type: Sequelize.STRING(500),
            allowNull: true,
            comment: 'External URL for treatment details/booking'
        },
        sort_order: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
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

    return GalleryTreatment;
};
