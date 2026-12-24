const RestModel = require("./RestModel");
const {Op, fn, col, literal} = require("sequelize");
const {users, locations, user_activities} = require("../Database");

class UserActivity extends RestModel {

    constructor() {
        super("user_activities");
    }

    softdelete() {
        return true;
    }

    getFields() {
        return ["user_id", "location_id", "activity_type", "reference_type", "reference_id", "metadata", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "user_id", "location_id", "activity_type", "reference_type", "reference_id", "metadata", "createdAt", "updatedAt", "deletedAt"];
    }

    includeIndex() {
        return [
            {
                model: users,
                as: "activity_user",
                required: false,
                paranoid: false,
                attributes: ["id", "name", "firstname", "lastname", "email"]
            },
            {
                model: locations,
                as: "activity_location",
                required: false,
                paranoid: false,
                attributes: ["id", "name"]
            }
        ];
    }

    searchColumns() {
        return ["activity_type", "$activity_user.name$", "$activity_user.email$", "$activity_location.name$"];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();

        if (request.query.user_id) {
            query.where = {
                ...query.where,
                "user_id": request.query.user_id
            };
        }

        if (request.query.location_id) {
            let location_ids = JSON.parse(request.query.location_id);
            location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];
            query.where = {
                ...query.where,
                "location_id": {[Op.in]: location_ids}
            };
        }

        if (request.query.activity_type) {
            query.where = {
                ...query.where,
                "activity_type": request.query.activity_type
            };
        }

        if (request.query.start_date && request.query.end_date) {
            query.where = {
                ...query.where,
                "createdAt": {
                    [Op.between]: [
                        new Date(request.query.start_date + " 00:00:00"),
                        new Date(request.query.end_date + " 23:59:59")
                    ]
                }
            };
        } else if (request.query.start_date) {
            query.where = {
                ...query.where,
                "createdAt": {
                    [Op.gte]: new Date(request.query.start_date + " 00:00:00")
                }
            };
        } else if (request.query.end_date) {
            query.where = {
                ...query.where,
                "createdAt": {
                    [Op.lte]: new Date(request.query.end_date + " 23:59:59")
                }
            };
        }
    }

    /**
     * Log a user activity
     * @param {object} request - Express request object
     * @param {object} data - Activity data
     * @param {number} data.user_id - User ID
     * @param {number} data.location_id - Location ID (optional)
     * @param {string} data.activity_type - Type of activity from ACTIVITY_TYPES enum
     * @param {string} data.reference_type - Type of referenced entity (e.g., 'orders', 'referrals')
     * @param {number} data.reference_id - ID of the referenced entity
     * @param {object} data.metadata - Additional data (optional)
     */
    async logActivity(request, data) {
        try {
            const activityData = {
                user_id: data.user_id,
                location_id: data.location_id || null,
                activity_type: data.activity_type,
                reference_type: data.reference_type || null,
                reference_id: data.reference_id || null,
                metadata: data.metadata || null
            };

            await this.createRecord(request, activityData);
            console.log(`Activity logged: ${data.activity_type} for user ${data.user_id}`);
        } catch (error) {
            console.error("Failed to log activity:", error);
        }
    }

    /**
     * Get activity report with aggregated counts
     * @param {object} request - Express request object with query params: start_date, end_date, location_id
     */
    async getActivityReport(request) {
        const {ACTIVITY_TYPES} = require("../config/enum");

        let whereClause = {
            deletedAt: null
        };

        if (request.query.start_date && request.query.end_date) {
            whereClause.createdAt = {
                [Op.between]: [
                    new Date(request.query.start_date + " 00:00:00"),
                    new Date(request.query.end_date + " 23:59:59")
                ]
            };
        } else if (request.query.start_date) {
            whereClause.createdAt = {
                [Op.gte]: new Date(request.query.start_date + " 00:00:00")
            };
        } else if (request.query.end_date) {
            whereClause.createdAt = {
                [Op.lte]: new Date(request.query.end_date + " 23:59:59")
            };
        }

        if (request.query.location_id) {
            let location_ids = JSON.parse(request.query.location_id);
            location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];
            whereClause.location_id = {[Op.in]: location_ids};
        }

        // Get summary counts
        const summary = await this.getSummary(whereClause, ACTIVITY_TYPES);

        // Get counts by location
        const byLocation = await this.getCountsByLocation(whereClause, ACTIVITY_TYPES);

        // Get counts by date
        const byDate = await this.getCountsByDate(whereClause, ACTIVITY_TYPES);

        return {
            summary,
            by_location: byLocation,
            by_date: byDate
        };
    }

    async getSummary(whereClause, ACTIVITY_TYPES) {
        const counts = await this.orm.findAll({
            where: whereClause,
            attributes: [
                'activity_type',
                [fn('COUNT', col('id')), 'count']
            ],
            group: ['activity_type'],
            raw: true
        });

        const countMap = {};
        counts.forEach(item => {
            countMap[item.activity_type] = parseInt(item.count);
        });

        return {
            total_orders: (countMap[ACTIVITY_TYPES.ORDER_PLACED] || 0),
            orders_paid: (countMap[ACTIVITY_TYPES.ORDER_PAID] || 0),
            orders_approved: (countMap[ACTIVITY_TYPES.ORDER_APPROVED] || 0),
            orders_cancelled: (countMap[ACTIVITY_TYPES.ORDER_CANCELLED] || 0),
            med_program_requests: (countMap[ACTIVITY_TYPES.MED_PROGRAM_REQUESTED] || 0),
            med_program_accepted: (countMap[ACTIVITY_TYPES.MED_PROGRAM_ACCEPTED] || 0),
            med_program_rejected: (countMap[ACTIVITY_TYPES.MED_PROGRAM_REJECTED] || 0),
            referrals_submitted: (countMap[ACTIVITY_TYPES.REFERRAL_SUBMITTED] || 0),
            referrals_form_filled: (countMap[ACTIVITY_TYPES.REFERRAL_FORM_FILLED] || 0),
            referrals_booking_confirmed: (countMap[ACTIVITY_TYPES.REFERRAL_BOOKING_CONFIRMED] || 0),
            referrals_rewards_earned: (countMap[ACTIVITY_TYPES.REFERRAL_REWARDS_EARNED] || 0),
            redeem_requests: (countMap[ACTIVITY_TYPES.REDEEM_REQUESTED] || 0),
            redeem_completed: (countMap[ACTIVITY_TYPES.REDEEM_COMPLETED] || 0),
            support_queries: (countMap[ACTIVITY_TYPES.SUPPORT_QUERY_SUBMITTED] || 0),
            new_users: (countMap[ACTIVITY_TYPES.USER_REGISTERED] || 0),
            user_logins: (countMap[ACTIVITY_TYPES.USER_LOGIN] || 0)
        };
    }

    async getCountsByLocation(whereClause, ACTIVITY_TYPES) {
        const results = await this.orm.findAll({
            where: {
                ...whereClause,
                location_id: {[Op.ne]: null}
            },
            attributes: [
                'location_id',
                'activity_type',
                [fn('COUNT', col('user_activities.id')), 'count']
            ],
            include: [{
                model: locations,
                as: "activity_location",
                required: true,
                attributes: ["name"]
            }],
            group: ['location_id', 'activity_type', 'activity_location.id', 'activity_location.name'],
            raw: true
        });

        // Group by location
        const locationMap = {};
        results.forEach(item => {
            if (!locationMap[item.location_id]) {
                locationMap[item.location_id] = {
                    location_id: item.location_id,
                    location_name: item['activity_location.name'],
                    orders: 0,
                    orders_paid: 0,
                    orders_approved: 0,
                    orders_cancelled: 0,
                    med_requests: 0,
                    med_accepted: 0,
                    med_rejected: 0,
                    referrals: 0,
                    redeem_requests: 0,
                    support_queries: 0,
                    new_users: 0
                };
            }

            const count = parseInt(item.count);
            switch (item.activity_type) {
                case ACTIVITY_TYPES.ORDER_PLACED:
                    locationMap[item.location_id].orders = count;
                    break;
                case ACTIVITY_TYPES.ORDER_PAID:
                    locationMap[item.location_id].orders_paid = count;
                    break;
                case ACTIVITY_TYPES.ORDER_APPROVED:
                    locationMap[item.location_id].orders_approved = count;
                    break;
                case ACTIVITY_TYPES.ORDER_CANCELLED:
                    locationMap[item.location_id].orders_cancelled = count;
                    break;
                case ACTIVITY_TYPES.MED_PROGRAM_REQUESTED:
                    locationMap[item.location_id].med_requests = count;
                    break;
                case ACTIVITY_TYPES.MED_PROGRAM_ACCEPTED:
                    locationMap[item.location_id].med_accepted = count;
                    break;
                case ACTIVITY_TYPES.MED_PROGRAM_REJECTED:
                    locationMap[item.location_id].med_rejected = count;
                    break;
                case ACTIVITY_TYPES.REFERRAL_SUBMITTED:
                    locationMap[item.location_id].referrals = count;
                    break;
                case ACTIVITY_TYPES.REDEEM_REQUESTED:
                    locationMap[item.location_id].redeem_requests = count;
                    break;
                case ACTIVITY_TYPES.SUPPORT_QUERY_SUBMITTED:
                    locationMap[item.location_id].support_queries = count;
                    break;
                case ACTIVITY_TYPES.USER_REGISTERED:
                    locationMap[item.location_id].new_users = count;
                    break;
            }
        });

        return Object.values(locationMap);
    }

    async getCountsByDate(whereClause, ACTIVITY_TYPES) {
        const results = await this.orm.findAll({
            where: whereClause,
            attributes: [
                [fn('DATE', col('createdAt')), 'date'],
                'activity_type',
                [fn('COUNT', col('id')), 'count']
            ],
            group: [fn('DATE', col('createdAt')), 'activity_type'],
            order: [[fn('DATE', col('createdAt')), 'ASC']],
            raw: true
        });

        // Group by date
        const dateMap = {};
        results.forEach(item => {
            const dateStr = item.date;
            if (!dateMap[dateStr]) {
                dateMap[dateStr] = {
                    date: dateStr,
                    orders: 0,
                    orders_paid: 0,
                    orders_approved: 0,
                    med_requests: 0,
                    referrals: 0,
                    redeem_requests: 0,
                    support_queries: 0,
                    new_users: 0
                };
            }

            const count = parseInt(item.count);
            switch (item.activity_type) {
                case ACTIVITY_TYPES.ORDER_PLACED:
                    dateMap[dateStr].orders = count;
                    break;
                case ACTIVITY_TYPES.ORDER_PAID:
                    dateMap[dateStr].orders_paid = count;
                    break;
                case ACTIVITY_TYPES.ORDER_APPROVED:
                    dateMap[dateStr].orders_approved = count;
                    break;
                case ACTIVITY_TYPES.MED_PROGRAM_REQUESTED:
                    dateMap[dateStr].med_requests = count;
                    break;
                case ACTIVITY_TYPES.REFERRAL_SUBMITTED:
                    dateMap[dateStr].referrals = count;
                    break;
                case ACTIVITY_TYPES.REDEEM_REQUESTED:
                    dateMap[dateStr].redeem_requests = count;
                    break;
                case ACTIVITY_TYPES.SUPPORT_QUERY_SUBMITTED:
                    dateMap[dateStr].support_queries = count;
                    break;
                case ACTIVITY_TYPES.USER_REGISTERED:
                    dateMap[dateStr].new_users = count;
                    break;
            }
        });

        return Object.values(dateMap);
    }

    /**
     * Get activities for a specific user
     * @param {object} request - Express request object
     * @param {number} userId - User ID
     */
    async getUserActivities(request, userId) {
        request.query.user_id = userId;
        return await this.getRecords(request);
    }
}

module.exports = UserActivity;
