module.exports = (sequelize, Sequelize) => {

    const Blog = sequelize.define("blogs", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        title: {
            type: Sequelize.STRING(200),
            allowNull: false
        },
        description: {
            type: Sequelize.TEXT,
            allowNull: false
        },
        image_url: {
            type: Sequelize.STRING(255),
            allowNull: false
        },
        cta_link: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        status: {
            type: Sequelize.INTEGER,
            defaultValue: 1,
            allowNull: false
        },
        createdAt: {
            type: Sequelize.DATE,
            defaultValue: Sequelize.NOW,
            allowNull: false
        },
        updatedAt: {
            type: Sequelize.DATE,
            defaultValue: Sequelize.NOW,
            allowNull: false
        },
        deletedAt: {
            type: Sequelize.DATE,
            allowNull: true
        }
    }, {
        timestamps: true,
        paranoid: true,
    });

    return Blog;
};
  