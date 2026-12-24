const _ = require("lodash");
const RestModel = require("./RestModel");
const {referral_timelines, users, locations} = require("../Database");
const {REFERRAL_STATUS, ROLES} = require("../config/enum");
const {Op} = require("sequelize");

class Referral extends RestModel {

    constructor() {
        super("referrals");
    }

    softdelete() {
        return true;
    }

    includeShow() {
        return [
            {
                model: locations,
                as: "referral_location",
                required: false,
                paranoid: false,
                attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
            }
        ];
    }

    includeIndex() {
        return [
            {
                model: users,
                as: "referral_user",
                required: false,
                attributes: ["firstname", "lastname", "email", "mobile_no", "image_url"]
            },
            {
                model: referral_timelines,
                as: "referral_timelines",
                required: false,
                separate: true,
                attributes: ["status", "createdAt"]
            },
            {
                model: locations,
                as: "referral_location",
                required: false,
                paranoid: false,
                attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
            }
        ];
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    getFields() {
        return ["first_name", "last_name", "dob", "phone", "email", "location", "referral_code", "referral_user_id", "lead_id", "location_id", "points_rewarded", "status", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "first_name", "last_name", "dob", "phone", "email", "location", "referral_code", "referral_user_id", "lead_id", "location_id", "points_rewarded", "status", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "referral_code", "referral_user_id", "lead_id", "location_id", "points_rewarded", "createdAt", "updatedAt", "deletedAt"];
    }

    searchColumns() {
        return ["first_name", "last_name", "phone", "email", "location"];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {
        if (request.user.user_type == ROLES.USER) {
            // For USER role, exclude location from response
            query.include = [
                {
                    model: users,
                    as: "referral_user",
                    required: false,
                    attributes: ["firstname", "lastname", "email", "mobile_no", "image_url"]
                },
                {
                    model: referral_timelines,
                    as: "referral_timelines",
                    required: false,
                    separate: true,
                    attributes: ["status", "createdAt"]
                }
            ];
            query.where = {
                ...query.where,
                referral_user_id: request.user.id
            }
        } else {
            query.include = this.includeIndex();
        }
        if (request.user.user_type == ROLES.STAFF || request.user.user_type == ROLES.PROVIDER) {
            query.where = {
                ...query.where,
                location_id: request.user.location_id
            }
        }
        if (request.query.status) {
            query.where = {...query.where, status: request.query.status};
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

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    async beforeCreateHook(request, params) {
        params.status = REFERRAL_STATUS.FORM_FILLED;
    }

    async afterCreateHook(record, request, params) {
        await referral_timelines.bulkCreate([
            {
                referral_id: record.id,
                status: REFERRAL_STATUS.FORM_SENT
            },
            {
                referral_id: record.id,
                status: REFERRAL_STATUS.FORM_FILLED
            }
        ]);
    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }

    async afterEditHook(record, request, params) {
        if (request.body.status) {
            await referral_timelines.create({
                referral_id: request.params.id,
                status: request.body.status
            }, {transaction: request.transaction});
        }
    }
}

module.exports = Referral;
