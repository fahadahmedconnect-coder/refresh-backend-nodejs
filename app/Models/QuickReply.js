const RestModel = require("./RestModel");

class QuickReply extends RestModel {
    getTable() {
        return "QuickReply";
    }

    getFields() {
        return ["id", "title", "message", "category", "icon", "sort_order", "is_active", "created_at", "updated_at"];
    }

    showColumns() {
        return ["id", "title", "message", "category", "icon", "sort_order", "is_active", "created_at"];
    }

    softdelete() {
        return false;
    }

    /**
     * Get active quick replies for welcome screen
     */
    async getActiveQuickReplies() {
        const db = require("../Database");

        const quickReplies = await db.QuickReply.findAll({
            where: { is_active: true },
            order: [['sort_order', 'ASC'], ['id', 'ASC']]
        });

        return quickReplies;
    }

    /**
     * Get quick reply by ID
     */
    async getById(id) {
        const db = require("../Database");
        return await db.QuickReply.findByPk(id);
    }
}

module.exports = QuickReply;
