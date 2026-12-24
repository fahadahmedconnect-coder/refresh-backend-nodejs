const _ = require("lodash");

class Badge {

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
            "background_color": record.background_color || '#FFD700',
            "description": record.description,
            "badge_type": record.badge_type,
            "badge_type_label": this.getBadgeTypeLabel(record.badge_type),
            "sort_order": record.sort_order,
            "is_active": record.is_active,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };
    }

    static getBadgeTypeLabel(type) {
        const labels = {
            'streak': 'Streak Badge',
            'referral': 'Referral Badge',
            'milestone': 'Milestone Badge',
            'special': 'Special Badge'
        };
        return labels[type] || type;
    }
}

module.exports = Badge;
