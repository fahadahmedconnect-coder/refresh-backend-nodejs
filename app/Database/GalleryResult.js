module.exports = (sequelize, Sequelize) => {
    const GalleryResult = sequelize.define("gallery_results", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
        },
        treatment_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
        },
        before_image: {
            type: Sequelize.STRING(500),
            allowNull: false,
            comment: 'Before image URL'
        },
        after_image: {
            type: Sequelize.STRING(500),
            allowNull: false,
            comment: 'After image URL'
        },
        patient_name: {
            type: Sequelize.STRING(100),
            allowNull: true,
            comment: 'Optional patient name for testimonial'
        },
        patient_age: {
            type: Sequelize.INTEGER,
            allowNull: true,
        },
        patient_gender: {
            type: Sequelize.ENUM('male', 'female', 'other'),
            allowNull: true,
        },
        description: {
            type: Sequelize.TEXT,
            allowNull: true,
            comment: 'Result description or testimonial'
        },
        is_verified: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
            comment: 'Verified result badge'
        },
        is_featured: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
            comment: 'Show as featured/cover result'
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

    return GalleryResult;
};
