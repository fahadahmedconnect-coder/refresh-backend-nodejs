const _ = require("lodash");

class GalleryCategory {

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
            "name": record.name,
            "slug": record.slug,
            "icon": record.icon,
            "sort_order": record.sort_order,
            "is_active": record.is_active,
            "treatments_count": record.treatments?.length || 0,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };
    }
}

module.exports = GalleryCategory;
