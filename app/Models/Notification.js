const RestModel = require("./RestModel");
const _ = require("lodash")
const {v4: uuidv4} = require('uuid');
const PushNotification = require('../Libraries/PushNotification/Index');
const {NOTIFICATION_TYPES, ROLES, NOTIFICATION_TARGET_TYPE} = require('../config/enum');
const User = require("./User");
const UserApiToken = require("./UserApiToken");
const {Op} = require("sequelize");

class Notification extends RestModel {
    constructor() {
        super("notifications")
    }

    softdelete() {
        return true;
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */

    getFields() {
        return [
            'user_id', 'type', 'type', 'title', 'message', 'badge', 'mutable_content', 'content_available', 'image_url', 'payload', 'is_read'
        ];
    }


    showColumns() {
        return [
            'id', 'user_id', 'type', 'title', 'message', 'badge', 'mutable_content', 'content_available', 'image_url', 'payload', 'is_read', 'createdAt'
        ];
    }

    /**
     * omit fields from update request
     */
    exceptUpdateField() {
        return [];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.where = {
            ...query.where,
            user_id: request.user.id,
        };
    }

    async beforeCreateHook(request, params) {
        params.is_read = false;
        if (params.payload) {
            params.payload = JSON.stringify(params.payload)
        }
    }

    async afterCreateHook(record, request, params) {
        try {
            const userData = await User.instance().getUserByID(record.user_id);
            if (!userData?.push_notification) return;

            const user = await User.instance().getModel().findOne({
                include: [
                    {
                        model: UserApiToken.instance().getModel(),
                        attributes: ['device_type', 'device_token'],
                        required: true,
                        where: {
                            deletedAt: null,
                            device_token: {
                                [Op.not]: null
                            }
                        },
                        order: [['createdAt', 'DESC']]
                    }
                ],
                where: {
                    push_notification: 1,
                    id: record.user_id,
                    deletedAt: null
                },
                raw: true
            });
            let payload = JSON.parse(record.payload);
            payload.ref_id = payload?.ref_id?.toString() || "";
            if (user?.['user_api_tokens.device_token']) {
                let push = await PushNotification.instance().sendPushNotification(
                    user['user_api_tokens.device_token'],
                    {title: record.title, body: record.message},
                    payload
                )
                console.log("push===>", push);
            }
        } catch (err) {
            console.log("Error in sending notification : ", err);
        }
    }

    async markAllRead(request) {
        await this.orm.update({
            is_read: 1
        }, {
            where: {
                user_id: request.user.id
            }
        });
        return true;
    }

    async markSingleRead(request) {
        await this.orm.update({
            is_read: 1
        }, {
            where: {
                user_id: request.user.id,
                id: request.params.id
            }
        });
        return true;
    }

    async getUnreadCount(request) {
        const totalQuery = {
            where: {
                deletedAt: null,
                user_id: request.user.id,
                is_read: 0
            },
            distinct: true
        }
        let count = await this.orm.count(totalQuery);
        return count;
    }

    async sendAdminNotification(request) {
        let allUsers = await User.instance().getModel().findAll({
            where: {
                deletedAt: null,
                user_type: {
                    [Op.in]: request?.body?.user_type ? request?.body?.user_type : [ROLES.USER]
                }
            },
            raw: true
        });
        for (let user of allUsers) {
            await this.createRecord(request, {
                user_id: user.id,
                type: NOTIFICATION_TYPES.ADMIN_NOTIFICATION,
                title: request?.body?.title,
                message: request?.body?.message,
                image_url: request?.body?.image_url || null,
                payload: {
                    title: request?.body?.title,
                    message: request?.body?.message,
                    ref_type: NOTIFICATION_TYPES.ADMIN_NOTIFICATION.toString()
                },
                is_read: 0
            });
        }
        return true;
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
     * @param {object} body - Request body
     * @returns {Array} - Array of user objects
     */
    async getTargetUsers(body) {
        const targetType = body.target_type || NOTIFICATION_TARGET_TYPE.ALL;
        const userType = this.parseJsonField(body.user_type) || [ROLES.USER];

        let whereCondition = {
            deletedAt: null
        };

        switch (targetType) {
            case NOTIFICATION_TARGET_TYPE.USERS:
                // Specific users by ID
                const targetUsers = this.parseJsonField(body.target_users);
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
                const targetLocations = this.parseJsonField(body.target_locations);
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
     * Send targeted notification immediately
     * Supports: all users, specific users, location-based
     * Uses batch processing for large user counts
     * @param {object} request - Express request object
     * @returns {object} - Result with count of notifications sent
     */
    async sendTargetedNotification(request) {
        const body = request.body;
        const BATCH_SIZE = 50; // Process 50 users at a time

        // Get target users based on target_type
        const users = await this.getTargetUsers(body);
        console.log(`Sending immediate notification to ${users.length} users`);

        if (users.length === 0) {
            return { sent: 0, failed: 0, total_users: 0, message: "No users found matching the criteria" };
        }

        // Process in batches
        const { successCount, errorCount } = await this.processBatch(
            users,
            BATCH_SIZE,
            async (user) => {
                return this.createRecord(request, {
                    user_id: user.id,
                    type: NOTIFICATION_TYPES.ADMIN_NOTIFICATION,
                    title: body.title,
                    message: body.message,
                    image_url: body.image_url || null,
                    payload: {
                        title: body.title,
                        message: body.message,
                        ref_type: NOTIFICATION_TYPES.ADMIN_NOTIFICATION.toString()
                    },
                    is_read: 0
                });
            }
        );

        console.log(`Notification complete: ${successCount} sent, ${errorCount} failed`);

        return {
            sent: successCount,
            failed: errorCount,
            total_users: users.length
        };
    }
}

module.exports = Notification;




