const RestController = require("../RestController");
const SupportChatSessionModel = require("../../Models/SupportChatSession");
const SupportChatMessageModel = require("../../Models/SupportChatMessage");
const QuickReplyModel = require("../../Models/QuickReply");
const SupportTicketModel = require("../../Models/SupportTicket");
const RAGService = require("../../Services/RAGService");
const OpenAIService = require("../../Services/OpenAIService");

const DAILY_LIMIT = 300;

class SupportChatController extends RestController {
    constructor() {
        super('SupportChatSession');
        this.resource = "SupportChatSession";
    }

    /**
     * Get or create chat session
     * GET /api/user/support-chat/session
     * Query params: page (default 1), limit (default 20)
     * - If user has active session → return it with paginated messages
     * - If no active session → create new one with welcome message
     */
    async getSession({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const userId = request.user.id;
            const userName = request.user.first_name || request.user.firstname || 'there';
            const db = require("../../Database");

            // Pagination params
            const page = parseInt(request.query.page) || 1;
            const limit = parseInt(request.query.limit) || 20;
            const offset = (page - 1) * limit;

            // Check for existing active session (without messages first)
            let session = await db.SupportChatSession.findOne({
                where: { user_id: userId, status: 'active' },
                order: [['created_at', 'DESC']]
            });

            let isNewSession = false;

            // If no active session, create one
            if (!session) {
                isNewSession = true;
                const sessionModel = SupportChatSessionModel.instance();
                session = await sessionModel.createSession(userId);

                // Generate AI welcome message
                let welcomeMessage = `Hi ${userName}! 👋 Welcome to Refresh Support. I'm here to help you with bookings, billing, treatments, and anything else. What can I assist you with today?`;

                try {
                    const openAI = OpenAIService.instance();
                    const aiWelcome = await openAI.generateWelcome(userName);
                    if (aiWelcome) {
                        welcomeMessage = aiWelcome;
                    }
                } catch (err) {
                    console.log('[SUPPORT_CHAT] Using default welcome message:', err.message);
                }

                // Save welcome message
                const messageModel = SupportChatMessageModel.instance();
                await messageModel.addMessage(session.id, 'bot', welcomeMessage, {
                    messageType: 'welcome'
                });
            }

            // Get total message count for pagination
            const totalMessages = await db.SupportChatMessage.count({
                where: { session_id: session.id }
            });

            // Get paginated messages (newest first for pagination, then reverse for display)
            const messages = await db.SupportChatMessage.findAll({
                where: { session_id: session.id },
                order: [['created_at', 'DESC']],
                limit: limit,
                offset: offset
            });

            // Reverse to show oldest first in the page
            messages.reverse();

            // Get quick replies
            const quickReplyModel = QuickReplyModel.instance();
            const quickReplies = await quickReplyModel.getActiveQuickReplies();
            const formattedQuickReplies = quickReplies.map(qr => ({
                id: qr.id,
                title: qr.title,
                message: qr.message,
                icon: qr.icon
            }));

            // Calculate pagination info
            const totalPages = Math.ceil(totalMessages / limit);

            // Format response
            const formattedSession = {
                id: session.id,
                title: session.title,
                status: session.status,
                is_new_session: isNewSession,
                created_at: session.created_at,
                messages: messages.map(msg => ({
                    id: msg.id,
                    sender_type: msg.sender_type,
                    message: msg.message,
                    message_type: msg.message_type,
                    feedback: msg.feedback,
                    created_at: msg.created_at
                })),
                pagination: {
                    page: page,
                    limit: limit,
                    total: totalMessages,
                    total_pages: totalPages,
                    has_more: page < totalPages
                },
                quick_replies: formattedQuickReplies
            };

            return this.sendResponse(200, isNewSession ? "New chat session created" : "Chat session retrieved", formattedSession);

        } catch (error) {
            console.error('[SUPPORT_CHAT] Get session error:', error);
            return this.sendError(error.message || "Failed to get chat session", {}, 500);
        }
    }

    /**
     * Send a message
     * POST /api/user/support-chat/message
     * Body: { session_id, message }
     */
    async sendMessage({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const userId = request.user.id;
            const { session_id, message } = request.body;

            if (!session_id) {
                return this.sendError("Session ID is required", {}, 400);
            }

            if (!message || !message.trim()) {
                return this.sendError("Message is required", {}, 400);
            }

            // Verify session belongs to user and is active
            const sessionModel = SupportChatSessionModel.instance();
            const db = require("../../Database");
            const session = await db.SupportChatSession.findOne({
                where: { id: session_id, user_id: userId }
            });

            if (!session) {
                return this.sendError("Chat session not found", {}, 404);
            }

            if (session.status !== 'active') {
                return this.sendError(`This chat session is ${session.status}. Please start a new session.`, {}, 400);
            }

            // Check rate limit
            const messageModel = SupportChatMessageModel.instance();
            const todayCount = await messageModel.countTodayMessages(userId);

            if (todayCount >= DAILY_LIMIT) {
                return this.sendError("Daily message limit reached. Please try again tomorrow.", {
                    limit: DAILY_LIMIT,
                    used: todayCount,
                    remaining: 0
                }, 429);
            }

            const userMessage = message.trim();

            // Save user message
            const userMsg = await messageModel.addMessage(session_id, 'user', userMessage, {
                messageType: 'text'
            });

            // Update session title from first user message
            await sessionModel.updateTitle(session_id, userMessage);

            // Generate AI response
            const startTime = Date.now();
            let botResponse = "I apologize, but I'm having trouble processing your request. Please try again or contact our support team directly.";
            let tokensUsed = 0;

            try {
                console.log('[SUPPORT_CHAT] Calling RAG for question:', userMessage);
                const ragService = RAGService.instance();
                const result = await ragService.answerQuestion(userMessage);
                console.log('[SUPPORT_CHAT] RAG result - hasResults:', result.hasResults, 'tokensUsed:', result.tokensUsed);
                botResponse = result.answer;
                tokensUsed = result.tokens_used || 0;
            } catch (err) {
                console.error('[SUPPORT_CHAT] AI response error:', err.message);
                console.error('[SUPPORT_CHAT] Full error:', err);
                botResponse = "I'm sorry, I couldn't find an answer to your question in our knowledge base. You can try rephrasing your question, or if this doesn't help, please let me know and I'll create a support ticket for our team to assist you.";
            }

            const responseTimeMs = Date.now() - startTime;

            // Save bot response
            const botMsg = await messageModel.addMessage(session_id, 'bot', botResponse, {
                tokensUsed,
                responseTimeMs
            });

            return this.sendResponse(200, "Message sent", {
                user_message: {
                    id: userMsg.id,
                    message: userMessage,
                    message_type: 'text',
                    created_at: userMsg.created_at
                },
                bot_message: {
                    id: botMsg.id,
                    message: botResponse,
                    created_at: botMsg.created_at
                },
                rate_limit: {
                    limit: DAILY_LIMIT,
                    used: todayCount + 1,
                    remaining: DAILY_LIMIT - todayCount - 1
                }
            });

        } catch (error) {
            console.error('[SUPPORT_CHAT] Send message error:', error);
            return this.sendError(error.message || "Failed to send message", {}, 500);
        }
    }

    /**
     * Submit feedback on a bot response
     * POST /api/user/support-chat/feedback
     */
    async submitFeedback({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const userId = request.user.id;
            const { message_id, feedback } = request.body;

            if (!message_id || !feedback) {
                return this.sendError("Message ID and feedback are required", {}, 400);
            }

            if (!['resolved', 'unresolved'].includes(feedback)) {
                return this.sendError("Feedback must be 'resolved' or 'unresolved'", {}, 400);
            }

            // Get message and verify ownership
            const db = require("../../Database");
            const message = await db.SupportChatMessage.findOne({
                where: { id: message_id, sender_type: 'bot' },
                include: [{
                    model: db.SupportChatSession,
                    as: 'session',
                    where: { user_id: userId }
                }]
            });

            if (!message) {
                return this.sendError("Message not found", {}, 404);
            }

            const session = message.session;

            // Update message feedback
            const messageModel = SupportChatMessageModel.instance();
            await messageModel.updateFeedback(message_id, feedback);

            let responseData = {
                feedback_recorded: true,
                session_status: session.status
            };

            if (feedback === 'resolved') {
                // Mark session as resolved
                const sessionModel = SupportChatSessionModel.instance();
                await sessionModel.resolveSession(session.id);
                responseData.session_status = 'resolved';
                responseData.message = "Thank you for your feedback! Your session has been resolved.";

            } else {
                // Increment unresolved count
                const sessionModel = SupportChatSessionModel.instance();
                const { shouldEscalate } = await sessionModel.incrementUnresolved(session.id);

                if (shouldEscalate) {
                    // Create support ticket but keep session active
                    const failedMessages = await messageModel.getFailedMessages(session.id);
                    const ticketModel = SupportTicketModel.instance();
                    const ticket = await ticketModel.createFromSession(session.id, userId, failedMessages);

                    // Reset unresolved count so user needs 2 more unresolves for next ticket
                    await sessionModel.resetUnresolvedCount(session.id);

                    // Session stays active - user can continue chatting
                    responseData.session_status = 'active';
                    responseData.ticket_created = true;
                    responseData.ticket_id = ticket.id;
                    responseData.message = "We've created a support ticket for you. Our team will review and respond in this chat. You can continue asking questions.";
                } else {
                    responseData.message = "I'm sorry that didn't help. Please try asking your question differently, or I can create a support ticket if the next response doesn't help either.";
                }
            }

            return this.sendResponse(200, "Feedback submitted", responseData);

        } catch (error) {
            console.error('[SUPPORT_CHAT] Submit feedback error:', error);
            return this.sendError(error.message || "Failed to submit feedback", {}, 500);
        }
    }

    /**
     * Get quick replies
     * GET /api/user/support-chat/quick-replies
     */
    async getQuickReplies({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const quickReplyModel = QuickReplyModel.instance();
            const quickReplies = await quickReplyModel.getActiveQuickReplies();

            const formattedQuickReplies = quickReplies.map(qr => ({
                id: qr.id,
                title: qr.title,
                icon: qr.icon
            }));

            return this.sendResponse(200, "Quick replies retrieved", formattedQuickReplies);

        } catch (error) {
            console.error('[SUPPORT_CHAT] Get quick replies error:', error);
            return this.sendError(error.message || "Failed to get quick replies", {}, 500);
        }
    }

    /**
     * Get rate limit status
     * GET /api/user/support-chat/limit
     */
    async getLimit({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const userId = request.user.id;

            const messageModel = SupportChatMessageModel.instance();
            const todayCount = await messageModel.countTodayMessages(userId);

            return this.sendResponse(200, "Rate limit retrieved", {
                limit: DAILY_LIMIT,
                used: todayCount,
                remaining: Math.max(0, DAILY_LIMIT - todayCount)
            });

        } catch (error) {
            console.error('[SUPPORT_CHAT] Get limit error:', error);
            return this.sendError(error.message || "Failed to get rate limit", {}, 500);
        }
    }

    /**
     * Get user's support tickets
     * GET /api/user/support-chat/tickets
     */
    async getMyTickets({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const userId = request.user.id;
            const db = require("../../Database");

            const tickets = await db.SupportTicket.findAll({
                where: { user_id: userId },
                include: [{
                    model: db.SupportChatSession,
                    as: 'session',
                    attributes: ['id', 'title', 'created_at']
                }],
                order: [['created_at', 'DESC']]
            });

            const formattedTickets = tickets.map(t => ({
                id: t.id,
                status: t.status,
                admin_notes: t.admin_notes,
                resolved_at: t.resolved_at,
                created_at: t.created_at,
                session: t.session ? {
                    id: t.session.id,
                    title: t.session.title
                } : null
            }));

            return this.sendResponse(200, "Tickets retrieved", formattedTickets);

        } catch (error) {
            console.error('[SUPPORT_CHAT] Get my tickets error:', error);
            return this.sendError(error.message || "Failed to get tickets", {}, 500);
        }
    }

    /**
     * Get single ticket detail
     * GET /api/user/support-chat/tickets/:id
     */
    async getTicket({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const userId = request.user.id;
            const ticketId = request.params.id;
            const db = require("../../Database");

            const ticket = await db.SupportTicket.findOne({
                where: { id: ticketId, user_id: userId },
                include: [{
                    model: db.SupportChatSession,
                    as: 'session',
                    attributes: ['id', 'title', 'created_at'],
                    include: [{
                        model: db.SupportChatMessage,
                        as: 'messages',
                        order: [['created_at', 'ASC']]
                    }]
                }]
            });

            if (!ticket) {
                return this.sendError("Ticket not found", {}, 404);
            }

            const formattedTicket = {
                id: ticket.id,
                status: ticket.status,
                failed_messages: ticket.failed_messages,
                admin_notes: ticket.admin_notes,
                resolved_at: ticket.resolved_at,
                created_at: ticket.created_at,
                session: ticket.session ? {
                    id: ticket.session.id,
                    title: ticket.session.title,
                    messages: ticket.session.messages ? ticket.session.messages.map(msg => ({
                        id: msg.id,
                        sender_type: msg.sender_type,
                        message: msg.message,
                        feedback: msg.feedback,
                        created_at: msg.created_at
                    })) : []
                } : null
            };

            return this.sendResponse(200, "Ticket retrieved", formattedTicket);

        } catch (error) {
            console.error('[SUPPORT_CHAT] Get ticket error:', error);
            return this.sendError(error.message || "Failed to get ticket", {}, 500);
        }
    }
}

module.exports = SupportChatController;
