const _ = require("lodash");

class CareGuide {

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
                "slug": record.category.slug,
                "icon": record.category.icon || null
            } : null,
            "title": record.title,
            "slug": record.slug,
            "type": record.type,
            "type_label": this.getTypeLabel(record.type),
            "read_time": record.read_time,
            "read_time_label": record.read_time ? `${record.read_time} min read` : null,
            "cover_image": record.cover_image,
            "summary": record.summary,
            "content": record.content,
            "images": record.images || [],
            "sort_order": record.sort_order,
            "is_featured": record.is_featured,
            "is_active": record.is_active,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };
    }

    static getTypeLabel(type) {
        const labels = {
            'preparation': 'Preparation',
            'aftercare': 'Aftercare',
            'what_to_avoid': 'What to Avoid'
        };
        return labels[type] || type;
    }
}

module.exports = CareGuide;
