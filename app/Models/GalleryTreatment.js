const RestModel = require("./RestModel");

class GalleryTreatment extends RestModel {

    constructor() {
        super("gallery_treatments");
    }

    softdelete() {
        return true;
    }

    getFields() {
        return [
            'category_id', 'name', 'slug', 'description', 'cover_image',
            'treatment_time', 'downtime', 'results_last', 'tag',
            'treatment_url', 'sort_order', 'is_active'
        ];
    }

    showColumns() {
        return [
            'id', 'category_id', 'name', 'slug', 'description', 'cover_image',
            'treatment_time', 'downtime', 'results_last', 'tag',
            'treatment_url', 'sort_order', 'is_active', 'createdAt', 'updatedAt'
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
                association: 'category',
                attributes: ['id', 'name', 'slug']
            },
            {
                association: 'results',
                where: { is_active: true, deletedAt: null },
                required: false,
                limit: 5,
                order: [['is_featured', 'DESC'], ['sort_order', 'ASC']]
            }
        ];
    }

    includeShow() {
        return [
            {
                association: 'category',
                attributes: ['id', 'name', 'slug']
            },
            {
                association: 'results',
                where: { is_active: true, deletedAt: null },
                required: false,
                limit: 5,
                order: [['is_featured', 'DESC'], ['sort_order', 'ASC']]
            }
        ];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        query.order = [['sort_order', 'ASC'], ['name', 'ASC']];

        // Filter by category
        if (request.query.category_id) {
            query.where = {
                ...query.where,
                category_id: request.query.category_id
            };
        }

        // Filter by category slug
        if (request.query.category_slug) {
            const category = await this.orm.sequelize.models.gallery_categories.findOne({
                where: { slug: request.query.category_slug }
            });
            if (category) {
                query.where = {
                    ...query.where,
                    category_id: category.id
                };
            }
        }

        // Filter by tag
        if (request.query.tag) {
            query.where = {
                ...query.where,
                tag: request.query.tag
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

module.exports = GalleryTreatment;
