const _ = require("lodash");

class Streak {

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
            "description": record.description,
            "streak_type": record.streak_type,
            "streak_type_label": this.getStreakTypeLabel(record.streak_type),
            "service_type": record.service_type,
            "target_count": record.target_count,
            "target_unit": record.target_unit,
            "target_label": `${record.target_count} ${record.target_unit}`,
            "reward_points": record.reward_points,
            "badge_id": record.badge_id,
            "badge": record.badge ? {
                "id": record.badge.id,
                "name": record.badge.name,
                "slug": record.badge.slug,
                "icon": record.badge.icon,
                "background_color": record.badge.background_color || '#FFD700'
            } : null,
            "sort_order": record.sort_order,
            "is_active": record.is_active,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };
    }

    static getStreakTypeLabel(type) {
        const labels = {
            'visit': 'Visit Streak',
            'service': 'Service Streak',
            'referral': 'Referral Streak',
            'membership': 'Membership Streak',
            'custom': 'Custom Streak'
        };
        return labels[type] || type;
    }
}

module.exports = Streak;
