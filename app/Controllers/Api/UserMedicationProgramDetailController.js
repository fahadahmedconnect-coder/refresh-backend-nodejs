const {validateAll} = require("../../Helper");
const RestController = require("../RestController");
const {MEDICATION_PROGRAM_STATUS, NOTIFICATION_TYPES, ACTIVITY_TYPES} = require("../../config/enum");
const Notification = require("../../Models/Notification");
const UserActivity = require("../../Models/UserActivity");
const {logger} = require("sequelize/lib/utils/logger");

class UserMedicationProgramDetailController extends RestController {
    constructor() {
        super('UserMedicationProgramDetail');
        this.resource = "UserMedicationProgramDetail";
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
                    "questionnaire": "required"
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
        /*const checkExists = await this.modal.getRecordByCondition(this.request, {
            user_id: this.request.user.id
        });
        if (checkExists) {
            this.__is_error = true;
            return this.sendError("Already Requested", {}, 400);
        }*/
    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async afterStoreLoadModel(record) {
        /* log activity */
        await UserActivity.instance().logActivity(this.request, {
            user_id: record.user_id,
            location_id: this.request.user?.location_id || null,
            activity_type: ACTIVITY_TYPES.MED_PROGRAM_REQUESTED,
            reference_type: 'user_medication_program_details',
            reference_id: record.id,
            metadata: {
                questionnaire: record.questionnaire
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
        if (this.request.body?.status == MEDICATION_PROGRAM_STATUS.ACCEPTED) {
            await Notification.instance().createRecord({}, {
                user_id: record.user_id,
                type: NOTIFICATION_TYPES.MEDICATION_PROGRAM_REQUEST_ACCEPTED,
                title: "🎉 Congratulations! You Request Accepted",
                message: "Your request for a medication program has been accepted.",
                payload: {ref_type: NOTIFICATION_TYPES.MEDICATION_PROGRAM_REQUEST_ACCEPTED, ref_id: record.id}
            });
            /* log activity */
            await UserActivity.instance().logActivity(this.request, {
                user_id: record.user_id,
                location_id: record.location_id || null,
                activity_type: ACTIVITY_TYPES.MED_PROGRAM_ACCEPTED,
                reference_type: 'user_medication_program_details',
                reference_id: record.id,
                metadata: {status: MEDICATION_PROGRAM_STATUS.ACCEPTED}
            });
        } else if (this.request.body?.status == MEDICATION_PROGRAM_STATUS.REJECTED) {
            await Notification.instance().createRecord({}, {
                user_id: record.user_id,
                type: NOTIFICATION_TYPES.MEDICATION_PROGRAM_REQUEST_REJECTED,
                title: "You Request Rejected",
                message: "Your request for a medication program has been rejected.",
                payload: {ref_type: NOTIFICATION_TYPES.MEDICATION_PROGRAM_REQUEST_REJECTED, ref_id: record.id}
            });
            /* log activity */
            await UserActivity.instance().logActivity(this.request, {
                user_id: record.user_id,
                location_id: record.location_id || null,
                activity_type: ACTIVITY_TYPES.MED_PROGRAM_REJECTED,
                reference_type: 'user_medication_program_details',
                reference_id: record.id,
                metadata: {status: MEDICATION_PROGRAM_STATUS.REJECTED}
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

    async getMedicationProgramDetail({request, response}) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            const record = await this.modal.getRecordByCondition(request, {
                user_id: this.request.user.id
            });
            return this.sendResponse(200, "", record);
        } catch (error) {
            logger.error(error);
            return this.sendError(error.message, {}, 400);
        }
    }

}

module.exports = UserMedicationProgramDetailController;