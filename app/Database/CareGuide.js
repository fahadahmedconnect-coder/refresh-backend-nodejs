module.exports = (sequelize, DataTypes) => {
    const CareGuide = sequelize.define("care_guides", {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        category_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'care_categories',
                key: 'id'
            }
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        slug: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        type: {
            type: DataTypes.ENUM('preparation', 'aftercare', 'what_to_avoid'),
            allowNull: false,
            defaultValue: 'preparation'
        },
        read_time: {
            type: DataTypes.INTEGER,
            allowNull: true,
            comment: 'Read time in minutes'
        },
        cover_image: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        summary: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Short summary for listing'
        },
        content: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'JSON content with sections'
        },
        images: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Array of image URLs for the guide'
        },
        sort_order: {
            type: DataTypes.INTEGER,
            defaultValue: 0
        },
        is_featured: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
    }, {
        timestamps: true,
        paranoid: true,
        createdAt: 'createdAt',
        updatedAt: 'updatedAt',
        deletedAt: 'deletedAt'
    });

    return CareGuide;
};
