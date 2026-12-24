const RestModel = require("./RestModel");

class CareGuide extends RestModel {

    constructor() {
        super("care_guides");
    }

    softdelete() {
        return true;
    }

    getFields() {
        return [
            'category_id', 'title', 'slug', 'type', 'read_time',
            'cover_image', 'summary', 'content', 'images', 'sort_order',
            'is_featured', 'is_active'
        ];
    }

    showColumns() {
        return [
            'id', 'category_id', 'title', 'slug', 'type', 'read_time',
            'cover_image', 'summary', 'content', 'images', 'sort_order',
            'is_featured', 'is_active', 'createdAt', 'updatedAt'
        ];
    }

    searchColumns() {
        return ['title', 'summary'];
    }

    exceptUpdateField() {
        return ['id', 'createdAt', 'updatedAt', 'deletedAt'];
    }

    includeIndex() {
        return [
            {
                association: 'category',
                attributes: ['id', 'name', 'slug']
            }
        ];
    }

    includeShow() {
        return [
            {
                association: 'category',
                attributes: ['id', 'name', 'slug', 'icon']
            }
        ];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        query.order = [['sort_order', 'ASC'], ['title', 'ASC']];

        // Filter by category
        if (request.query.category_id) {
            query.where = {
                ...query.where,
                category_id: request.query.category_id
            };
        }

        // Filter by category slug
        if (request.query.category_slug) {
            const category = await this.orm.sequelize.models.care_categories.findOne({
                where: { slug: request.query.category_slug }
            });
            if (category) {
                query.where = {
                    ...query.where,
                    category_id: category.id
                };
            }
        }

        // Filter by type (preparation, aftercare, what_to_avoid)
        if (request.query.type) {
            query.where = {
                ...query.where,
                type: request.query.type
            };
        }

        // Filter by featured
        if (request.query.is_featured !== undefined) {
            query.where = {
                ...query.where,
                is_featured: request.query.is_featured === 'true'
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
        // Generate slug from title if not provided
        if (!params.slug && params.title) {
            params.slug = params.title.toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        }
    }

    async beforeEditHook(request, params, slug) {
        if (params.title && !params.slug) {
            params.slug = params.title.toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        }
    }
}

module.exports = CareGuide;
