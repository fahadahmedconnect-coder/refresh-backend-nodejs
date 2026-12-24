const RestModel = require("./RestModel");

class GalleryResult extends RestModel {

    constructor() {
        super("gallery_results");
    }

    softdelete() {
        return true;
    }

    getFields() {
        return [
            'treatment_id', 'before_image', 'after_image',
            'patient_name', 'patient_age', 'patient_gender',
            'description', 'is_verified', 'is_featured',
            'sort_order', 'is_active'
        ];
    }

    showColumns() {
        return [
            'id', 'treatment_id', 'before_image', 'after_image',
            'patient_name', 'patient_age', 'patient_gender',
            'description', 'is_verified', 'is_featured',
            'sort_order', 'is_active', 'createdAt', 'updatedAt'
        ];
    }

    searchColumns() {
        return ['patient_name', 'description'];
    }

    exceptUpdateField() {
        return ['id', 'createdAt', 'updatedAt', 'deletedAt'];
    }

    includeIndex() {
        return [
            {
                association: 'treatment',
                attributes: ['id', 'name', 'slug']
            }
        ];
    }

    includeShow() {
        return [
            {
                association: 'treatment',
                attributes: ['id', 'name', 'slug', 'category_id'],
                include: [
                    {
                        association: 'category',
                        attributes: ['id', 'name', 'slug']
                    }
                ]
            }
        ];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        query.order = [['sort_order', 'ASC'], ['createdAt', 'DESC']];

        // Filter by treatment
        if (request.query.treatment_id) {
            query.where = {
                ...query.where,
                treatment_id: request.query.treatment_id
            };
        }

        // Filter by featured
        if (request.query.is_featured !== undefined) {
            query.where = {
                ...query.where,
                is_featured: request.query.is_featured === 'true'
            };
        }

        // Filter by verified
        if (request.query.is_verified !== undefined) {
            query.where = {
                ...query.where,
                is_verified: request.query.is_verified === 'true'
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
}

module.exports = GalleryResult;
