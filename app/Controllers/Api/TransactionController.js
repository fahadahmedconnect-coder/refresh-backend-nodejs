const {validateAll} = require("../../Helper");
const RestController = require("../RestController");
const {users} = require("../../Database");
const {TRANSACTION_STATUS, TRANSACTION_REFERENCE_TYPE, TRANSACTION_TYPE} = require("../../config/enum");

class TransactionController extends RestController {
    constructor() {
        super('Transaction');
        this.resource = "Transaction";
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
                    "user_id": "required",
                    "reference_type": "required|in:" + Object.values(TRANSACTION_REFERENCE_TYPE).join(","),
                    "transaction_type": "required|in:" + Object.values(TRANSACTION_TYPE).join(","),
                    "transaction_points": "required",
                    "description": "required"
                }
                validator = await validateAll(this.request.body, rules)
                break;
            case "update":
                rules = {}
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
        const user = await users.findOne({
            where: {
                id: this.request.body.user_id,
            },
            raw: true
        })
        if (!user) {
            this.__is_error = true;
            return this.sendError("User not found", {}, 400);
        }
        this.request.body.previous_points = user.total_points;
        this.request.body.new_points = this.request.body.transaction_type == TRANSACTION_TYPE.CREDIT ? user.total_points + this.request.body.transaction_points : user.total_points - this.request.body.transaction_points;
        this.request.body.status = TRANSACTION_STATUS.SUCCESS;
    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async afterStoreLoadModel(record) {
        if (record.transaction_type == TRANSACTION_TYPE.CREDIT) {
            await users.increment(
                {
                    total_points: record.transaction_points
                }, {
                    where: {
                        id: record.user_id
                    }
                });
        } else {
            await users.decrement(
                {
                    total_points: record.transaction_points
                }, {
                    where: {
                        id: record.user_id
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

module.exports = TransactionController;