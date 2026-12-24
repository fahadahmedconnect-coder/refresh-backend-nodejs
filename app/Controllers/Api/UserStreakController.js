const RestController = require("../RestController");
const UserStreak = require("../../Models/UserStreak");

class UserStreakController extends RestController {
    constructor() {
        super('UserStreak');
        this.resource = "UserStreak";
    }

    /**
     * Get user's streak summary with all streaks and progress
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

            const summary = await UserStreak.instance().getUserStreakSummary(userId);
            return this.sendResponse(200, "Streak summary retrieved successfully", summary);
        } catch (err) {
            console.log(err);
            return this.sendError(err.message, {}, 400);
        }
    }

    /**
     * Update streak progress (called when user completes an activity)
     */
    async updateProgress({ request, response }) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const userId = request.user?.id;
            if (!userId) {
                return this.sendError("User not authenticated", {}, 401);
            }

            const { streak_id, increment_by = 1 } = request.body;
            if (!streak_id) {
                return this.sendError("streak_id is required", {}, 400);
            }

            const userStreak = await UserStreak.instance().updateStreakProgress(
                request,
                userId,
                streak_id,
                increment_by
            );

            return this.sendResponse(200, "Streak progress updated", userStreak);
        } catch (err) {
            console.log(err);
            return this.sendError(err.message, {}, 400);
        }
    }
}

module.exports = UserStreakController;
