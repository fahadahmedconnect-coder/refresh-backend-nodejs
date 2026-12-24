const RestModel = require("./RestModel");

class SupportChatSession extends RestModel {
    getTable() {
        return "SupportChatSession";
    }

    getFields() {
        return ["id", "user_id", "title", "status", "unresolved_count", "escalated_at", "resolved_at", "created_at", "updated_at"];
    }

    showColumns() {
        return ["id", "user_id", "title", "status", "unresolved_count", "escalated_at", "resolved_at", "created_at"];
    }

    softdelete() {
        return false;
    }

    /**
     * Get user's chat sessions
     */
    async getUserSessions(userId, status = null) {
        const db = require("../Database");
        const where = { user_id: userId };

        if (status) {
            where.status = status;
        }

        const sessions = await db.SupportChatSession.findAll({
            where,
            include: [
                {
                    model: db.SupportChatMessage,
                    as: 'messages',
                    limit: 1,
                    order: [['created_at', 'ASC']],
                    where: { sender_type: 'user' },
                    required: false
                }
            ],
            order: [['updated_at', 'DESC']]
        });

        return sessions;
    }

    /**
     * Get session with all messages
     */
    async getSessionWithMessages(sessionId, userId) {
        const db = require("../Database");

        const session = await db.SupportChatSession.findOne({
            where: { id: sessionId, user_id: userId },
            include: [
                {
                    model: db.SupportChatMessage,
                    as: 'messages',
                    order: [['created_at', 'ASC']],
                    include: [
                        {
                            model: db.QuickReply,
                            as: 'quickReply',
                            attributes: ['id', 'title', 'icon']
                        }
                    ]
                }
            ]
        });

        return session;
    }

    /**
     * Create a new session
     */
    async createSession(userId) {
        const db = require("../Database");

        const session = await db.SupportChatSession.create({
            user_id: userId,
            status: 'active'
        });

        return session;
    }

    /**
     * Update session title from first user message
     */
    async updateTitle(sessionId, message) {
        const db = require("../Database");

        // Generate title from first ~50 chars of message
        const title = message.length > 50 ? message.substring(0, 47) + '...' : message;

        await db.SupportChatSession.update(
            { title },
            { where: { id: sessionId, title: null } }
        );
    }

    /**
     * Mark session as resolved
     */
    async resolveSession(sessionId) {
        const db = require("../Database");

        await db.SupportChatSession.update(
            {
                status: 'resolved',
                resolved_at: new Date()
            },
            { where: { id: sessionId } }
        );
    }

    /**
     * Increment unresolved count and check for escalation
     * Note: Session stays active even after escalation so user can continue chatting
     */
    async incrementUnresolved(sessionId) {
        const db = require("../Database");

        const session = await db.SupportChatSession.findByPk(sessionId);
        if (!session) return null;

        const newCount = session.unresolved_count + 1;
        const shouldEscalate = newCount >= 2;

        await session.update({
            unresolved_count: newCount,
            // Keep session active - don't change to 'escalated'
            escalated_at: shouldEscalate ? new Date() : session.escalated_at
        });

        return { session, shouldEscalate };
    }

    /**
     * Reset unresolved count after ticket is created
     */
    async resetUnresolvedCount(sessionId) {
        const db = require("../Database");

        await db.SupportChatSession.update(
            { unresolved_count: 0 },
            { where: { id: sessionId } }
        );
    }
}

module.exports = SupportChatSession;
