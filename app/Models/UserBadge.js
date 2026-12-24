const RestModel = require("./RestModel");

class UserBadge extends RestModel {

    constructor() {
        super("user_badges");
    }

    softdelete() {
        return true;
    }

    getFields() {
        return ['user_id', 'badge_id', 'earned_at'];
    }

    showColumns() {
        return ['id', 'user_id', 'badge_id', 'earned_at', 'createdAt', 'updatedAt'];
    }

    exceptUpdateField() {
        return ['id', 'user_id', 'badge_id', 'createdAt', 'updatedAt', 'deletedAt'];
    }

    includeIndex() {
        return [
            {
                association: 'badge',
                attributes: ['id', 'name', 'slug', 'icon', 'description', 'badge_type']
            }
        ];
    }

    includeShow() {
        return [
            {
                association: 'badge'
            },
            {
                association: 'user',
                attributes: ['id', 'firstname', 'lastname', 'email']
            }
        ];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        query.order = [['earned_at', 'DESC']];

        // Filter by user_id
        if (request.query.user_id) {
            query.where = {
                ...query.where,
                user_id: request.query.user_id
            };
        } else if (request.user?.id) {
            // Default to logged-in user's badges
            query.where = {
                ...query.where,
                user_id: request.user.id
            };
        }
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    /**
     * Award badge to user
     */
    async awardBadge(userId, badgeId) {
        const { badges } = require("../Database");

        // Check if badge exists
        const badge = await badges.findByPk(badgeId, { raw: true });
        if (!badge || !badge.is_active) {
            throw new Error("Badge not found or inactive");
        }

        // Check if user already has this badge
        const existing = await this.orm.findOne({
            where: {
                user_id: userId,
                badge_id: badgeId,
                deletedAt: null
            }
        });

        if (existing) {
            return existing; // Already has badge
        }

        // Award badge
        const userBadge = await this.orm.create({
            user_id: userId,
            badge_id: badgeId,
            earned_at: new Date()
        });

        return userBadge;
    }

    /**
     * Get user's badges summary
     */
    async getUserBadgesSummary(userId) {
        const { badges } = require("../Database");

        // Get all badges
        const allBadges = await badges.findAll({
            where: { is_active: true, deletedAt: null },
            raw: true
        });

        // Get user's earned badges
        const earnedBadges = await this.orm.findAll({
            where: {
                user_id: userId,
                deletedAt: null
            },
            include: [{ association: 'badge' }]
        });

        const earnedBadgeIds = earnedBadges.map(ub => ub.badge_id);

        return {
            total_badges: allBadges.length,
            earned_count: earnedBadges.length,
            badges: allBadges.map(badge => ({
                id: badge.id,
                name: badge.name,
                slug: badge.slug,
                icon: badge.icon,
                background_color: badge.background_color || '#FFD700',
                badge_type: badge.badge_type,
                earned: earnedBadgeIds.includes(badge.id),
                earned_at: earnedBadges.find(ub => ub.badge_id === badge.id)?.earned_at || null
            }))
        };
    }
}

module.exports = UserBadge;
