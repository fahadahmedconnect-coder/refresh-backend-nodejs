const {validateAll} = require("../../Helper");
const RestController = require("../RestController");
const {CONSENT_SUBMISSION_STATUS} = require("../../config/enum");

class ConsentSubmissionController extends RestController {
    constructor() {
        super('ConsentSubmission');
        this.resource = "ConsentSubmission";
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
                    "questionnaire_details": "required"
                }
                validator = await validateAll(this.request.body, rules)
                break;
            case "update":
                rules = {
                    "questionnaire_details": "required"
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

    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async afterStoreLoadModel(record) {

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

    /**
     * Approve a consent submission
     */
    async approve({request, response}) {
        try {
            this.request = request;
            this.response = response;
            this.params = request.params;

            const record = await this.modal.getRecordById(request, this.params.id);
            if (!record) {
                return this.sendError("Consent submission not found", {}, 404);
            }

            if (record.status === CONSENT_SUBMISSION_STATUS.APPROVED) {
                return this.sendError("Consent submission is already approved", {}, 400);
            }

            await this.modal.updateRecord(request, {status: CONSENT_SUBMISSION_STATUS.APPROVED}, this.params.id);

            this.__is_paginate = false;
            this.__collection = false;
            return this.sendResponse(200, "Consent submission approved successfully", {});
        } catch (error) {
            console.log(error);
            return this.sendError("Failed to approve consent submission", {}, 500);
        }
    }

    /**
     * Reject a consent submission
     */
    async reject({request, response}) {
        try {
            this.request = request;
            this.response = response;
            this.params = request.params;

            const record = await this.modal.getRecordById(request, this.params.id);
            if (!record) {
                return this.sendError("Consent submission not found", {}, 404);
            }

            if (record.status === CONSENT_SUBMISSION_STATUS.REJECTED) {
                return this.sendError("Consent submission is already rejected", {}, 400);
            }

            await this.modal.updateRecord(request, {status: CONSENT_SUBMISSION_STATUS.REJECTED}, this.params.id);

            this.__is_paginate = false;
            this.__collection = false;
            return this.sendResponse(200, "Consent submission rejected successfully", {});
        } catch (error) {
            console.log(error);
            return this.sendError("Failed to reject consent submission", {}, 500);
        }
    }

}

module.exports = ConsentSubmissionController;