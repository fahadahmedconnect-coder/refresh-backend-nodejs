const _ = require("lodash");
const { getImageUrl } = require("../../Helper");

class ScheduledNotification {
    static async initResponse(data, request) {
        if (_.isEmpty(data)) return Array.isArray(data) ? [] : {};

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

    static parseJsonField(field) {
        if (typeof field === 'string') {
            try {
                return JSON.parse(field);
            } catch (e) {
                return field;
            }
        }
        return field;
    }

    static jsonSchema(record, request) {
        return {
            id: record.id,
            title: record.title,
            message: record.message,
            image_url: record.image_url ? getImageUrl(record.image_url) : null,
            user_type: this.parseJsonField(record.user_type),
            target_type: record.target_type || 'all',
            target_users: this.parseJsonField(record.target_users),
            target_locations: this.parseJsonField(record.target_locations),
            cron_expression: record.cron_expression,
            is_recurring: record.is_recurring,
            scheduled_at: record.scheduled_at,
            last_run_at: record.last_run_at,
            next_run_at: record.next_run_at,
            is_active: record.is_active,
            created_by: record.created_by,
            created_at: record.createdAt,
            updated_at: record.updatedAt
        };
    }
}

module.exports = ScheduledNotification;
