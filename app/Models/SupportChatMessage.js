const RestModel = require("./RestModel");

class SupportChatMessage extends RestModel {
    getTable() {
        return "SupportChatMessage";
    }

    getFields() {
        return ["id", "session_id", "sender_type", "message", "message_type", "quick_reply_id", "feedback", "tokens_used", "response_time_ms", "created_at", "updated_at"];
    }

    showColumns() {
        return ["id", "session_id", "sender_type", "message", "message_type", "feedback", "created_at"];
    }

    softdelete() {
        return false;
    }

    /**
     * Add a message to session
     */
    async addMessage(sessionId, senderType, message, options = {}) {
        const db = require("../Database");

        const messageData = {
            session_id: sessionId,
            sender_type: senderType,
            message: message,
            message_type: options.messageType || 'text',
            quick_reply_id: options.quickReplyId || null,
            tokens_used: options.tokensUsed || null,
            response_time_ms: options.responseTimeMs || null
        };

        const chatMessage = await db.SupportChatMessage.create(messageData);
        return chatMessage;
    }

    /**
     * Update message feedback
     */
    async updateFeedback(messageId, feedback) {
        const db = require("../Database");

        await db.SupportChatMessage.update(
            { feedback },
            { where: { id: messageId, sender_type: 'bot' } }
        );
    }

    /**
     * Get failed messages for a session (unresolved feedback)
     */
    async getFailedMessages(sessionId) {
        const db = require("../Database");

        const messages = await db.SupportChatMessage.findAll({
            where: {
                session_id: sessionId,
                feedback: 'unresolved'
            },
            order: [['created_at', 'ASC']]
        });

        // Get the user messages that preceded each failed bot response
        const failedMessages = [];
        for (const botMsg of messages) {
            const userMsg = await db.SupportChatMessage.findOne({
                where: {
                    session_id: sessionId,
                    sender_type: 'user',
                    id: { [require('sequelize').Op.lt]: botMsg.id }
                },
                order: [['id', 'DESC']]
            });

            if (userMsg) {
                failedMessages.push({
                    user_question: userMsg.message,
                    bot_response: botMsg.message,
                    asked_at: userMsg.created_at
                });
            }
        }

        return failedMessages;
    }

    /**
     * Count today's messages for rate limiting
     */
    async countTodayMessages(userId) {
        const db = require("../Database");
        const { Op } = require('sequelize');

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const count = await db.SupportChatMessage.count({
            where: {
                sender_type: 'user',
                message_type: { [Op.ne]: 'welcome' },
                created_at: { [Op.gte]: today }
            },
            include: [{
                model: db.SupportChatSession,
                as: 'session',
                where: { user_id: userId },
                attributes: []
            }]
        });

        return count;
    }
}

module.exports = SupportChatMessage;
