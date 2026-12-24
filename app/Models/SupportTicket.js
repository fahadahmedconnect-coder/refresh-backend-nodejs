const RestModel = require("./RestModel");

class SupportTicket extends RestModel {
    constructor() {
        super("SupportTicket");
    }

    getTable() {
        return "SupportTicket";
    }

    getFields() {
        return ["id", "session_id", "user_id", "status", "failed_messages", "admin_notes", "resolved_at", "created_at", "updated_at"];
    }

    showColumns() {
        return ["id", "session_id", "user_id", "status", "failed_messages", "admin_notes", "resolved_at", "created_at"];
    }

    softdelete() {
        return false;
    }

    /**
     * Index query hook - add includes and filters for listing
     */
    async indexQueryHook(query, request, params) {
        const db = require("../Database");

        // Filter by status if provided
        if (request.query.status) {
            query.where.status = request.query.status;
        }

        // Include user and session
        query.include = [
            {
                model: db.users,
                as: 'user',
                attributes: ['id', 'firstname', 'lastname', 'email', 'mobile_no']
            },
            {
                model: db.SupportChatSession,
                as: 'session',
                attributes: ['id', 'title', 'created_at']
            }
        ];

        // Order by newest first
        query.order = [['created_at', 'DESC']];
    }

    /**
     * Single query hook - add includes for show
     */
    async singleQueryHook(query, request, params) {
        const db = require("../Database");

        query.include = [
            {
                model: db.users,
                as: 'user',
                attributes: ['id', 'firstname', 'lastname', 'email', 'mobile_no']
            },
            {
                model: db.SupportChatSession,
                as: 'session',
                include: [{
                    model: db.SupportChatMessage,
                    as: 'messages',
                    order: [['created_at', 'ASC']]
                }]
            }
        ];
    }

    /**
     * Create a support ticket from escalated session
     */
    async createFromSession(sessionId, userId, failedMessages) {
        const db = require("../Database");

        const ticket = await db.SupportTicket.create({
            session_id: sessionId,
            user_id: userId,
            status: 'pending',
            failed_messages: failedMessages
        });

        return ticket;
    }

    /**
     * Get all tickets with user info
     */
    async getAllTickets(status = null) {
        const db = require("../Database");
        const where = {};

        if (status) {
            where.status = status;
        }

        const tickets = await db.SupportTicket.findAll({
            where,
            include: [
                {
                    model: db.users,
                    as: 'user',
                    attributes: ['id', 'firstname', 'lastname', 'email', 'mobile_no']
                },
                {
                    model: db.SupportChatSession,
                    as: 'session',
                    attributes: ['id', 'title', 'created_at']
                }
            ],
            order: [['created_at', 'DESC']]
        });

        return tickets;
    }

    /**
     * Get ticket by ID with details
     */
    async getTicketById(ticketId) {
        const db = require("../Database");

        const ticket = await db.SupportTicket.findOne({
            where: { id: ticketId },
            include: [
                {
                    model: db.users,
                    as: 'user',
                    attributes: ['id', 'firstname', 'lastname', 'email', 'mobile_no']
                },
                {
                    model: db.SupportChatSession,
                    as: 'session',
                    include: [{
                        model: db.SupportChatMessage,
                        as: 'messages',
                        order: [['created_at', 'ASC']]
                    }]
                }
            ]
        });

        return ticket;
    }

    /**
     * Update ticket status and admin notes
     */
    async updateStatus(ticketId, status, adminNotes = null) {
        const db = require("../Database");

        const updateData = { status };
        if (status === 'resolved') {
            updateData.resolved_at = new Date();
        }
        if (adminNotes !== null && adminNotes !== undefined) {
            updateData.admin_notes = adminNotes;
        }

        await db.SupportTicket.update(updateData, {
            where: { id: ticketId }
        });
    }
}

module.exports = SupportTicket;
