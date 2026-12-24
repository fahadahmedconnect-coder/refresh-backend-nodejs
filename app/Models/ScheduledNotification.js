const RestModel = require("./RestModel");
const _ = require("lodash");
const cronParser = require("cron-parser");
const Notification = require("./Notification");
const User = require("./User");
const {NOTIFICATION_TYPES, NOTIFICATION_TARGET_TYPE, ROLES} = require('../config/enum');
const {Op} = require("sequelize");

class ScheduledNotification extends RestModel {
    constructor() {
        super("scheduled_notifications");
    }

    softdelete() {
        return true;
    }

    getFields() {
        return [
            'title', 'message', 'image_url', 'user_type', 'target_type',
            'target_users', 'target_locations', 'cron_expression',
            'is_recurring', 'scheduled_at', 'next_run_at', 'is_active', 'created_by'
        ];
    }

    showColumns() {
        return [
            'id', 'title', 'message', 'image_url', 'user_type', 'target_type',
            'target_users', 'target_locations', 'cron_expression',
            'is_recurring', 'scheduled_at', 'last_run_at', 'next_run_at', 'is_active',
            'created_by', 'createdAt', 'updatedAt'
        ];
    }

    searchColumns() {
        return ['title', 'message'];
    }

    /**
     * Compute the next run time based on cron expression
     * @param {string} cronExpression - The cron expression
     * @returns {Date|null} - The next run date or null if invalid
     */
    computeNextRun(cronExpression) {
        try {
            if (!cronExpression) {
                console.log("[CRON] Error: cron_expression is empty or null");
                return null;
            }
            const interval = cronParser.parseExpression(cronExpression);
            const nextDate = interval.next().toDate();
            console.log(`[CRON] Parsed "${cronExpression}" -> next run: ${nextDate.toISOString()}`);
            return nextDate;
        } catch (err) {
            console.log(`[CRON] Error parsing cron expression "${cronExpression}":`, err.message);
            return null;
        }
    }

    /**
     * Test cron expression parsing (for debugging)
     * @param {string} cronExpression - The cron expression to test
     * @returns {object} - Result with parsed times
     */
    testCronExpression(cronExpression) {
        try {
            const interval = cronParser.parseExpression(cronExpression);
            const next5 = [];
            for (let i = 0; i < 5; i++) {
                next5.push(interval.next().toDate().toISOString());
            }
            return {
                valid: true,
                cron_expression: cronExpression,
                current_time: new Date().toISOString(),
                next_5_runs: next5
            };
        } catch (err) {
            return {
                valid: false,
                cron_expression: cronExpression,
                error: err.message
            };
        }
    }

    /**
     * Parse JSON field if it's a string
     */
    parseJsonField(field) {
        if (typeof field === 'string') {
            try {
                return JSON.parse(field);
            } catch (e) {
                return field;
            }
        }
        return field;
    }

    /**
     * Get target users based on target_type
     * @param {object} schedule - The scheduled notification record
     * @returns {Array} - Array of user objects
     */
    async getTargetUsers(schedule) {
        const targetType = schedule.target_type || NOTIFICATION_TARGET_TYPE.ALL;
        const userType = this.parseJsonField(schedule.user_type) || [ROLES.USER];

        let whereCondition = {
            deletedAt: null
        };

        switch (targetType) {
            case NOTIFICATION_TARGET_TYPE.USERS:
                // Specific users by ID
                const targetUsers = this.parseJsonField(schedule.target_users);
                if (!targetUsers || !Array.isArray(targetUsers) || targetUsers.length === 0) {
                    console.log("No target users specified");
                    return [];
                }
                whereCondition.id = {
                    [Op.in]: targetUsers
                };
                break;

            case NOTIFICATION_TARGET_TYPE.LOCATIONS:
                // Users in specific locations
                const targetLocations = this.parseJsonField(schedule.target_locations);
                if (!targetLocations || !Array.isArray(targetLocations) || targetLocations.length === 0) {
                    console.log("No target locations specified");
                    return [];
                }
                whereCondition.location_id = {
                    [Op.in]: targetLocations
                };
                // Also filter by user_type for location-based
                whereCondition.user_type = {
                    [Op.in]: userType
                };
                break;

            case NOTIFICATION_TARGET_TYPE.ALL:
            default:
                // All users of specified user_type
                whereCondition.user_type = {
                    [Op.in]: userType
                };
                break;
        }

        const users = await User.instance().getModel().findAll({
            where: whereCondition,
            raw: true
        });

        return users;
    }

    /**
     * Process array in batches
     * @param {Array} array - Array to process
     * @param {number} batchSize - Size of each batch
     * @param {Function} callback - Async function to call for each item
     * @returns {object} - Result with success and error counts
     */
    async processBatch(array, batchSize, callback) {
        let successCount = 0;
        let errorCount = 0;

        for (let i = 0; i < array.length; i += batchSize) {
            const batch = array.slice(i, i + batchSize);
            const batchNumber = Math.floor(i / batchSize) + 1;
            const totalBatches = Math.ceil(array.length / batchSize);

            console.log(`Processing batch ${batchNumber}/${totalBatches} (${batch.length} items)`);

            // Process batch items in parallel
            const results = await Promise.allSettled(
                batch.map(item => callback(item))
            );

            // Count successes and failures
            results.forEach(result => {
                if (result.status === 'fulfilled') {
                    successCount++;
                } else {
                    errorCount++;
                    console.log(`Batch item error:`, result.reason?.message);
                }
            });
        }

        return { successCount, errorCount };
    }

    /**
     * Send notification to a list of users with batch processing
     * @param {object} schedule - The scheduled notification record
     * @param {Array} users - Array of user objects
     * @returns {object} - Result with success and error counts
     */
    async sendNotificationToUsers(schedule, users) {
        const notificationModel = Notification.instance();
        const BATCH_SIZE = 50; // Process 50 users at a time

        const { successCount, errorCount } = await this.processBatch(
            users,
            BATCH_SIZE,
            async (user) => {
                return notificationModel.createRecord({}, {
                    user_id: user.id,
                    type: NOTIFICATION_TYPES.SCHEDULED_NOTIFICATION,
                    title: schedule.title,
                    message: schedule.message,
                    image_url: schedule.image_url || null,
                    payload: {
                        title: schedule.title,
                        message: schedule.message,
                        ref_type: NOTIFICATION_TYPES.SCHEDULED_NOTIFICATION.toString(),
                        scheduled_notification_id: schedule.id.toString()
                    },
                    is_read: 0
                });
            }
        );

        console.log(`Scheduled notification ${schedule.id}: ${successCount} sent, ${errorCount} failed`);
        return { successCount, errorCount };
    }

    /**
     * Process all scheduled notifications that are due to run
     */
    async processScheduledNotifications() {
        try {
            const now = new Date();
            console.log(`[CRON] Checking scheduled notifications at ${now.toISOString()}`);

            // Find all active schedules where next_run_at <= now OR next_run_at is NULL (needs computation)
            const dueSchedules = await this.orm.findAll({
                where: {
                    deletedAt: null,
                    is_active: true,
                    [Op.or]: [
                        { next_run_at: { [Op.lte]: now } },
                        { next_run_at: null }
                    ]
                },
                raw: true
            });

            if (dueSchedules.length === 0) {
                // No logging when nothing to process (avoid log spam)
                return;
            }

            // First, fix any schedules with NULL next_run_at
            for (const schedule of dueSchedules) {
                if (schedule.next_run_at === null && schedule.cron_expression) {
                    console.log(`[CRON] Fixing NULL next_run_at for schedule ${schedule.id}`);
                    const nextRun = this.computeNextRun(schedule.cron_expression);
                    if (nextRun) {
                        await this.orm.update({ next_run_at: nextRun }, { where: { id: schedule.id } });
                        schedule.next_run_at = nextRun;
                        console.log(`[CRON] Fixed next_run_at for schedule ${schedule.id}: ${nextRun}`);
                    }
                }
            }

            // Filter to only process schedules that are actually due (next_run_at <= now)
            const schedulesToProcess = dueSchedules.filter(s => {
                if (s.next_run_at === null) return false;
                return new Date(s.next_run_at) <= now;
            });

            if (schedulesToProcess.length === 0) {
                console.log(`[CRON] No schedules due to run (fixed ${dueSchedules.length} NULL next_run_at)`);
                return;
            }

            console.log(`[CRON] Found ${schedulesToProcess.length} scheduled notifications to process`);

            for (const schedule of schedulesToProcess) {
                try {
                    console.log(`[CRON] Processing: ID=${schedule.id}, Title="${schedule.title}"`);
                    console.log(`[CRON] Target type: ${schedule.target_type}, Is recurring: ${schedule.is_recurring}`);

                    // Get target users based on target_type
                    const users = await this.getTargetUsers(schedule);
                    console.log(`[CRON] Found ${users.length} users to notify`);

                    if (users.length > 0) {
                        // Send notifications to all target users
                        await this.sendNotificationToUsers(schedule, users);
                    }

                    // Update the schedule
                    const updateData = {
                        last_run_at: now
                    };

                    // Parse is_recurring from database (could be 1/0 or true/false)
                    const isRecurring = this.parseBoolean(schedule.is_recurring);

                    if (isRecurring && schedule.cron_expression) {
                        // Compute next run time for recurring schedules
                        updateData.next_run_at = this.computeNextRun(schedule.cron_expression);
                        console.log(`[CRON] Recurring - next run at: ${updateData.next_run_at}`);
                    } else {
                        // For one-time notifications, deactivate after sending
                        updateData.is_active = false;
                        updateData.next_run_at = null;
                        console.log(`[CRON] One-time - deactivating notification`);
                    }

                    await this.orm.update(updateData, {
                        where: { id: schedule.id }
                    });

                    console.log(`[CRON] Successfully processed notification: ${schedule.id}`);
                } catch (err) {
                    console.log(`[CRON] Error processing notification ${schedule.id}:`, err.message);
                }
            }
        } catch (err) {
            console.log("[CRON] Error in processScheduledNotifications:", err.message);
        }
    }

    /**
     * Convert string boolean to actual boolean
     */
    parseBoolean(value) {
        if (typeof value === 'boolean') return value;
        if (typeof value === 'string') {
            return value.toLowerCase() === 'true' || value === '1';
        }
        if (typeof value === 'number') return value === 1;
        return Boolean(value);
    }

    async beforeCreateHook(request, params) {
        console.log("[CREATE] beforeCreateHook called with params:", JSON.stringify(params, null, 2));

        // Set created_by from the authenticated admin user
        if (request.user && request.user.id) {
            params.created_by = request.user.id;
        }

        // Parse JSON fields if they're strings
        if (typeof params.user_type === 'string') {
            try {
                params.user_type = JSON.parse(params.user_type);
            } catch (e) {
                console.log("[CREATE] Error parsing user_type:", e.message);
            }
        }
        if (typeof params.target_users === 'string') {
            try {
                params.target_users = JSON.parse(params.target_users);
            } catch (e) {
                console.log("[CREATE] Error parsing target_users:", e.message);
            }
        }
        if (typeof params.target_locations === 'string') {
            try {
                params.target_locations = JSON.parse(params.target_locations);
            } catch (e) {
                console.log("[CREATE] Error parsing target_locations:", e.message);
            }
        }

        // Set default target_type if not provided
        if (!params.target_type) {
            params.target_type = NOTIFICATION_TARGET_TYPE.ALL;
        }

        // Set default is_active if not provided
        if (params.is_active === undefined) {
            params.is_active = true;
        } else {
            params.is_active = this.parseBoolean(params.is_active);
        }

        // Determine if recurring based on cron_expression if is_recurring not specified
        if (params.is_recurring === undefined) {
            // Default: if cron_expression exists, it's recurring; otherwise check scheduled_at
            params.is_recurring = !!params.cron_expression;
            console.log(`[CREATE] is_recurring not specified, defaulting to: ${params.is_recurring}`);
        } else {
            params.is_recurring = this.parseBoolean(params.is_recurring);
        }

        console.log(`[CREATE] is_recurring: ${params.is_recurring}, cron_expression: ${params.cron_expression}, scheduled_at: ${params.scheduled_at}`);

        // Compute initial next_run_at
        if (params.is_recurring && params.cron_expression) {
            params.next_run_at = this.computeNextRun(params.cron_expression);
            console.log(`[CREATE] Recurring notification: next_run_at = ${params.next_run_at}`);
        } else if (!params.is_recurring && params.scheduled_at) {
            params.next_run_at = new Date(params.scheduled_at);
            console.log(`[CREATE] One-time notification: next_run_at = ${params.next_run_at}`);
        } else if (params.cron_expression) {
            // Fallback: if cron_expression exists but is_recurring was false, still compute next_run
            params.next_run_at = this.computeNextRun(params.cron_expression);
            console.log(`[CREATE] Fallback - computed next_run_at from cron: ${params.next_run_at}`);
        } else {
            console.log("[CREATE] WARNING: Could not compute next_run_at - no cron_expression or scheduled_at");
        }

        console.log("[CREATE] Final params:", JSON.stringify(params, null, 2));
    }

    async beforeEditHook(request, params, id) {
        // Parse JSON fields if they're strings
        if (typeof params.user_type === 'string') {
            params.user_type = JSON.parse(params.user_type);
        }
        if (typeof params.target_users === 'string') {
            params.target_users = JSON.parse(params.target_users);
        }
        if (typeof params.target_locations === 'string') {
            params.target_locations = JSON.parse(params.target_locations);
        }

        // Parse boolean fields
        if (params.is_recurring !== undefined) {
            params.is_recurring = this.parseBoolean(params.is_recurring);
        }
        if (params.is_active !== undefined) {
            params.is_active = this.parseBoolean(params.is_active);
        }

        // Recompute next_run_at if cron_expression or scheduled_at changed
        if (params.cron_expression !== undefined || params.is_recurring !== undefined || params.scheduled_at !== undefined) {
            // Get current record to merge with params
            const currentRecord = await this.getRecordById(request, id);

            const isRecurring = params.is_recurring !== undefined ? params.is_recurring : this.parseBoolean(currentRecord.is_recurring);
            const cronExpression = params.cron_expression !== undefined ? params.cron_expression : currentRecord.cron_expression;
            const scheduledAt = params.scheduled_at !== undefined ? params.scheduled_at : currentRecord.scheduled_at;

            if (isRecurring && cronExpression) {
                params.next_run_at = this.computeNextRun(cronExpression);
                console.log(`Updated recurring notification: next_run_at = ${params.next_run_at}`);
            } else if (!isRecurring && scheduledAt) {
                params.next_run_at = new Date(scheduledAt);
                console.log(`Updated one-time notification: next_run_at = ${params.next_run_at}`);
            }
        }
    }
}

module.exports = ScheduledNotification;
