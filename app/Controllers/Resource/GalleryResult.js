const _ = require("lodash");

class GalleryResult {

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
            "treatment_id": record.treatment_id,
            "treatment": record.treatment ? {
                "id": record.treatment.id,
                "name": record.treatment.name,
                "slug": record.treatment.slug,
                "category": record.treatment.category ? {
                    "id": record.treatment.category.id,
                    "name": record.treatment.category.name,
                    "slug": record.treatment.category.slug
                } : null
            } : null,
            "before_image": record.before_image,
            "after_image": record.after_image,
            "patient_name": record.patient_name,
            "patient_age": record.patient_age,
            "patient_gender": record.patient_gender,
            "description": record.description,
            "is_verified": record.is_verified,
            "is_featured": record.is_featured,
            "sort_order": record.sort_order,
            "is_active": record.is_active,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };
    }
}

module.exports = GalleryResult;
