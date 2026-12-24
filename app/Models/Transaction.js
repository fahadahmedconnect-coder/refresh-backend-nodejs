const _ = require("lodash");
const RestModel = require("./RestModel");
const {ROLES} = require("../config/enum");
const {referrals} = require("../Database");

class Transaction extends RestModel {

    constructor() {
        super("transactions");
    }

    softdelete() {
        return true;
    }

    includeShow() {
        return [];
    }

    includeIndex() {
        return [
            {
                model: referrals,
                as: "transaction_referral",
                required: false,
                attributes: ["first_name", "last_name", "dob", "phone", "email", "location", "points_rewarded", "status"]
            }
        ];
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    getFields() {
        return ["user_id", "referral_id", "reference_type", "reference_id", "transaction_type", "previous_points", "new_points", "transaction_points", "status", "description", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "user_id", "referral_id", "reference_type", "reference_id", "transaction_type", "previous_points", "new_points", "transaction_points", "status", "description", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "user_id", "referral_id", "reference_id", "reference_type", "transaction_type", "previous_points", "new_points", "transaction_points", "status", "description", "createdAt", "updatedAt", "deletedAt"];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        if (request.user.user_type == ROLES.USER) {
            query.where = {
                ...query.where,
                user_id: request.user.id
            }
        }
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    async beforeCreateHook(request, params) {

    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }

}

module.exports = Transaction;
  