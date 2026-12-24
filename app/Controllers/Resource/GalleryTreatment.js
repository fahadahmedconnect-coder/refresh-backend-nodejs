const _ = require("lodash");

class GalleryTreatment {

    static async initResponse(data, request) {
        if (_.isEmpty(data))
            return data;

        let response;
        if (Array.isArray(data)) {
            response = [];
            for (var i = 0; i < data.length; i++) {
                response.push(this.jsonSchema(data[i], request));
            }
        } else {
            response = this.jsonSchema(data, request);
        }
        return response;
    }

    static jsonSchema(record, request) {
        return {
            "id": record.id,
            "category_id": record.category_id,
            "category": record.category ? {
                "id": record.category.id,
                "name": record.category.name,
                "slug": record.category.slug
            } : null,
            "name": record.name,
            "slug": record.slug,
            "description": record.description,
            "cover_image": record.cover_image,
            "treatment_time": record.treatment_time,
            "downtime": record.downtime,
            "results_last": record.results_last,
            "tag": record.tag,
            "tag_label": this.getTagLabel(record.tag),
            "treatment_url": record.treatment_url,
            "sort_order": record.sort_order,
            "is_active": record.is_active,
            "results_count": record.results_count ?? record.results?.length ?? 0,
            "results": record.results ? this.transformResults(record.results) : [],
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };
    }

    static getTagLabel(tag) {
        const labels = {
            'popular': 'Popular',
            'trending': 'Trending',
            'premium': 'Premium',
            'permanent': 'Permanent',
            'new': 'New'
        };
        return labels[tag] || null;
    }

    static transformResults(results) {
        if (!results || !Array.isArray(results)) return [];
        return results.map(result => ({
            "id": result.id,
            "before_image": result.before_image,
            "after_image": result.after_image,
            "patient_name": result.patient_name,
            "is_verified": result.is_verified,
            "is_featured": result.is_featured
        }));
    }
}

module.exports = GalleryTreatment;
