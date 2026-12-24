const {validateAll} = require("../../Helper");
const RestController = require("../RestController");
const {sequelize} = require("../../Database");
const Setting = require("../../Models/Setting");
const User = require("../../Models/User");
const Transaction = require("../../Models/Transaction");
const UserActivity = require("../../Models/UserActivity");
const {TRANSACTION_REFERENCE_TYPE, TRANSACTION_TYPE, TRANSACTION_STATUS, ACTIVITY_TYPES, REDEEM_REQUEST_STATUS} = require("../../config/enum");

class RedeemRequestController extends RestController {
    constructor() {
        super('RedeemRequest');
        this.resource = "RedeemRequest";
        this.request;
        this.response;
        this.params = {};
    }

    /**
     * This function is used for validate restfull request
     * @param $action
     * @param string $slug
     * @return validator response
     */
    async validation(action, slug = '') {
        let validator = [];
        let rules;
        switch (action) {
            case "store":
                rules = {
                    "points": "required"
                }
                validator = await validateAll(this.request.body, rules)
                break;
            case "update":
                rules = {
                    "status": "required"
                }
                validator = await validateAll(this.request.body, rules);
                break;
        }
        return validator;
    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async beforeIndexLoadModel() {

    }

    /**
     * This function loads before response send to client
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async afterIndexLoadModel() {

    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async beforeStoreLoadModel() {
        this.request.transaction = await sequelize.transaction();
        /* check redeem points available in wallet */
        if (this.request.user.total_points < this.request.body.points) {
            this.__is_error = true;
            return this.sendError("Insufficient points in wallet", {}, 400);
        }
        const setting = await Setting.instance().getLastRecord();
        if (setting) {
            this.request.body.conversion_rate = setting.conversion_rate;
            this.request.body.value = this.request.body.points * setting.conversion_rate;
        }
    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async afterStoreLoadModel(record) {
        /*  deduct points from wallet */
        await User.instance().getModel().decrement('total_points', {
            by: record.points,
            where: {
                id: record.user_id
            },
            transaction: this.request.transaction
        });
        const user = this.request.user;
        /* add transaction */
        await Transaction.instance().createRecord(this.request, {
            user_id: record.user_id,
            reference_type: TRANSACTION_REFERENCE_TYPE.REDEEM,
            reference_id: record.id,
            transaction_type: TRANSACTION_TYPE.DEBIT,
            previous_points: user.total_points,
            new_points: user.total_points - record.points,
            transaction_points: record.points,
            status: TRANSACTION_STATUS.SUCCESS,
            description: `Debit of points ${record.points} for redeem request ref#${record.id}`
        });
        if (this.request.transaction) {
            await this.request.transaction.commit();
        }
        /* log activity */
        await UserActivity.instance().logActivity(this.request, {
            user_id: record.user_id,
            location_id: user.location_id || null,
            activity_type: ACTIVITY_TYPES.REDEEM_REQUESTED,
            reference_type: 'redeem_requests',
            reference_id: record.id,
            metadata: {
                points: record.points,
                value: record.value,
                conversion_rate: record.conversion_rate
            }
        });
    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async beforeShowLoadModel() {

    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async afterShowLoadModel(record) {

    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async beforeUpdateLoadModel() {

    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async afterUpdateLoadModel(record) {
        /* log activity if status changed to completed */
        if (this.request.body?.status == REDEEM_REQUEST_STATUS.COMPLETED) {
            await UserActivity.instance().logActivity(this.request, {
                user_id: record.user_id,
                location_id: record.location_id || null,
                activity_type: ACTIVITY_TYPES.REDEEM_COMPLETED,
                reference_type: 'redeem_requests',
                reference_id: record.id,
                metadata: {
                    points: record.points,
                    value: record.value,
                    status: REDEEM_REQUEST_STATUS.COMPLETED
                }
            });
        }
    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async beforeDestroyLoadModel() {

    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async afterDestoryLoadModel() {

    }

}

module.exports = RedeemRequestController;