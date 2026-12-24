module.exports = {
    format: (record) => {
        if (!record) return null;

        const formatted = {
            "id": record.id,
            "title": record.title,
            "status": record.status,
            "unresolved_count": record.unresolved_count,
            "escalated_at": record.escalated_at,
            "resolved_at": record.resolved_at,
            "created_at": record.created_at,
            "updated_at": record.updated_at
        };

        // Include first user message preview if available
        if (record.messages && record.messages.length > 0) {
            const firstMsg = record.messages[0];
            formatted.preview = firstMsg.message.length > 100
                ? firstMsg.message.substring(0, 97) + '...'
                : firstMsg.message;
        }

        return formatted;
    },

    formatWithMessages: (record) => {
        if (!record) return null;

        const formatted = {
            "id": record.id,
            "title": record.title,
            "status": record.status,
            "unresolved_count": record.unresolved_count,
            "escalated_at": record.escalated_at,
            "resolved_at": record.resolved_at,
            "created_at": record.created_at,
            "messages": []
        };

        if (record.messages) {
            formatted.messages = record.messages.map(msg => ({
                "id": msg.id,
                "sender_type": msg.sender_type,
                "message": msg.message,
                "message_type": msg.message_type,
                "feedback": msg.feedback,
                "quick_reply": msg.quickReply ? {
                    "id": msg.quickReply.id,
                    "title": msg.quickReply.title,
                    "icon": msg.quickReply.icon
                } : null,
                "created_at": msg.created_at
            }));
        }

        return formatted;
    }
};
