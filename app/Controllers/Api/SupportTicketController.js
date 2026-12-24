const RestController = require("../RestController");
const SupportTicketModel = require("../../Models/SupportTicket");
const Notification = require("../../Models/Notification");
const { NOTIFICATION_TYPES } = require("../../config/enum");

class SupportTicketController extends RestController {
    constructor() {
        super('SupportTicket');
        this.resource = "SupportTicket";
    }

    // index and show methods use RestController defaults with model hooks for pagination

    /**
     * Update ticket status
     * PUT /api/admin/support-tickets/:id
     * Body: { status, admin_notes? }
     */
    async update({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const ticketId = request.params.id;
            const { status, admin_notes } = request.body;

            if (!status || !['pending', 'in_progress', 'resolved'].includes(status)) {
                return this.sendError("Valid status is required (pending, in_progress, resolved)", {}, 400);
            }

            const ticketModel = SupportTicketModel.instance();
            const ticket = await ticketModel.getTicketById(ticketId);

            if (!ticket) {
                return this.sendError("Support ticket not found", {}, 404);
            }

            await ticketModel.updateStatus(ticketId, status, admin_notes);

            // If admin added notes, add as message in the chat session
            if (admin_notes && admin_notes.trim()) {
                const db = require("../../Database");
                await db.SupportChatMessage.create({
                    session_id: ticket.session_id,
                    sender_type: 'admin',
                    message: admin_notes.trim(),
                    message_type: 'admin_response'
                });
            }

            // Send notification to user when ticket is resolved
            if (status === 'resolved') {
                try {
                    await Notification.instance().createRecord(request, {
                        user_id: ticket.user_id,
                        type: NOTIFICATION_TYPES.SUPPORT_TICKET_RESOLVED,
                        title: "Support Ticket Resolved",
                        message: admin_notes?.trim() || "Your support ticket has been resolved. Please check the chat for details.",
                        payload: {
                            ref_id: ticket.id,
                            ref_type: NOTIFICATION_TYPES.SUPPORT_TICKET_RESOLVED,
                            session_id: ticket.session_id
                        }
                    });
                } catch (notifError) {
                    console.error('[SUPPORT_TICKET] Notification error:', notifError);
                }
            }

            // Fetch updated ticket
            const updatedTicket = await ticketModel.getTicketById(ticketId);

            return this.sendResponse(200, `Ticket status updated to ${status}`, {
                id: updatedTicket.id,
                session_id: updatedTicket.session_id,
                status: updatedTicket.status,
                admin_notes: updatedTicket.admin_notes,
                resolved_at: updatedTicket.resolved_at,
                created_at: updatedTicket.created_at
            });

        } catch (error) {
            console.error('[SUPPORT_TICKET] Update error:', error);
            return this.sendError(error.message || "Failed to update support ticket", {}, 500);
        }
    }

    /**
     * Get ticket statistics
     * GET /api/admin/support-tickets/stats
     */
    async stats({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const db = require("../../Database");
            const { Op } = require('sequelize');

            const [pending, inProgress, resolved, totalToday] = await Promise.all([
                db.SupportTicket.count({ where: { status: 'pending' } }),
                db.SupportTicket.count({ where: { status: 'in_progress' } }),
                db.SupportTicket.count({ where: { status: 'resolved' } }),
                db.SupportTicket.count({
                    where: {
                        created_at: {
                            [Op.gte]: new Date(new Date().setHours(0, 0, 0, 0))
                        }
                    }
                })
            ]);

            return this.sendResponse(200, "Ticket statistics retrieved", {
                pending,
                in_progress: inProgress,
                resolved,
                total: pending + inProgress + resolved,
                today: totalToday
            });

        } catch (error) {
            console.error('[SUPPORT_TICKET] Stats error:', error);
            return this.sendError(error.message || "Failed to get ticket statistics", {}, 500);
        }
    }
}

module.exports = SupportTicketController;
