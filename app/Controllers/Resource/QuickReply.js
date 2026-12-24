module.exports = {
    format: (record) => {
        if (!record) return null;

        return {
            "id": record.id,
            "title": record.title,
            "message": record.message,
            "category": record.category,
            "icon": record.icon,
            "sort_order": record.sort_order,
            "is_active": record.is_active,
            "created_at": record.created_at
        };
    },

    // Simplified format for user-facing quick reply buttons
    formatForUser: (record) => {
        if (!record) return null;

        return {
            "id": record.id,
            "title": record.title,
            "icon": record.icon
        };
    }
};
