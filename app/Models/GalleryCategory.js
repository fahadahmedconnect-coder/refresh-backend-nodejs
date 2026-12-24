const RestModel = require("./RestModel");

class GalleryCategory extends RestModel {

    constructor() {
        super("gallery_categories");
    }

    softdelete() {
        return true;
    }

    getFields() {
        return [
            'name', 'slug', 'icon', 'sort_order', 'is_active'
        ];
    }

    showColumns() {
        return [
            'id', 'name', 'slug', 'icon', 'sort_order', 'is_active', 'createdAt', 'updatedAt'
        ];
    }

    searchColumns() {
        return ['name'];
    }

    exceptUpdateField() {
        return ['id', 'createdAt', 'updatedAt', 'deletedAt'];
    }

    async indexQueryHook(query, request, slug = {}) {
        // Order by sort_order
        query.order = [['sort_order', 'ASC'], ['name', 'ASC']];

        // Filter by active status if provided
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
        // Update slug if name changes and slug not provided
        if (params.name && !params.slug) {
            params.slug = params.name.toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        }
    }
}

module.exports = GalleryCategory;
