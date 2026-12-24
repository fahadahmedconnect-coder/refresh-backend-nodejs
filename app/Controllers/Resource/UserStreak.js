const _ = require("lodash");

class UserStreak {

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
        const streak = record.streak || {};
        const targetCount = streak.target_count || 1;
        const currentCount = record.current_count || 0;
        const remaining = Math.max(0, targetCount - currentCount);
        const progressPercent = Math.min(100, Math.round((currentCount / targetCount) * 100));

        return {
            "id": record.id,
            "user_id": record.user_id,
            "streak_id": record.streak_id,
            "streak": streak ? {
                "id": streak.id,
                "name": streak.name,
                "slug": streak.slug,
                "icon": streak.icon,
                "description": streak.description,
                "streak_type": streak.streak_type,
                "target_count": streak.target_count,
                "target_unit": streak.target_unit,
                "reward_points": streak.reward_points,
                "badge": streak.badge ? {
                    "id": streak.badge.id,
                    "name": streak.badge.name,
                    "icon": streak.badge.icon,
                    "background_color": streak.badge.background_color || '#FFD700'
                } : null
            } : null,
            "current_count": currentCount,
            "target_count": targetCount,
            "remaining": remaining,
            "progress_percent": progressPercent,
            "progress_label": `${currentCount} / ${targetCount} ${streak.target_unit || ''}`,
            "remaining_label": this.getRemainingLabel(remaining, streak.target_unit),
            "status": record.status,
            "status_label": this.getStatusLabel(record.status),
            "last_activity_at": record.last_activity_at,
            "started_at": record.started_at,
            "completed_at": record.completed_at,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };
    }

    static getStatusLabel(status) {
        const labels = {
            'in_progress': 'In Progress',
            'completed': 'Completed',
            'broken': 'Broken',
            'not_started': 'Not Started'
        };
        return labels[status] || status;
    }

    static getRemainingLabel(remaining, unit) {
        if (remaining <= 0) return 'Done';
        const unitLabel = remaining === 1 ? unit?.replace(/s$/, '') : unit;
        return `${remaining} more ${unitLabel || ''}`;
    }
}

module.exports = UserStreak;
