const _ = require("lodash");

class SupportTicket {
    static async initResponse(data, request) {
        if (_.isEmpty(data)) return data;

        let response;
        if (Array.isArray(data)) {
            response = [];
            for (let i = 0; i < data.length; i++) {
                response.push(this.jsonSchema(data[i], request));
            }
        } else {
            response = this.jsonSchema(data, request);
        }
        return response;
    }

    static jsonSchema(record, request) {
        const formatted = {
            "id": record.id,
            "session_id": record.session_id,
            "status": record.status,
            "failed_messages": record.failed_messages,
            "admin_notes": record.admin_notes,
            "resolved_at": record.resolved_at,
            "created_at": record.created_at
        };

        // Include user info if available
        if (record.user) {
            formatted.user = {
                "id": record.user.id,
                "name": `${record.user.firstname || ''} ${record.user.lastname || ''}`.trim(),
                "email": record.user.email,
                "phone": record.user.mobile_no
            };
        }

        // Include session info if available
        if (record.session) {
            formatted.session = {
                "id": record.session.id,
                "title": record.session.title,
                "created_at": record.session.created_at
            };

            // Include chat history if messages are loaded (for show endpoint)
            if (record.session.messages) {
                formatted.chat_history = record.session.messages.map(msg => ({
                    "id": msg.id,
                    "sender_type": msg.sender_type,
                    "message": msg.message,
                    "feedback": msg.feedback,
                    "created_at": msg.created_at
                }));
            }
        }

        return formatted;
    }
}

module.exports = SupportTicket;
