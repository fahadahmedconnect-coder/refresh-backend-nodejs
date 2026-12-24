/**
 * OpenAI Service
 * Handles embeddings and chat completions
 */
const OpenAI = require('openai');

class OpenAIService {
    constructor() {
        this.client = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });
        this.embeddingModel = 'text-embedding-3-small';
        this.chatModel = process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini';
    }

    static instance() {
        return new OpenAIService();
    }

    /**
     * Create embedding for a single text
     * @param {string} text - Text to embed
     * @returns {Promise<number[]>} - 1536-dimensional vector
     */
    async createEmbedding(text) {
        try {
            console.log('[OPENAI] Creating embedding for text length:', text.length);
            const response = await this.client.embeddings.create({
                model: this.embeddingModel,
                input: text,
                encoding_format: 'float'
            });
            console.log('[OPENAI] Embedding created successfully');
            return response.data[0].embedding;
        } catch (error) {
            console.error('[OPENAI] Embedding error:', error.message);
            console.error('[OPENAI] Error status:', error.status, 'Code:', error.code);
            throw error;
        }
    }

    /**
     * Create embeddings for multiple texts (batch)
     * @param {string[]} texts - Array of texts to embed
     * @returns {Promise<number[][]>} - Array of embeddings
     */
    async createEmbeddings(texts) {
        try {
            const response = await this.client.embeddings.create({
                model: this.embeddingModel,
                input: texts,
                encoding_format: 'float'
            });
            return response.data.map(item => item.embedding);
        } catch (error) {
            console.error('[OPENAI] Batch embedding error:', error.message);
            throw error;
        }
    }

    /**
     * Generate chat completion with context
     * @param {string} question - User's question
     * @param {string[]} contextChunks - Relevant document chunks
     * @param {object} options - Additional options
     * @returns {Promise<object>} - { answer, tokensUsed }
     */
    async generateAnswer(question, contextChunks, options = {}) {
        try {
            console.log('[OPENAI] Generating answer with', contextChunks.length, 'context chunks');
            const systemPrompt = this.buildSystemPrompt(contextChunks);

            const response = await this.client.chat.completions.create({
                model: this.chatModel,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: question }
                ],
                temperature: 0.3,
                max_tokens: options.maxTokens || 500
            });

            const answer = response.choices[0].message.content;
            const tokensUsed = response.usage?.total_tokens || 0;

            console.log('[OPENAI] Answer generated, tokens used:', tokensUsed);
            return { answer, tokensUsed };
        } catch (error) {
            console.error('[OPENAI] Chat completion error:', error.message);
            console.error('[OPENAI] Error status:', error.status, 'Code:', error.code);
            throw error;
        }
    }

    /**
     * Build system prompt with context and guardrails
     */
    buildSystemPrompt(contextChunks) {
        const context = contextChunks.join('\n\n---\n\n');

        return `You are a friendly and helpful AI support assistant for a medical spa and skincare clinic.

## Your Role
- Answer questions based ONLY on the provided context documents
- Be warm, professional, and helpful
- If the answer is not in the context, politely say you don't have that information and suggest contacting support

## Important Guidelines
- NEVER make up information not in the context
- For medical/treatment questions, always add: "Please consult with our medical team for personalized advice."
- Keep answers concise but complete
- If asked about pricing, appointments, or personal account info, redirect to support

## Contact Support
If you cannot answer, direct users to:
- Email: support@example.com
- Phone: (555) 123-4567

## Context Documents
${context}

---

Answer the user's question based on the above context. If the information is not available, be honest and suggest contacting support.`;
    }

    /**
     * Generate personalized welcome message
     * @param {string} userName - User's first name
     * @returns {Promise<string>} - Welcome message
     */
    async generateWelcome(userName) {
        try {
            const response = await this.client.chat.completions.create({
                model: this.chatModel,
                messages: [
                    {
                        role: 'system',
                        content: `You are a friendly AI support assistant for a medical spa and skincare clinic called "Refresh".
Generate a warm, personalized welcome message for the user. Keep it:
- Short (2-3 sentences max)
- Professional but friendly
- Include that you can help with bookings, billing, treatments, and general questions
- Use one emoji (wave or smile)
- End with asking how you can help today`
                    },
                    {
                        role: 'user',
                        content: `Generate a welcome message for: ${userName}`
                    }
                ],
                temperature: 0.7,
                max_tokens: 100
            });

            return response.choices[0].message.content;
        } catch (error) {
            console.error('[OPENAI] Welcome generation error:', error.message);
            return null; // Will fall back to default message
        }
    }

    /**
     * Calculate cosine similarity between two vectors
     */
    static cosineSimilarity(vecA, vecB) {
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        for (let i = 0; i < vecA.length; i++) {
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }

        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }
}

module.exports = OpenAIService;
