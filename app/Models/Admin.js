const moment = require("moment");
const {v4: uuidv4} = require('uuid');
const _ = require("lodash")

const User = require("./User");
const UserApiToken = require("./UserApiToken");
const {extractFields, generateHash} = require("../Helper");
const ResetPassword = require("./ResetPassword");
const emailHandler = require("../Libraries/EmailHandler/EmailHandler");
const {ROLES, ORDER_PAYMENT_STATUS, ORDER_STATUS} = require("../config/enum");
const {orders, medications, Op} = require("../Database");

class Admin extends User {

    constructor() {
        super();
    }


    getFields() {
        return [
            'name', 'email', 'password', 'firstname', 'lastname',
        ];
    }

    showColumns() {
        return [
            'id', 'user_type', 'name', 'firstname', 'lastname', 'email', 'image_url',
            "is_email_verify", "email_verifyAt", "is_activated", "is_licensed"
        ];
    }

    exceptUpdateField() {
        return [
            'email', 'password', "is_email_verify", "email_verifyAt", "is_activated",
        ]
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {

    }

    async beforeCreateHook(request, params) {
        params.user_type = ROLES.ADMIN;
        params.name = "admin";
        params.password = generateHash(params.password)
        params.is_email_verify = true;
        params.email_verifyAt = new Date();
        params.createdAt = new Date();
    }

    async afterCreateHook(record, request, params) {
        const userApiToken = UserApiToken.instance();
        await userApiToken.createRecord(request, extractFields(record, userApiToken.getFields()))
    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });

        if (request?.image_url) {
            params.image_url = request.image_url;
        }

    }


    async forgotPassword(record) {
        let resetPasswordToken = encodeURI(record.id + '|' + moment().valueOf());
        resetPasswordToken = Buffer.from(resetPasswordToken).toString('base64')
        await ResetPassword.instance().createRecord(record.email, resetPasswordToken)

        //send reset password email
        await emailHandler.forgotPassword(record.email, resetPasswordToken);
        return true;
    }


    async getAdminByEmail(email) {
        let query = await this.orm.findOne({
            where: {
                email: email,
                user_type: {
                    [Op.in]: [ROLES.ADMIN, ROLES.PROVIDER, ROLES.STAFF]
                },
                deletedAt: null
            }
        })
        return !_.isEmpty(query) ? query.toJSON() : {};
    }

    async getAdminByApiToken(api_token) {
        let query = await this.orm.findOne({
            where: {
                user_type: {
                    [Op.in]: [ROLES.ADMIN, ROLES.PROVIDER, ROLES.STAFF]
                },
                deletedAt: null,
            },
            include: {
                model: UserApiToken.instance().getModel(),
                where: {
                    api_token: api_token,
                    deletedAt: null
                },
                order: [['createdAt', 'DESC']]
            },

        })

        return _.isEmpty(query) ? {} : _.isEmpty(query.toJSON()?.user_api_tokens) ? {} : query.toJSON();
    }


    /**
     * Hook for execute command after delete
     * @param {adonis request object} request
     * @param {payload object} params
     * @param {string} slug
     */
    async afterDeleteHook(request, params, slug) {

    }

    async blockUser(user_id) {
        return this.orm.update({
            is_blocked: 1
        }, {
            where: {
                id: user_id
            }
        })
    }

    async unBlockUser(user_id) {
        return this.orm.update({
            is_blocked: 0
        }, {
            where: {
                id: user_id
            }
        })
    }

    async getDashboardStats(request) {
        let location_filter = {};
        if (request.query?.location_id) {
            let location_ids = JSON.parse(request.query.location_id);
            location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];
            location_filter = {location_id: {[Op.in]: location_ids}};
        }
        let stats = {
            total_patients: 0,
            total_providers: 0,
            total_revenue: 0,
            pending_orders: 0,
            active_medications: 0
        }
        const total_patients = await this.orm.count({
            where: {
                deletedAt: null,
                ...location_filter,
                user_type: ROLES.USER,
                ...(request.user.user_type == ROLES.PROVIDER ? {provider_id: request.user.id} : {})
            },
            raw: true
        });
        const total_providers = await this.orm.count({
            where: {
                deletedAt: null,
                user_type: ROLES.PROVIDER,
                ...location_filter,
            },
            raw: true
        });
        const total_revenue = await orders.sum('total_amount', {
            where: {
                deletedAt: null,
                ...location_filter,
                payment_status: ORDER_PAYMENT_STATUS.PAID,
                ...(request.user.user_type == ROLES.PROVIDER ? {provider_id: request.user.id} : {})
            },
            raw: true
        });

        const pending_orders = await orders.count({
            where: {
                deletedAt: null,
                ...location_filter,
                status: {
                    [Op.in]: [ORDER_STATUS.PAYMENT_PENDING, ORDER_STATUS.PENDING_APPROVAL]
                },
                ...(request.user.user_type == ROLES.PROVIDER ? {provider_id: request.user.id} : {})
            },
            raw: true
        });

        const active_medications = await medications.count({
            where: {
                deletedAt: null,
                ...location_filter,
                status: 1
            },
            raw: true
        });

        stats.total_patients = total_patients || 0;
        stats.total_providers = total_providers || 0;
        stats.total_revenue = total_revenue || 0;
        stats.pending_orders = pending_orders || 0;
        stats.active_medications = active_medications || 0;
        return stats;
    }

    async newPatients(request) {
        let conditions = {
            deletedAt: null,
            user_type: ROLES.USER
        }
        if (request.user.user_type == ROLES.PROVIDER) {
            conditions.provider_id = request.user.id;
        }
        if (request.query.location_id) {
            if (request.query?.location_id) {
                let location_ids = JSON.parse(request.query.location_id);
                location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];
                conditions.location_id = {[Op.in]: location_ids};
            }
        }
        const new_patients = await this.orm.findAll({
            where: conditions,
            order: [["id", "DESC"]],
            limit: 5,
            page: 0,
            raw: true
        });
        return new_patients;
    }

    async topMedication(request) {
        let location_filter = {};
        if (request.query?.location_id) {
            let location_ids = JSON.parse(request.query.location_id);
            location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];
            location_filter = {location_id: {[Op.in]: location_ids}};
        }
        const topMedication = await medications.findAll({
            where: {
                status: 1,
                ...location_filter
            },
            order: [["id", "DESC"]],
            limit: 5,
            page: 0,
            raw: true
        });
        return topMedication;
    }
}

module.exports = Admin