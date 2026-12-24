module.exports = (sequelize, DataTypes) => {
    const CareCategory = sequelize.define("care_categories", {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        slug: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true
        },
        icon: {
            type: DataTypes.STRING(255),
            allowNull: true,
            comment: 'Icon name (e.g., syringe, star, laser)'
        },
        image: {
            type: DataTypes.STRING(255),
            allowNull: true,
            comment: 'Category image URL'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        sort_order: {
            type: DataTypes.INTEGER,
            defaultValue: 0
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

    return CareCategory;
};
