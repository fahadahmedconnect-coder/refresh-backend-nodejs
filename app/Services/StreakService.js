/**
 * StreakService
 * Handles automatic streak progress updates when activities occur
 */
const { streaks, user_streaks, user_badges, users } = require('../Database');
const { Op } = require('sequelize');
const Transaction = require('../Models/Transaction');
const { TRANSACTION_REFERENCE_TYPE, TRANSACTION_TYPE, TRANSACTION_STATUS } = require('../config/enum');

class StreakService {
    constructor() {}

    static instance() {
        return new StreakService();
    }

    /**
     * Update streaks based on activity type
     * @param {object} request - Express request object
     * @param {number} userId - User ID
     * @param {string} activityType - Type: 'visit', 'service', 'referral', 'membership'
     * @param {object} options - Additional options like service_type
     */
    async onActivity(request, userId, activityType, options = {}) {
        try {
            console.log(`[STREAK SERVICE] Activity: ${activityType} for user ${userId}`);

            // Find matching active streaks
            const whereCondition = {
                streak_type: activityType,
                is_active: true,
                deletedAt: null
            };

            // For service streaks, match specific service type
            if (activityType === 'service' && options.service_type) {
                whereCondition.service_type = options.service_type;
            }

            const matchingStreaks = await streaks.findAll({
                where: whereCondition,
                raw: true
            });

            if (!matchingStreaks.length) {
                console.log(`[STREAK SERVICE] No matching streaks for ${activityType}`);
                return [];
            }

            const results = [];

            for (const streak of matchingStreaks) {
                const result = await this.updateProgress(request, userId, streak);
                results.push(result);
            }

            return results;
        } catch (err) {
            console.error('[STREAK SERVICE] Error:', err.message);
            return [];
        }
    }

    /**
     * Update progress for a specific streak
     */
    async updateProgress(request, userId, streak) {
        try {
            // Get or create user streak
            let userStreak = await user_streaks.findOne({
                where: {
                    user_id: userId,
                    streak_id: streak.id,
                    status: 'in_progress',
                    deletedAt: null
                }
            });

            if (!userStreak) {
                // Check if already completed
                const completed = await user_streaks.findOne({
                    where: {
                        user_id: userId,
                        streak_id: streak.id,
                        status: 'completed',
                        deletedAt: null
                    }
                });

                if (completed) {
                    console.log(`[STREAK SERVICE] Streak ${streak.name} already completed`);
                    return { streak_id: streak.id, status: 'already_completed' };
                }

                // Create new streak progress
                userStreak = await user_streaks.create({
                    user_id: userId,
                    streak_id: streak.id,
                    current_count: 0,
                    status: 'in_progress',
                    started_at: new Date()
                });
            }

            // Update progress
            userStreak.current_count += 1;
            userStreak.last_activity_at = new Date();

            // Check if completed
            if (userStreak.current_count >= streak.target_count) {
                userStreak.status = 'completed';
                userStreak.completed_at = new Date();

                // Award badge if linked
                if (streak.badge_id) {
                    await this.awardBadge(userId, streak.badge_id);
                }

                // Award points
                if (streak.reward_points > 0) {
                    await this.awardPoints(request, userId, userStreak.id, streak);
                }

                console.log(`[STREAK SERVICE] Streak completed: ${streak.name}`);
            }

            await userStreak.save();

            return {
                streak_id: streak.id,
                streak_name: streak.name,
                current_count: userStreak.current_count,
                target_count: streak.target_count,
                status: userStreak.status,
                completed: userStreak.status === 'completed'
            };
        } catch (err) {
            console.error(`[STREAK SERVICE] Update progress error:`, err.message);
            return { streak_id: streak.id, error: err.message };
        }
    }

    /**
     * Award badge to user
     */
    async awardBadge(userId, badgeId) {
        try {
            const existing = await user_badges.findOne({
                where: {
                    user_id: userId,
                    badge_id: badgeId,
                    deletedAt: null
                }
            });

            if (!existing) {
                await user_badges.create({
                    user_id: userId,
                    badge_id: badgeId,
                    earned_at: new Date()
                });
                console.log(`[STREAK SERVICE] Badge ${badgeId} awarded to user ${userId}`);
            }
        } catch (err) {
            console.error(`[STREAK SERVICE] Award badge error:`, err.message);
        }
    }

    /**
     * Award points to user
     */
    async awardPoints(request, userId, userStreakId, streak) {
        try {
            const user = await users.findByPk(userId, { raw: true });

            await users.increment('total_points', {
                by: streak.reward_points,
                where: { id: userId }
            });

            // Create transaction record
            await Transaction.instance().createRecord(request, {
                user_id: userId,
                reference_type: TRANSACTION_REFERENCE_TYPE.STREAK,
                reference_id: userStreakId,
                transaction_type: TRANSACTION_TYPE.CREDIT,
                previous_points: user.total_points,
                new_points: user.total_points + streak.reward_points,
                transaction_points: streak.reward_points,
                status: TRANSACTION_STATUS.SUCCESS,
                description: `Completed streak: ${streak.name}`
            });

            console.log(`[STREAK SERVICE] ${streak.reward_points} points awarded for streak ${streak.name}`);
        } catch (err) {
            console.error(`[STREAK SERVICE] Award points error:`, err.message);
        }
    }
}

module.exports = StreakService;
