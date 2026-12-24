const _ = require("lodash");
const RestModel = require("./RestModel");
const {SUPPORT_QUERY_STATUS, ROLES} = require("../config/enum");
const {Op} = require("sequelize");

class SupportQuery extends RestModel {

    constructor() {
        super("support_queries");
    }

    softdelete() {
        return true;
    }

    includeShow() {
        return [];
    }

    includeIndex() {
        return [];
    }

    searchColumns() {
        return ["name", "email", "message"];
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    getFields() {
        return ["location_id", "name", "email", "phone", "message", "status", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "location_id", "name", "email", "phone", "message", "status", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "location_id", "createdAt", "updatedAt", "deletedAt"];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        if (request.user.user_type != ROLES.ADMIN) {
            query.where = {
                ...query.where,
                location_id: request.user.location_id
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
        if (request.query.status) {
            let statuses = request.query.status;
            // Support both formats: ?status=[10,20] or ?status=10,20 or ?status=10
            if (typeof statuses === 'string') {
                try {
                    statuses = JSON.parse(statuses);
                } catch (e) {
                    // Handle comma-separated format: ?status=10,20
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
        params.status = SUPPORT_QUERY_STATUS.SUBMITTED;
        params.location_id = request.user.location_id;
    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }

}

module.exports = SupportQuery;
