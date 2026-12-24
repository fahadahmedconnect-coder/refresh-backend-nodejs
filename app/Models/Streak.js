const RestModel = require("./RestModel");

class Streak extends RestModel {

    constructor() {
        super("streaks");
    }

    softdelete() {
        return true;
    }

    getFields() {
        return [
            'name', 'slug', 'icon', 'description', 'streak_type',
            'service_type', 'target_count', 'target_unit', 'reward_points',
            'badge_id', 'sort_order', 'is_active'
        ];
    }

    showColumns() {
        return [
            'id', 'name', 'slug', 'icon', 'description', 'streak_type',
            'service_type', 'target_count', 'target_unit', 'reward_points',
            'badge_id', 'sort_order', 'is_active', 'createdAt', 'updatedAt'
        ];
    }

    searchColumns() {
        return ['name', 'description'];
    }

    exceptUpdateField() {
        return ['id', 'createdAt', 'updatedAt', 'deletedAt'];
    }

    includeIndex() {
        return [
            {
                association: 'badge',
                attributes: ['id', 'name', 'slug', 'icon'],
                required: false
            }
        ];
    }

    includeShow() {
        return [
            {
                association: 'badge',
                attributes: ['id', 'name', 'slug', 'icon', 'description']
            }
        ];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        query.order = [['sort_order', 'ASC'], ['name', 'ASC']];

        // Filter by streak_type
        if (request.query.streak_type) {
            query.where = {
                ...query.where,
                streak_type: request.query.streak_type
            };
        }

        // Filter by active status
        if (request.query.is_active !== undefined) {
            query.where = {
                ...query.where,
                is_active: request.query.is_active === 'true'
            };
        }
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    async beforeCreateHook(request, params) {
        // Generate slug from name if not provided
        if (!params.slug && params.name) {
            params.slug = params.name.toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        }
    }

    async beforeEditHook(request, params, slug) {
        if (params.name && !params.slug) {
            params.slug = params.name.toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        }
    }
}

module.exports = Streak;
