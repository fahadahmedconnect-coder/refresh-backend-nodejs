const _ = require("lodash");
const RestModel = require("./RestModel");
const {ROLES, CONSENT_SUBMISSION_STATUS} = require("../config/enum");
const {users} = require("../Database");
const {Op} = require("sequelize");

class ConsentSubmission extends RestModel {

    constructor() {
        super("consent_submissions");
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
                model: users,
                as: "consent_submission_user",
                required: true,
                paranoid: false,
                attributes: ["id", "name", "firstname", "lastname", "email", "image_url"]
            }
        ];
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    getFields() {
        return ["user_id", "location_id", "submission_date", "questionnaire_details", "status", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "user_id", "location_id", "submission_date", "questionnaire_details", "status", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "user_id", "location_id", "submission_date", "questionnaire_details", "createdAt", "updatedAt", "deletedAt"];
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
        if (request.user.user_type == ROLES.PROVIDER || request.user.user_type == ROLES.STAFF) {
            query.where = {
                ...query.where,
                location_id: request.user.location_id
            }
        }
        if (request.query.location_id) {
            let location_ids = request.query.location_id;
            if (typeof location_ids === 'string') {
                try {
                    location_ids = JSON.parse(location_ids);
                } catch (e) {
                    location_ids = location_ids.split(',').map(s => parseInt(s.trim()));
                }
            }
            location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];

            query.where = {
                ...query.where,
                location_id: {[Op.in]: location_ids}
            }
        }
        if (request.query.status) {
            let statuses = request.query.status;
            // Support formats: ?status=[10,20,30] or ?status=10,20,30 or ?status=10
            if (typeof statuses === 'string') {
                try {
                    statuses = JSON.parse(statuses);
                } catch (e) {
                    statuses = statuses.split(',').map(s => parseInt(s.trim()));
                }
            }
            statuses = Array.isArray(statuses) ? statuses : [statuses];

            query.where = {
                ...query.where,
                status: {[Op.in]: statuses}
            }
        }
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    async beforeCreateHook(request, params) {
        params.user_id = request.user.id;
        params.location_id = request.user.location_id;
        params.submission_date = new Date();
        params.status = CONSENT_SUBMISSION_STATUS.PENDING;
    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }

}

module.exports = ConsentSubmission;
