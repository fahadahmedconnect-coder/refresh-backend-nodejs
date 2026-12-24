/**
 * RAG Service
 * Handles PDF parsing, chunking, indexing, and hybrid search
 */
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const OpenAIService = require('./OpenAIService');

class RAGService {
    constructor() {
        this.chunkSize = 500; // tokens (approx 4 chars per token)
        this.chunkOverlap = 50; // overlap tokens
        this.topK = 5; // top results to return
    }

    static instance() {
        return new RAGService();
    }

    /**
     * Extract text from PDF file
     * @param {string} filePath - Path to PDF file
     * @returns {Promise<{text: string, pageCount: number}>}
     */
    async extractTextFromPDF(filePath) {
        try {
            const dataBuffer = fs.readFileSync(filePath);
            const data = await pdfParse(dataBuffer);

            return {
                text: data.text,
                pageCount: data.numpages
            };
        } catch (error) {
            console.error('[RAG] PDF extraction error:', error.message);
            throw new Error(`Failed to extract text from PDF: ${error.message}`);
        }
    }

    /**
     * Smart chunking with overlap
     * Splits by paragraphs/sections, respects sentence boundaries
     * @param {string} text - Full document text
     * @returns {string[]} - Array of chunks
     */
    chunkText(text) {
        const chunks = [];
        const charSize = this.chunkSize * 4; // ~4 chars per token
        const charOverlap = this.chunkOverlap * 4;

        // Clean text
        text = text.replace(/\s+/g, ' ').trim();

        // Split into paragraphs first
        const paragraphs = text.split(/\n\n+/);

        let currentChunk = '';

        for (const paragraph of paragraphs) {
            // If adding this paragraph exceeds chunk size
            if ((currentChunk + ' ' + paragraph).length > charSize) {
                if (currentChunk) {
                    chunks.push(currentChunk.trim());
                }

                // If paragraph itself is too long, split by sentences
                if (paragraph.length > charSize) {
                    const sentences = paragraph.match(/[^.!?]+[.!?]+/g) || [paragraph];
                    currentChunk = '';

                    for (const sentence of sentences) {
                        if ((currentChunk + ' ' + sentence).length > charSize) {
                            if (currentChunk) {
                                chunks.push(currentChunk.trim());
                                // Add overlap from end of previous chunk
                                const overlap = currentChunk.slice(-charOverlap);
                                currentChunk = overlap + ' ' + sentence;
                            } else {
                                currentChunk = sentence;
                            }
                        } else {
                            currentChunk += ' ' + sentence;
                        }
                    }
                } else {
                    // Add overlap from previous chunk
                    const overlap = currentChunk.slice(-charOverlap);
                    currentChunk = overlap + ' ' + paragraph;
                }
            } else {
                currentChunk += ' ' + paragraph;
            }
        }

        // Don't forget last chunk
        if (currentChunk.trim()) {
            chunks.push(currentChunk.trim());
        }

        return chunks;
    }

    /**
     * Extract keywords from text for hybrid search
     * @param {string} text - Chunk text
     * @returns {string} - Space-separated keywords
     */
    extractKeywords(text) {
        // Simple keyword extraction - remove common words
        const stopWords = new Set([
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
            'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
            'could', 'should', 'may', 'might', 'must', 'shall', 'can', 'this',
            'that', 'these', 'those', 'it', 'its', 'as', 'if', 'then', 'than',
            'so', 'such', 'no', 'not', 'only', 'own', 'same', 'too', 'very',
            'just', 'also', 'now', 'here', 'there', 'when', 'where', 'why', 'how',
            'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some',
            'any', 'our', 'your', 'their', 'what', 'which', 'who', 'whom'
        ]);

        const words = text.toLowerCase()
            .replace(/[^a-z0-9\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 2 && !stopWords.has(word));

        // Get unique words
        const unique = [...new Set(words)];
        return unique.slice(0, 50).join(' '); // Limit to 50 keywords
    }

    /**
     * Index a document - extract text, chunk, embed, store
     * @param {object} document - AiDocument record
     * @returns {Promise<number>} - Number of chunks created
     */
    async indexDocument(document) {
        const { ai_embeddings } = require('../Database');
        const openai = OpenAIService.instance();

        console.log(`[RAG] Indexing document: ${document.original_name}`);

        // Extract text from PDF
        const { text, pageCount } = await this.extractTextFromPDF(document.file_path);

        if (!text || text.trim().length < 50) {
            throw new Error('Document contains insufficient text');
        }

        // Chunk the text
        const chunks = this.chunkText(text);
        console.log(`[RAG] Created ${chunks.length} chunks`);

        // Create embeddings in batches of 20
        const batchSize = 20;
        let chunkCount = 0;

        for (let i = 0; i < chunks.length; i += batchSize) {
            const batch = chunks.slice(i, i + batchSize);

            // Get embeddings for batch
            const embeddings = await openai.createEmbeddings(batch);

            // Store each chunk with embedding
            for (let j = 0; j < batch.length; j++) {
                const chunkText = batch[j];
                const embedding = embeddings[j];
                const keywords = this.extractKeywords(chunkText);

                await ai_embeddings.create({
                    document_id: document.id,
                    chunk_index: i + j,
                    chunk_text: chunkText,
                    chunk_tokens: Math.ceil(chunkText.length / 4),
                    embedding: embedding,
                    keywords: keywords,
                    metadata: { pageCount }
                });

                chunkCount++;
            }

            console.log(`[RAG] Indexed ${Math.min(i + batchSize, chunks.length)}/${chunks.length} chunks`);
        }

        return chunkCount;
    }

    /**
     * Delete all embeddings for a document
     * @param {number} documentId - Document ID
     */
    async deleteDocumentEmbeddings(documentId) {
        const { ai_embeddings } = require('../Database');
        await ai_embeddings.destroy({
            where: { document_id: documentId }
        });
    }

    /**
     * Index pre-chunked text (for text-based documents)
     * @param {number} documentId - Document ID
     * @param {string[]} chunks - Array of text chunks
     * @returns {Promise<number>} - Number of chunks indexed
     */
    async indexChunks(documentId, chunks) {
        const { ai_embeddings } = require('../Database');
        const openai = OpenAIService.instance();

        console.log(`[RAG] Indexing ${chunks.length} chunks for document ${documentId}`);

        const batchSize = 20;
        let chunkCount = 0;

        for (let i = 0; i < chunks.length; i += batchSize) {
            const batch = chunks.slice(i, i + batchSize);

            // Get embeddings for batch
            const embeddings = await openai.createEmbeddings(batch);

            // Store each chunk with embedding
            for (let j = 0; j < batch.length; j++) {
                const chunkText = batch[j];
                const embedding = embeddings[j];
                const keywords = this.extractKeywords(chunkText);

                await ai_embeddings.create({
                    document_id: documentId,
                    chunk_index: i + j,
                    chunk_text: chunkText,
                    chunk_tokens: Math.ceil(chunkText.length / 4),
                    embedding: embedding,
                    keywords: keywords,
                    metadata: {}
                });

                chunkCount++;
            }

            console.log(`[RAG] Indexed ${Math.min(i + batchSize, chunks.length)}/${chunks.length} chunks`);
        }

        return chunkCount;
    }

    /**
     * Hybrid search - combines vector similarity + keyword matching
     * @param {string} question - User's question
     * @returns {Promise<object[]>} - Top matching chunks with scores
     */
    async search(question) {
        const { ai_embeddings, ai_documents } = require('../Database');
        const { Op } = require('sequelize');
        const openai = OpenAIService.instance();

        console.log(`[RAG] Searching for: ${question}`);

        // Get question embedding
        const questionEmbedding = await openai.createEmbedding(question);

        // Extract keywords from question
        const questionKeywords = this.extractKeywords(question).split(' ');

        // Get all embeddings (for small scale, load all; for large scale, use vector DB)
        const allEmbeddings = await ai_embeddings.findAll({
            include: [{
                model: ai_documents,
                as: 'document',
                where: { status: 'indexed', deletedAt: null },
                attributes: ['id', 'original_name']
            }],
            raw: true,
            nest: true
        });

        if (allEmbeddings.length === 0) {
            console.log('[RAG] No indexed documents found');
            return [];
        }

        // Calculate scores for each chunk
        const scored = allEmbeddings.map(chunk => {
            // Vector similarity (cosine)
            const vectorScore = OpenAIService.cosineSimilarity(
                questionEmbedding,
                chunk.embedding
            );

            // Keyword match score
            const chunkKeywords = (chunk.keywords || '').toLowerCase().split(' ');
            const keywordMatches = questionKeywords.filter(kw =>
                chunkKeywords.some(ck => ck.includes(kw) || kw.includes(ck))
            ).length;
            const keywordScore = keywordMatches / Math.max(questionKeywords.length, 1);

            // Combined score (70% vector, 30% keyword)
            const combinedScore = (vectorScore * 0.7) + (keywordScore * 0.3);

            return {
                id: chunk.id,
                document_id: chunk.document_id,
                document_name: chunk.document?.original_name,
                chunk_index: chunk.chunk_index,
                chunk_text: chunk.chunk_text,
                vectorScore,
                keywordScore,
                combinedScore
            };
        });

        // Sort by combined score and return top K
        scored.sort((a, b) => b.combinedScore - a.combinedScore);
        const topResults = scored.slice(0, this.topK);

        console.log(`[RAG] Found ${topResults.length} chunks. Top scores:`,
            topResults.slice(0, 3).map(r => ({
                score: r.combinedScore.toFixed(3),
                vectorScore: r.vectorScore.toFixed(3),
                keywordScore: r.keywordScore.toFixed(3),
                preview: r.chunk_text.substring(0, 50) + '...'
            }))
        );
        return topResults;
    }

    /**
     * Answer a question using RAG
     * @param {string} question - User's question
     * @returns {Promise<object>} - { answer, sources, tokensUsed, hasResults }
     */
    async answerQuestion(question) {
        const openai = OpenAIService.instance();

        // Search for relevant chunks
        const results = await this.search(question);

        if (results.length === 0 || results[0].combinedScore < 0.3) {
            // No relevant results found
            console.log('[RAG] No relevant results. Results count:', results.length);
            if (results.length > 0) {
                console.log('[RAG] Top score was:', results[0].combinedScore, '(threshold: 0.3)');
            }
            return {
                answer: "I don't have specific information about that in my knowledge base. Could you try rephrasing your question? Or if you'd like, I can create a support ticket for our team to assist you personally.",
                sources: [],
                tokensUsed: 0,
                hasResults: false
            };
        }

        // Extract context chunks
        const contextChunks = results
            .filter(r => r.combinedScore > 0.3)
            .map(r => r.chunk_text);

        // Generate answer
        const { answer, tokensUsed } = await openai.generateAnswer(question, contextChunks);

        // Build sources
        const sources = results
            .filter(r => r.combinedScore > 0.3)
            .map(r => ({
                document_id: r.document_id,
                document_name: r.document_name,
                relevance: Math.round(r.combinedScore * 100)
            }));

        // Remove duplicate documents
        const uniqueSources = sources.filter((s, i, arr) =>
            arr.findIndex(x => x.document_id === s.document_id) === i
        );

        return {
            answer,
            sources: uniqueSources,
            tokensUsed,
            hasResults: true
        };
    }
}

module.exports = RAGService;
