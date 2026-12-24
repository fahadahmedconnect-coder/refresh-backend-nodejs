const _ = require("lodash");

class UserBadge {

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
        const badge = record.badge || {};

        return {
            "id": record.id,
            "user_id": record.user_id,
            "badge_id": record.badge_id,
            "badge": badge ? {
                "id": badge.id,
                "name": badge.name,
                "slug": badge.slug,
                "icon": badge.icon,
                "background_color": badge.background_color || '#FFD700',
                "description": badge.description,
                "badge_type": badge.badge_type
            } : null,
            "earned_at": record.earned_at,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };
    }
}

module.exports = UserBadge;
