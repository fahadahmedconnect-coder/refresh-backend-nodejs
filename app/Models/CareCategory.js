const RestModel = require("./RestModel");

class CareCategory extends RestModel {

    constructor() {
        super("care_categories");
    }

    softdelete() {
        return true;
    }

    getFields() {
        return ['name', 'slug', 'icon', 'image', 'description', 'sort_order', 'is_active'];
    }

    showColumns() {
        return ['id', 'name', 'slug', 'icon', 'image', 'description', 'sort_order', 'is_active', 'createdAt', 'updatedAt'];
    }

    searchColumns() {
        return ['name', 'description'];
    }

    exceptUpdateField() {
        return ['id', 'createdAt', 'updatedAt', 'deletedAt'];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.order = [['sort_order', 'ASC'], ['name', 'ASC']];

        // Filter by active status
        if (request.query.is_active !== undefined) {
            query.where = {
                ...query.where,
                is_active: request.query.is_active === 'true'
            };
        }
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

module.exports = CareCategory;
