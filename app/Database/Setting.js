module.exports = (sequelize, Sequelize) => {
    const Setting = sequelize.define("settings", {
        id: {
            type: Sequelize.INTEGER,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
        },
        title: {
            type: Sequelize.STRING(200),
            allowNull: false,
        },
        phone: {
            type: Sequelize.STRING(100),
            allowNull: false,
        },
        email: {
            type: Sequelize.STRING(100),
            allowNull: false,
        },
        gst: {
            type: Sequelize.FLOAT(20, 2),
            allowNull: false,
        },
        platform_fee: {
            type: Sequelize.FLOAT(20, 2),
            allowNull: false,
            defaultValue: 0.00,
        },
        conversion_rate: {
            type: Sequelize.FLOAT(20, 2),
            allowNull: false,
            defaultValue: 0.00,
        },
        referral_points: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        scan_points: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        scan_qr_value: {
            type: Sequelize.STRING(200),
            allowNull: false
        },
        app_store_url: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        play_store_url: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        referral_link: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        booking_url: {
            type: Sequelize.TEXT,
            allowNull: true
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
        timestamps: true, // Automatically adds `createdAt` and `updatedAt` fields
        paranoid: true, // Enables `deletedAt` for soft deletes
    });

    return Setting;
};
