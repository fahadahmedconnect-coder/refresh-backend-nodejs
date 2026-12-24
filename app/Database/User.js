const {LOGIN_TYPE} = require("../config/enum.js");
const {users} = require("../Database");

module.exports = (sequelize, Sequelize) => {

    const User = sequelize.define("users", {
        id: {
            type: Sequelize.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true
        },
        user_type: {
            type: Sequelize.STRING(50),
            allowNull: false,
            references: {
                model: require("./UserGroups.js")(sequelize, Sequelize),
                key: 'type'
            },
        },
        provider_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'users',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: true
        },
        location_id: {
            type: Sequelize.INTEGER.UNSIGNED,
            references: {
                model: 'locations',
                key: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
            allowNull: true
        },
        name: {
            type: Sequelize.STRING(200),
            allowNull: true
        },
        username: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        firstname: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        lastname: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        email: {
            type: Sequelize.STRING(200),
            allowNull: true,
        },
        mobile_no: {
            type: Sequelize.STRING(100),
            allowNull: true,
        },
        password: {
            type: Sequelize.STRING,
            allowNull: false,
        },
        image_url: {
            type: Sequelize.STRING,
            allowNull: true,
        },
        dob: {
            type: Sequelize.DATEONLY,
            allowNull: true
        },
        code: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        total_referrals: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        total_points: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        status: {
            type: Sequelize.BOOLEAN,
            defaultValue: true,

        },
        is_email_verify: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,

        },
        email_verifyAt: {
            type: Sequelize.DATE,
            allowNull: true
        },
        is_mobile_verify: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,

        },
        mobile_verifyAt: {
            type: Sequelize.DATE,
            allowNull: true
        },
        login_type: {
            type: Sequelize.STRING(30),
            defaultValue: LOGIN_TYPE.CUSTOM,
            allowNull: true,
        },
        platform_type: {
            type: Sequelize.STRING(100),
            allowNull: true,
        },
        platform_id: {
            type: Sequelize.TEXT,
            allowNull: true,
        },
        is_activated: {
            type: Sequelize.BOOLEAN,
            defaultValue: true,
        },
        is_blocked: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
        },
        is_licensed: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
        },
        push_notification: {
            type: Sequelize.BOOLEAN,
            defaultValue: true,
        },
        dea_number: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        npi_number: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        license_number: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        credential: {
            type: Sequelize.STRING(20),
            allowNull: true,
            comment: 'Provider credential: MD, DO, NP, PA'
        },
        // Patient Address Fields
        gender: {
            type: Sequelize.ENUM('male', 'female', 'other'),
            allowNull: true
        },
        address_line_1: {
            type: Sequelize.STRING(255),
            allowNull: true
        },
        city: {
            type: Sequelize.STRING(100),
            allowNull: true
        },
        state: {
            type: Sequelize.STRING(50),
            allowNull: true
        },
        postal_code: {
            type: Sequelize.STRING(20),
            allowNull: true
        },
        country: {
            type: Sequelize.STRING(10),
            defaultValue: 'US',
            allowNull: true
        },
        // Patient Clinical Data
        height_cm: {
            type: Sequelize.DECIMAL(5, 2),
            allowNull: true
        },
        weight_kg: {
            type: Sequelize.DECIMAL(5, 2),
            allowNull: true
        },
        allergies: {
            type: Sequelize.STRING(500),
            allowNull: true,
            comment: 'Comma-separated list of allergies'
        },
        no_known_allergies: {
            type: Sequelize.BOOLEAN,
            defaultValue: false
        },
        diagnoses: {
            type: Sequelize.JSON,
            allowNull: true
        },
        // Pharmetika IDs
        pharmetika_patient_id: {
            type: Sequelize.INTEGER,
            allowNull: true
        },
        pharmetika_patient_link_id: {
            type: Sequelize.INTEGER,
            allowNull: true
        },
        pharmetika_prescriber_id: {
            type: Sequelize.BIGINT,
            allowNull: true
        },
        pharmetika_prescriber_link_id: {
            type: Sequelize.INTEGER,
            allowNull: true
        },
        deletedAt: {
            type: Sequelize.DATE,
            allowNull: true
        }
    });

    return User;
}
