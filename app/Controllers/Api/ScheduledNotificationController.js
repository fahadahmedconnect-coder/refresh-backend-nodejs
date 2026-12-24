'use strict'

const {validateAll} = require("../../Helper");
const RestController = require("../RestController");
const {NOTIFICATION_TARGET_TYPE} = require("../../config/enum");

class ScheduledNotificationController extends RestController {
    constructor() {
        super('ScheduledNotification');
        this.resource = "ScheduledNotification";
        this.request;
        this.response;
        this.params = {};
    }

    /**
     * Test cron expression parsing
     * GET /api/admin/scheduled-notification/test-cron?expression=* * * * *
     */
    async testCron({request, response}) {
        try {
            this.request = request;
            this.response = response;

            const cronExpression = request.query.expression || '* * * * *';
            const result = this.modal.testCronExpression(cronExpression);

            return this.sendResponse(200, "Cron expression test", result);
        } catch (e) {
            console.log(e);
            return this.sendError(e.message, {}, 400);
        }
    }

    /**
     * Manually trigger processing of scheduled notifications (for testing)
     * POST /api/admin/scheduled-notification/process-now
     */
    async processNow({request, response}) {
        try {
            this.request = request;
            this.response = response;

            console.log("[MANUAL] Manually triggering scheduled notifications processing");
            await this.modal.processScheduledNotifications();

            return this.sendResponse(200, "Processing triggered", {
                message: "Check server logs for results"
            });
        } catch (e) {
            console.log(e);
            return this.sendError(e.message, {}, 400);
        }
    }

    /**
     * This function is used for validate restful request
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
                    title: 'required|max:100',
                    message: 'required|max:300',
                    target_type: `in:${NOTIFICATION_TARGET_TYPE.ALL},${NOTIFICATION_TARGET_TYPE.USERS},${NOTIFICATION_TARGET_TYPE.LOCATIONS}`,
                };

                // Add conditional validation based on is_recurring
                if (this.request.body.is_recurring === true || this.request.body.is_recurring === 'true') {
                    rules.cron_expression = 'required';
                } else {
                    rules.scheduled_at = 'required';
                }

                // Add conditional validation based on target_type
                if (this.request.body.target_type === NOTIFICATION_TARGET_TYPE.USERS) {
                    rules.target_users = 'required';
                } else if (this.request.body.target_type === NOTIFICATION_TARGET_TYPE.LOCATIONS) {
                    rules.target_locations = 'required';
                }

                validator = await validateAll(this.request.body, rules);
                break;
            case "update":
                rules = {
                    title: 'max:100',
                    message: 'max:300',
                    target_type: `in:${NOTIFICATION_TARGET_TYPE.ALL},${NOTIFICATION_TARGET_TYPE.USERS},${NOTIFICATION_TARGET_TYPE.LOCATIONS}`,
                };
                validator = await validateAll(this.request.body, rules);
                break;
        }
        return validator;
    }
}

module.exports = ScheduledNotificationController;
