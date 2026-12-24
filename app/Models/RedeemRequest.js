const _ = require("lodash");
const RestModel = require("./RestModel");
const {users} = require("../Database");
const {REDEEM_REQUEST_STATUS, ROLES} = require("../config/enum");
const {Op} = require("sequelize");

class RedeemRequest extends RestModel {

    constructor() {
        super("redeem_requests");
    }

    softdelete() {
        return true;
    }

    includeShow() {
        return [
            {
                model: users,
                as: "redeem_request_user",
                required: true,
                paranoid: false,
                attributes: ["id", "firstname", "lastname", "email", "mobile_no", "image_url", "total_points"]
            }
        ];
    }

    includeIndex() {
        return [
            {
                model: users,
                as: "redeem_request_user",
                required: true,
                paranoid: false,
                attributes: ["id", "firstname", "lastname", "email", "mobile_no", "image_url", "total_points"]
            }
        ];
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    getFields() {
        return ["user_id", "location_id", "points", "conversion_rate", "value", "status", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "user_id", "location_id", "points", "conversion_rate", "value", "status", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "user_id", "location_id", "points", "conversion_rate", "value", "createdAt", "updatedAt", "deletedAt"];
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
        if (request.user.user_type == ROLES.STAFF || request.user.user_type == ROLES.PROVIDER) {
            query.where = {
                ...query.where,
                location_id: request.user.location_id
            }
        }

        if (request.query.status) {
            query.where = {
                ...query.where,
                status: request.query.status
            }
        }
        if (request.query.location_id) {
            if (request.query.location_id) {
                let location_ids = JSON.parse(request.query.location_id);
                location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];

                query.where = {
                    ...query.where,
                    location_id: {[Op.in]: location_ids}
                }
            }
        }
        if (request.query.patient_id) {
            query.where = {
                ...query.where,
                user_id: request.query.patient_id
            }
        }
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    async beforeCreateHook(request, params) {
        params.user_id = request.user.id;
        params.location_id = request.user.location_id;
        params.status = REDEEM_REQUEST_STATUS.PENDING;
    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }

}

module.exports = RedeemRequest;
  