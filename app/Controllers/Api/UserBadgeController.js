const RestController = require("../RestController");
const UserBadge = require("../../Models/UserBadge");

class UserBadgeController extends RestController {
    constructor() {
        super('UserBadge');
        this.resource = "UserBadge";
    }

    /**
     * Get user's badges summary
     */
    async getSummary({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const userId = request.user?.id;
            if (!userId) {
                return this.sendError("User not authenticated", {}, 401);
            }

            const summary = await UserBadge.instance().getUserBadgesSummary(userId);
            return this.sendResponse(200, "Badges summary retrieved successfully", summary);
        } catch (err) {
            console.log(err);
            return this.sendError(err.message, {}, 400);
        }
    }

    /**
     * Award a badge to user (admin only)
     */
    async awardBadge({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const { user_id, badge_id } = request.body;
            if (!user_id || !badge_id) {
                return this.sendError("user_id and badge_id are required", {}, 400);
            }

            const userBadge = await UserBadge.instance().awardBadge(user_id, badge_id);
            return this.sendResponse(200, "Badge awarded successfully", userBadge);
        } catch (err) {
            console.log(err);
            return this.sendError(err.message, {}, 400);
        }
    }
}

module.exports = UserBadgeController;
