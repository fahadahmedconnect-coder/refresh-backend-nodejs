/**
 * AI Chat Controller
 * User-facing endpoint for AI support chatbot
 */
const { validateAll } = require("../../Helper");
const RAGService = require("../../Services/RAGService");
const { ai_chat_logs, sequelize } = require("../../Database");
const { Op } = require("sequelize");

class AiChatController {
    constructor() {
        this.dailyLimit = 300;
    }

    /**
     * Chat with AI
     * POST /api/user/ai-chat
     * Body: { question: "How do I..." }
     */
    async chat({ request, response }) {
        const startTime = Date.now();

        try {
            // Validate request
            const validator = await validateAll(request.body, {
                question: "required|string|min:3|max:1000"
            });

            if (validator.fails()) {
                return response.status(400).json({
                    status: false,
                    message: "Validation failed",
                    errors: validator.errors.all()
                });
            }

            const userId = request.user.id;
            const question = request.body.question.trim();

            // Check rate limit
            const limitCheck = await this.checkRateLimit(userId);
            if (!limitCheck.allowed) {
                return response.status(429).json({
                    status: false,
                    message: `Daily limit reached. You've used ${limitCheck.used}/${this.dailyLimit} questions today.`,
                    data: {
                        limit: this.dailyLimit,
                        used: limitCheck.used,
                        remaining: 0,
                        resetsAt: limitCheck.resetsAt
                    }
                });
            }

            console.log(`[AI CHAT] User ${userId} asked: ${question.substring(0, 50)}...`);

            // Get answer from RAG
            const rag = RAGService.instance();
            const result = await rag.answerQuestion(question);

            const responseTimeMs = Date.now() - startTime;

            // Log the chat
            await ai_chat_logs.create({
                user_id: userId,
                question: question,
                answer: result.answer,
                sources: result.sources,
                tokens_used: result.tokensUsed,
                response_time_ms: responseTimeMs,
                status: result.hasResults ? 'success' : 'no_results',
                ip_address: request.ip || request.headers['x-forwarded-for']
            });

            return response.status(200).json({
                status: true,
                message: "Success",
                data: {
                    answer: result.answer,
                    sources: result.sources,
                    remaining_questions: this.dailyLimit - limitCheck.used - 1
                }
            });

        } catch (error) {
            console.error("[AI CHAT] Error:", error);

            // Log error
            try {
                await ai_chat_logs.create({
                    user_id: request.user?.id,
                    question: request.body?.question || '',
                    answer: null,
                    status: 'error',
                    error_message: error.message,
                    response_time_ms: Date.now() - startTime,
                    ip_address: request.ip || request.headers['x-forwarded-for']
                });
            } catch (logError) {
                console.error("[AI CHAT] Failed to log error:", logError);
            }

            return response.status(500).json({
                status: false,
                message: "Sorry, I'm having trouble processing your question. Please try again or contact support.",
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    /**
     * Check user's daily rate limit
     * @param {number} userId
     * @returns {Promise<{allowed: boolean, used: number, resetsAt: Date}>}
     */
    async checkRateLimit(userId) {
        // Get start of today (UTC)
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

        // Count today's questions
        const usedToday = await ai_chat_logs.count({
            where: {
                user_id: userId,
                createdAt: {
                    [Op.gte]: today,
                    [Op.lt]: tomorrow
                }
            }
        });

        return {
            allowed: usedToday < this.dailyLimit,
            used: usedToday,
            resetsAt: tomorrow
        };
    }

    /**
     * Get remaining question limit
     * GET /api/user/ai-chat/limit
     */
    async getLimit({ request, response }) {
        try {
            const userId = request.user.id;
            const limitCheck = await this.checkRateLimit(userId);

            return response.status(200).json({
                status: true,
                data: {
                    limit: this.dailyLimit,
                    used: limitCheck.used,
                    remaining: Math.max(0, this.dailyLimit - limitCheck.used),
                    resetsAt: limitCheck.resetsAt
                }
            });
        } catch (error) {
            console.error("[AI CHAT] Get limit error:", error);
            return response.status(500).json({
                status: false,
                message: "Error fetching limit"
            });
        }
    }
}

module.exports = AiChatController;
