module.exports = (sequelize, Sequelize) => {

    const Location = sequelize.define("locations", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        name: {
            type: Sequelize.STRING(200),
            allowNull: false
        },
        address: {
            type: Sequelize.STRING(255),
            allowNull: true
        },
        city: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        state: {
            type: Sequelize.STRING(10),
            allowNull: true,
            comment: '2-letter state code (e.g., FL, CA)'
        },
        postal_code: {
            type: Sequelize.STRING(20),
            allowNull: true
        },
        scan_qr_value: {
            type: Sequelize.STRING(200),
            allowNull: false
        },
        scan_points: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
            allowNull: false
        },
        // Payrix Payment Gateway Fields
        payrix_merchant_id: {
            type: Sequelize.STRING(100),
            allowNull: true,
            comment: "Payrix merchant ID for this location"
        },
        payrix_api_key: {
            type: Sequelize.STRING(255),
            allowNull: true,
            comment: "Payrix API key for this location"
        },
        payrix_enabled: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
            allowNull: false
        },
        // Pharmetika Pharmacy Fields
        pharmetika_pharmacy_id: {
            type: Sequelize.INTEGER,
            allowNull: true
        },
        ncpdp_id: {
            type: Sequelize.STRING(20),
            allowNull: true
        },
        brand_identifier: {
            type: Sequelize.STRING(100),
            allowNull: true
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

    return Location;
};
  