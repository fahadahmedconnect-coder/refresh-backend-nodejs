const RestController = require("../RestController");
const QuickReplyModel = require("../../Models/QuickReply");

class QuickReplyController extends RestController {
    constructor() {
        super('QuickReply');
        this.resource = "QuickReply";
    }

    /**
     * List all quick replies
     * GET /api/admin/quick-replies
     */
    async index({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const db = require("../../Database");
            const quickReplies = await db.QuickReply.findAll({
                order: [['sort_order', 'ASC'], ['id', 'ASC']]
            });

            const formattedQuickReplies = quickReplies.map(qr => ({
                id: qr.id,
                title: qr.title,
                message: qr.message,
                category: qr.category,
                icon: qr.icon,
                sort_order: qr.sort_order,
                is_active: qr.is_active,
                created_at: qr.created_at
            }));

            return this.sendResponse(200, "Quick replies retrieved", formattedQuickReplies);

        } catch (error) {
            console.error('[QUICK_REPLY] Index error:', error);
            return this.sendError(error.message || "Failed to get quick replies", {}, 500);
        }
    }

    /**
     * Create a quick reply
     * POST /api/admin/quick-replies
     */
    async store({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const { title, message, category, icon, sort_order, is_active } = request.body;

            if (!title || !message) {
                return this.sendError("Title and message are required", {}, 400);
            }

            const db = require("../../Database");
            const quickReply = await db.QuickReply.create({
                title,
                message,
                category: category || null,
                icon: icon || null,
                sort_order: sort_order || 0,
                is_active: is_active !== false
            });

            return this.sendResponse(201, "Quick reply created successfully", {
                id: quickReply.id,
                title: quickReply.title,
                message: quickReply.message,
                category: quickReply.category,
                icon: quickReply.icon,
                sort_order: quickReply.sort_order,
                is_active: quickReply.is_active,
                created_at: quickReply.created_at
            });

        } catch (error) {
            console.error('[QUICK_REPLY] Store error:', error);
            return this.sendError(error.message || "Failed to create quick reply", {}, 500);
        }
    }

    /**
     * Get a quick reply
     * GET /api/admin/quick-replies/:id
     */
    async show({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const db = require("../../Database");
            const quickReply = await db.QuickReply.findByPk(request.params.id);

            if (!quickReply) {
                return this.sendError("Quick reply not found", {}, 404);
            }

            return this.sendResponse(200, "Quick reply retrieved", {
                id: quickReply.id,
                title: quickReply.title,
                message: quickReply.message,
                category: quickReply.category,
                icon: quickReply.icon,
                sort_order: quickReply.sort_order,
                is_active: quickReply.is_active,
                created_at: quickReply.created_at
            });

        } catch (error) {
            console.error('[QUICK_REPLY] Show error:', error);
            return this.sendError(error.message || "Failed to get quick reply", {}, 500);
        }
    }

    /**
     * Update a quick reply
     * PUT /api/admin/quick-replies/:id
     */
    async update({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const db = require("../../Database");
            const quickReply = await db.QuickReply.findByPk(request.params.id);

            if (!quickReply) {
                return this.sendError("Quick reply not found", {}, 404);
            }

            const { title, message, category, icon, sort_order, is_active } = request.body;

            await quickReply.update({
                title: title !== undefined ? title : quickReply.title,
                message: message !== undefined ? message : quickReply.message,
                category: category !== undefined ? category : quickReply.category,
                icon: icon !== undefined ? icon : quickReply.icon,
                sort_order: sort_order !== undefined ? sort_order : quickReply.sort_order,
                is_active: is_active !== undefined ? is_active : quickReply.is_active
            });

            return this.sendResponse(200, "Quick reply updated successfully", {
                id: quickReply.id,
                title: quickReply.title,
                message: quickReply.message,
                category: quickReply.category,
                icon: quickReply.icon,
                sort_order: quickReply.sort_order,
                is_active: quickReply.is_active,
                created_at: quickReply.created_at
            });

        } catch (error) {
            console.error('[QUICK_REPLY] Update error:', error);
            return this.sendError(error.message || "Failed to update quick reply", {}, 500);
        }
    }

    /**
     * Delete a quick reply
     * DELETE /api/admin/quick-replies/:id
     */
    async destroy({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const db = require("../../Database");
            const quickReply = await db.QuickReply.findByPk(request.params.id);

            if (!quickReply) {
                return this.sendError("Quick reply not found", {}, 404);
            }

            await quickReply.destroy();

            return this.sendResponse(200, "Quick reply deleted successfully", {});

        } catch (error) {
            console.error('[QUICK_REPLY] Destroy error:', error);
            return this.sendError(error.message || "Failed to delete quick reply", {}, 500);
        }
    }
}

module.exports = QuickReplyController;
