const RestModel = require("./RestModel");
const { Op } = require("sequelize");

class UserStreak extends RestModel {

    constructor() {
        super("user_streaks");
    }

    softdelete() {
        return true;
    }

    getFields() {
        return [
            'user_id', 'streak_id', 'current_count', 'last_activity_at',
            'status', 'started_at', 'completed_at'
        ];
    }

    showColumns() {
        return [
            'id', 'user_id', 'streak_id', 'current_count', 'last_activity_at',
            'status', 'started_at', 'completed_at', 'createdAt', 'updatedAt'
        ];
    }

    exceptUpdateField() {
        return ['id', 'user_id', 'streak_id', 'createdAt', 'updatedAt', 'deletedAt'];
    }

    includeIndex() {
        return [
            {
                association: 'streak',
                attributes: ['id', 'name', 'slug', 'icon', 'description', 'streak_type', 'target_count', 'target_unit', 'reward_points'],
                include: [
                    {
                        association: 'badge',
                        attributes: ['id', 'name', 'slug', 'icon'],
                        required: false
                    }
                ]
            }
        ];
    }

    includeShow() {
        return [
            {
                association: 'streak',
                include: [
                    {
                        association: 'badge',
                        required: false
                    }
                ]
            },
            {
                association: 'user',
                attributes: ['id', 'firstname', 'lastname', 'email']
            }
        ];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        query.order = [['updatedAt', 'DESC']];

        // Filter by user_id (for user's own streaks)
        if (request.query.user_id) {
            query.where = {
                ...query.where,
                user_id: request.query.user_id
            };
        } else if (request.user?.id) {
            // Default to logged-in user's streaks
            query.where = {
                ...query.where,
                user_id: request.user.id
            };
        }

        // Filter by status
        if (request.query.status) {
            query.where = {
                ...query.where,
                status: request.query.status
            };
        }
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    /**
     * Update streak progress for a user
     */
    async updateStreakProgress(request, userId, streakId, incrementBy = 1) {
        const { streaks, user_badges, users } = require("../Database");
        const Transaction = require("./Transaction");
        const { TRANSACTION_REFERENCE_TYPE, TRANSACTION_TYPE, TRANSACTION_STATUS } = require("../config/enum");

        // Get streak definition
        const streak = await streaks.findByPk(streakId, { raw: true });
        if (!streak || !streak.is_active) {
            throw new Error("Streak not found or inactive");
        }

        // Get or create user streak
        let userStreak = await this.orm.findOne({
            where: {
                user_id: userId,
                streak_id: streakId,
                status: 'in_progress',
                deletedAt: null
            }
        });

        if (!userStreak) {
            // Create new user streak
            userStreak = await this.orm.create({
                user_id: userId,
                streak_id: streakId,
                current_count: 0,
                status: 'in_progress',
                started_at: new Date()
            });
        }

        // Update progress
        userStreak.current_count += incrementBy;
        userStreak.last_activity_at = new Date();

        // Check if streak completed
        if (userStreak.current_count >= streak.target_count) {
            userStreak.status = 'completed';
            userStreak.completed_at = new Date();

            // Award badge if linked
            if (streak.badge_id) {
                const existingBadge = await user_badges.findOne({
                    where: {
                        user_id: userId,
                        badge_id: streak.badge_id,
                        deletedAt: null
                    }
                });

                if (!existingBadge) {
                    await user_badges.create({
                        user_id: userId,
                        badge_id: streak.badge_id,
                        earned_at: new Date()
                    });
                }
            }

            // Award points
            if (streak.reward_points > 0) {
                const user = await users.findByPk(userId, { raw: true });
                await users.increment('total_points', {
                    by: streak.reward_points,
                    where: { id: userId }
                });

                // Create transaction record
                await Transaction.instance().createRecord(request, {
                    user_id: userId,
                    reference_type: TRANSACTION_REFERENCE_TYPE.STREAK,
                    reference_id: userStreak.id,
                    transaction_type: TRANSACTION_TYPE.CREDIT,
                    previous_points: user.total_points,
                    new_points: user.total_points + streak.reward_points,
                    transaction_points: streak.reward_points,
                    status: TRANSACTION_STATUS.SUCCESS,
                    description: `Completed streak: ${streak.name}`
                });
            }
        }

        await userStreak.save();
        return userStreak;
    }

    /**
     * Get user's streak summary
     */
    async getUserStreakSummary(userId) {
        const { streaks } = require("../Database");

        // Get all active streaks
        const allStreaks = await streaks.findAll({
            where: { is_active: true, deletedAt: null },
            raw: true
        });

        // Get user's progress on each streak
        const userStreaks = await this.orm.findAll({
            where: {
                user_id: userId,
                deletedAt: null
            },
            include: [{ association: 'streak' }]
        });

        // Build summary
        const summary = {
            total_streaks: allStreaks.length,
            in_progress: 0,
            completed: 0,
            streaks: []
        };

        for (const streak of allStreaks) {
            const userStreak = userStreaks.find(us => us.streak_id === streak.id);

            const streakData = {
                streak_id: streak.id,
                name: streak.name,
                icon: streak.icon,
                target_count: streak.target_count,
                target_unit: streak.target_unit,
                current_count: userStreak?.current_count || 0,
                status: userStreak?.status || 'not_started',
                progress_percent: Math.min(100, Math.round(((userStreak?.current_count || 0) / streak.target_count) * 100)),
                remaining: Math.max(0, streak.target_count - (userStreak?.current_count || 0))
            };

            summary.streaks.push(streakData);

            if (userStreak?.status === 'in_progress') summary.in_progress++;
            if (userStreak?.status === 'completed') summary.completed++;
        }

        return summary;
    }
}

module.exports = UserStreak;
