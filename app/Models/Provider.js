const {v4: uuidv4} = require('uuid');
const _ = require("lodash")

const {generateHash} = require("../Helper");
const {LOGIN_TYPE, API_TOKENS_ENUM, ROLES} = require('../config/enum');
const {locations} = require('../Database');
const {Op} = require("sequelize");
const User = require('./User');

class Provider extends User {

    constructor() {
        super("users")
    }

    softdelete() {
        return true;
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */

    getFields() {
        return [
            'firstname', 'lastname', 'name', 'username', 'email', 'mobile_no', 'password',
            'image_url', 'is_mobile_verify', 'mobile_verifyAt', 'is_email_verify', 'email_verifyAt',
            'status', 'is_activated', 'is_blocked', 'login_type', 'platform_type', 'platform_id', 'location_id',
            'createdAt', 'updatedAt', 'deletedAt', 'dob', 'code', 'license_number', 'npi_number', 'dea_number', 'is_licensed', 'credential'
        ];
    }


    showColumns() {
        return [
            'id', 'user_type', 'firstname', 'lastname', 'name', 'username',
            'email', 'mobile_no', 'image_url', 'is_mobile_verify', 'mobile_verifyAt', 'is_email_verify', 'email_verifyAt',
            'status', 'is_activated', 'login_type', 'platform_type', 'platform_id', 'is_licensed', 'location_id',
            'is_blocked', 'createdAt', 'total_referrals', 'total_points', 'dob', 'code', 'license_number', 'npi_number', 'dea_number', 'credential'
        ];
    }

    /**
     * omit fields from update request
     */
    exceptUpdateField() {
        return [
            'id', 'user_type',
            'email', 'mobile_no', 'is_email_verify', 'email_verifyAt', 'is_mobile_verify', 'mobile_verifyAt',
            'login_type', 'platform_type', 'platform_id',
            'createdAt', 'total_referrals', 'total_points', 'code'
        ];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} id
     */
    async indexQueryHook(query, request, id = {}) {
        query.where = {
            user_type: ROLES.PROVIDER,
            deletedAt: null
        }
        query.include = [
            {
                model: locations,
                as: "user_location",
                required: false,
                paranoid: false,
                attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
            }
        ];
        if (request.query.search) {
            const searchQuery = request?.query?.search
            query.where = {
                ...query.where,
                [Op.or]: [
                    {firstname: {[Op.like]: `%${searchQuery}%`}},
                    {lastname: {[Op.like]: `%${searchQuery}%`}},
                    {name: {[Op.like]: `%${searchQuery}%`}},
                    {email: {[Op.like]: `%${searchQuery}%`}},
                    {license_number: {[Op.like]: `%${searchQuery}%`}},
                    {npi_number: {[Op.like]: `%${searchQuery}%`}},
                    {dea_number: {[Op.like]: `%${searchQuery}%`}}
                ]
            }
        }
        if (request.query.is_blocked) {
            query.where = {
                ...query.where,
                is_blocked: request.query.is_blocked
            }
        }
        if (request.query.is_licensed) {
            query.where = {
                ...query.where,
                is_licensed: request.query.is_licensed
            }
        }
        if (request.query.location_id) {
            let location_ids = JSON.parse(request.query.location_id);
            location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];

            query.where = {
                ...query.where,
                location_id: {[Op.in]: location_ids}
            }
        }
    }

    async singleQueryHook(query, request, id = {}) {
        query.include = [
            {
                model: locations,
                as: "user_location",
                required: false,
                paranoid: false,
                attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
            }
        ];
    }

    /**
     * Hook for manipulate data input before add data is execute
     * @param {adonis request object} request
     * @param {payload object} params
     */
    async beforeCreateHook(request, params) {
        params.user_type = ROLES.PROVIDER;
        params.username = params.name;
        params.password = generateHash(params.password)
        params.login_type = LOGIN_TYPE.CUSTOM
        params.platform_type = LOGIN_TYPE.CUSTOM
        params.platform_id = null
        params.createdAt = new Date();
    }

    /**
     * Hook for execute command after add public static function called
     * @param {saved record object} record
     * @param {controller request object} request
     * @param {payload object} params
     */
    async afterCreateHook(record, request, params) {
        /* TODO: send credentials on provider's email */
    }

    /**
     * Hook for manipulate data input before update data is execute
     * @param {adonis request object} request
     * @param {payload object} params
     * @param {integer} int
     */
    async beforeEditHook(request, params, id) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });

        if (request?.image_url) {
            params.image_url = request.image_url;
        }
    }


    async getUserByApiToken(api_token, type = API_TOKENS_ENUM.ACCESS) {
        let query = await this.orm.findOne({
            where: {
                user_type: ROLES.PROVIDER
            },
            include: [
                {
                    model: UserApiToken.instance().getModel(),
                    where: {
                        api_token: api_token,
                        type: type,
                        deletedAt: null
                    },
                    order: [['createdAt', 'DESC']]
                },
            ]
        })

        return _.isEmpty(query) ? {} : _.isEmpty(query.toJSON()?.user_api_tokens) ? {} : query.toJSON();
    }

    async getMyProfile(request) {
        const record = await this.orm.findOne({
            where: {
                id: request.user.id,
                deletedAt: null
            },
        })

        return _.isEmpty(record) ? {} : record.toJSON()
    }

}

module.exports = Provider;

const UserApiToken = require('./UserApiToken');


