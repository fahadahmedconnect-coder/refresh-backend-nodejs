const _ = require("lodash");
const RestModel = require("./RestModel");
const {MEDICATION_PROGRAM_STATUS, ROLES} = require("../config/enum");
const {users} = require("../Database");
const {Op} = require("sequelize");

class UserMedicationProgramDetail extends RestModel {

    constructor() {
        super("user_medication_program_details");
    }

    softdelete() {
        return true;
    }

    includeShow() {
        return [
            {
                model: users,
                as: "medication_program_user",
                required: true,
                paranoid: false,
                attributes: ["id", "firstname", "lastname", "email", "mobile_no", "image_url"]
            }
        ];
    }

    includeIndex(request) {
        return [
            {
                model: users,
                as: "medication_program_user",
                required: true,
                paranoid: false,
                where: {
                    ...(request.user.user_type == ROLES.PROVIDER ? {provider_id: request.user.id} : {})
                },
                attributes: ["id", "firstname", "lastname", "email", "mobile_no", "image_url"]
            }
        ];
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    getFields() {
        return ["user_id", "location_id", "questionnaire", "status", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "user_id", "location_id", "questionnaire", "status", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "user_id", "location_id", "questionnaire", "createdAt", "updatedAt", "deletedAt"];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex(request);
        if (request.query.location_id) {
            let location_ids = JSON.parse(request.query.location_id);
            location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];

            query.where = {
                ...query.where,
                location_id: {[Op.in]: location_ids}
            }
        }
        if (request.query.patient_id) {
            query.where = {
                ...query.where,
                user_id: request.query.patient_id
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
        if (request.user.user_type == ROLES.PROVIDER || request.user.user_type == ROLES.STAFF) {
            query.where = {
                ...query.where,
                location_id: request.user.location_id
            }
        }
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    async beforeCreateHook(request, params) {
        params.user_id = request.user.id;
        params.location_id = request.user.location_id;
        params.status = MEDICATION_PROGRAM_STATUS.REQUESTED;
    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }

}

module.exports = UserMedicationProgramDetail;
  