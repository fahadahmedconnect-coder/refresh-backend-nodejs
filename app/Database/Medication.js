module.exports = (sequelize, Sequelize) => {

    const Medication = sequelize.define("medications", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        location_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'locations',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: true,
            defaultValue: null,
            comment: 'NULL means visible in all locations'
        },
        name: {
            type: Sequelize.STRING(200),
            allowNull: false
        },
        price: {
            type: Sequelize.FLOAT(20, 2),
            defaultValue: 0.00,
            allowNull: false
        },
        description: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        image_url: {
            type: Sequelize.STRING(255),
            allowNull: true
        },
        instruction: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        status: {
            type: Sequelize.INTEGER,
            defaultValue: 1,
            allowNull: false
        },
        // Pharmetika Product Fields
        pharmacy_product_identifier: {
            type: Sequelize.STRING(100),
            allowNull: true,
            comment: 'Pharmetika product ID from formulary'
        },
        unit_of_measure: {
            type: Sequelize.STRING(50),
            allowNull: true,
            comment: 'e.g., mL, Capsule, Tablet'
        },
        unit_of_measure_code: {
            type: Sequelize.STRING(20),
            allowNull: true,
            comment: 'e.g., C48480'
        },
        requires_cold_pack: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
            comment: 'Needs cold pack shipping'
        },
        require_reason_for_compounding: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
            comment: 'GLP1 medications require reason'
        },
        is_synced_from_pharmetika: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
            comment: 'true if imported from formulary'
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

    return Medication;
};
  