/**
 * AI Document Controller (Admin)
 * Manage PDF documents for AI chatbot
 */
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const RAGService = require("../../Services/RAGService");
const { ai_documents, ai_embeddings } = require("../../Database");

class AiDocumentController {
    constructor() {
        this.uploadDir = path.join(process.cwd(), 'public', 'ai-docs');
        this.ensureUploadDir();
    }

    /**
     * Ensure upload directory exists
     */
    ensureUploadDir() {
        if (!fs.existsSync(this.uploadDir)) {
            fs.mkdirSync(this.uploadDir, { recursive: true });
        }
    }

    /**
     * List all documents
     * GET /api/admin/ai-docs
     * Query params: page, limit, search (all optional)
     */
    async index({ request, response }) {
        try {
            const { Op } = require('sequelize');
            const search = request.query.search;
            const page = parseInt(request.query.page) || 1;
            const limit = parseInt(request.query.limit) || 10;
            const offset = (page - 1) * limit;

            const where = { deletedAt: null };

            // Add search filter if provided
            if (search && search.trim()) {
                where.original_name = { [Op.like]: `%${search.trim()}%` };
            }

            const { count, rows: documents } = await ai_documents.findAndCountAll({
                where,
                order: [['createdAt', 'DESC']],
                attributes: [
                    'id', 'filename', 'original_name', 'file_size',
                    'page_count', 'chunk_count', 'status', 'error_message',
                    'indexed_at', 'createdAt'
                ],
                limit,
                offset
            });

            const totalPages = Math.ceil(count / limit);

            return response.status(200).json({
                status: true,
                data: documents,
                pagination: {
                    page,
                    limit,
                    total: count,
                    total_pages: totalPages
                }
            });
        } catch (error) {
            console.error("[AI DOCS] List error:", error);
            return response.status(500).json({
                status: false,
                message: "Error fetching documents"
            });
        }
    }

    /**
     * Upload and index a document
     * POST /api/admin/ai-docs
     * Body: multipart/form-data with 'file' field
     */
    async store({ request, response }) {
        try {
            // Check if file exists
            if (!request.files || !request.files.length) {
                return response.status(400).json({
                    status: false,
                    message: "No file uploaded. Please upload a PDF file."
                });
            }

            const file = request.files[0];

            // Validate file type
            if (file.mimetype !== 'application/pdf') {
                return response.status(400).json({
                    status: false,
                    message: "Only PDF files are allowed"
                });
            }

            // Validate file size (max 20MB)
            const maxSize = 20 * 1024 * 1024;
            if (file.size > maxSize) {
                return response.status(400).json({
                    status: false,
                    message: "File size exceeds 20MB limit"
                });
            }

            // Generate unique filename
            const ext = path.extname(file.originalname);
            const filename = `${uuidv4()}${ext}`;
            const filePath = path.join(this.uploadDir, filename);

            // Save file
            fs.writeFileSync(filePath, file.buffer);

            // Create document record
            const document = await ai_documents.create({
                filename: filename,
                original_name: file.originalname,
                file_path: filePath,
                file_size: file.size,
                mime_type: file.mimetype,
                status: 'processing',
                uploaded_by: request.user?.id
            });

            console.log(`[AI DOCS] Uploaded: ${file.originalname} (ID: ${document.id})`);

            // Index document in background
            this.indexDocumentAsync(document);

            return response.status(200).json({
                status: true,
                message: "Document uploaded. Indexing in progress...",
                data: {
                    id: document.id,
                    filename: document.original_name,
                    status: 'processing'
                }
            });

        } catch (error) {
            console.error("[AI DOCS] Upload error:", error);
            return response.status(500).json({
                status: false,
                message: "Error uploading document",
                error: error.message
            });
        }
    }

    /**
     * Index document asynchronously
     */
    async indexDocumentAsync(document) {
        try {
            const rag = RAGService.instance();

            // Extract and index
            const chunkCount = await rag.indexDocument(document);

            // Get page count from extraction
            const { pageCount } = await rag.extractTextFromPDF(document.file_path);

            // Update document status
            await ai_documents.update({
                status: 'indexed',
                page_count: pageCount,
                chunk_count: chunkCount,
                indexed_at: new Date()
            }, {
                where: { id: document.id }
            });

            console.log(`[AI DOCS] Indexed: ${document.original_name} (${chunkCount} chunks)`);

        } catch (error) {
            console.error(`[AI DOCS] Indexing failed for ${document.id}:`, error);

            await ai_documents.update({
                status: 'failed',
                error_message: error.message
            }, {
                where: { id: document.id }
            });
        }
    }

    /**
     * Get document details
     * GET /api/admin/ai-docs/:id
     */
    async show({ request, response }) {
        try {
            const document = await ai_documents.findOne({
                where: { id: request.params.id, deletedAt: null }
            });

            if (!document) {
                return response.status(404).json({
                    status: false,
                    message: "Document not found"
                });
            }

            // Get chunk count
            const chunkCount = await ai_embeddings.count({
                where: { document_id: document.id }
            });

            return response.status(200).json({
                status: true,
                data: {
                    ...document.toJSON(),
                    chunk_count: chunkCount
                }
            });
        } catch (error) {
            console.error("[AI DOCS] Show error:", error);
            return response.status(500).json({
                status: false,
                message: "Error fetching document"
            });
        }
    }

    /**
     * Delete a document
     * DELETE /api/admin/ai-docs/:id
     */
    async destroy({ request, response }) {
        try {
            const document = await ai_documents.findOne({
                where: { id: request.params.id, deletedAt: null }
            });

            if (!document) {
                return response.status(404).json({
                    status: false,
                    message: "Document not found"
                });
            }

            // Delete embeddings
            const rag = RAGService.instance();
            await rag.deleteDocumentEmbeddings(document.id);

            // Delete file from disk
            if (fs.existsSync(document.file_path)) {
                fs.unlinkSync(document.file_path);
            }

            // Soft delete document
            await ai_documents.update({
                deletedAt: new Date()
            }, {
                where: { id: document.id }
            });

            console.log(`[AI DOCS] Deleted: ${document.original_name}`);

            return response.status(200).json({
                status: true,
                message: "Document deleted successfully"
            });

        } catch (error) {
            console.error("[AI DOCS] Delete error:", error);
            return response.status(500).json({
                status: false,
                message: "Error deleting document"
            });
        }
    }

    /**
     * Reindex a specific document
     * POST /api/admin/ai-docs/:id/reindex
     */
    async reindex({ request, response }) {
        try {
            const document = await ai_documents.findOne({
                where: { id: request.params.id, deletedAt: null }
            });

            if (!document) {
                return response.status(404).json({
                    status: false,
                    message: "Document not found"
                });
            }

            // Check file exists
            if (!fs.existsSync(document.file_path)) {
                return response.status(400).json({
                    status: false,
                    message: "Document file not found on server"
                });
            }

            // Delete existing embeddings
            const rag = RAGService.instance();
            await rag.deleteDocumentEmbeddings(document.id);

            // Update status
            await ai_documents.update({
                status: 'processing',
                error_message: null
            }, {
                where: { id: document.id }
            });

            // Reindex in background
            this.indexDocumentAsync(document);

            return response.status(200).json({
                status: true,
                message: "Reindexing started"
            });

        } catch (error) {
            console.error("[AI DOCS] Reindex error:", error);
            return response.status(500).json({
                status: false,
                message: "Error reindexing document"
            });
        }
    }

    /**
     * Create text-based document (no PDF upload)
     * POST /api/admin/ai-docs/text
     * Body: { title: "FAQ", content: "..." }
     */
    async storeText({ request, response }) {
        try {
            const { title, content } = request.body;

            // Validate
            if (!title || !title.trim()) {
                return response.status(400).json({
                    status: false,
                    message: "Title is required"
                });
            }

            if (!content || content.trim().length < 50) {
                return response.status(400).json({
                    status: false,
                    message: "Content must be at least 50 characters"
                });
            }

            // Create document record
            const document = await ai_documents.create({
                filename: null,
                original_name: title.trim(),
                file_path: null,
                file_size: Buffer.byteLength(content, 'utf8'),
                mime_type: 'text/plain',
                doc_type: 'text',
                text_content: content.trim(),
                status: 'processing',
                uploaded_by: request.user?.id
            });

            console.log(`[AI DOCS] Text document created: ${title} (ID: ${document.id})`);

            // Index document in background
            this.indexTextDocumentAsync(document);

            return response.status(200).json({
                status: true,
                message: "Text document created. Indexing in progress...",
                data: {
                    id: document.id,
                    title: document.original_name,
                    status: 'processing'
                }
            });

        } catch (error) {
            console.error("[AI DOCS] Text upload error:", error);
            return response.status(500).json({
                status: false,
                message: "Error creating text document",
                error: error.message
            });
        }
    }

    /**
     * Update text-based document
     * PATCH /api/admin/ai-docs/:id/text
     * Body: { title?: "New Title", content?: "New content..." }
     */
    async updateText({ request, response }) {
        try {
            const document = await ai_documents.findOne({
                where: { id: request.params.id, doc_type: 'text', deletedAt: null }
            });

            if (!document) {
                return response.status(404).json({
                    status: false,
                    message: "Text document not found"
                });
            }

            const { title, content } = request.body;

            // Update fields
            const updates = {};
            if (title && title.trim()) {
                updates.original_name = title.trim();
            }
            if (content && content.trim().length >= 50) {
                updates.text_content = content.trim();
                updates.file_size = Buffer.byteLength(content, 'utf8');
                updates.status = 'processing'; // Will reindex
            }

            if (Object.keys(updates).length === 0) {
                return response.status(400).json({
                    status: false,
                    message: "No valid updates provided"
                });
            }

            await ai_documents.update(updates, {
                where: { id: document.id }
            });

            // If content changed, reindex
            if (updates.text_content) {
                const rag = RAGService.instance();
                await rag.deleteDocumentEmbeddings(document.id);

                // Refresh document
                const updatedDoc = await ai_documents.findByPk(document.id);
                this.indexTextDocumentAsync(updatedDoc);
            }

            return response.status(200).json({
                status: true,
                message: updates.text_content ? "Document updated. Reindexing..." : "Document updated",
                data: { id: document.id }
            });

        } catch (error) {
            console.error("[AI DOCS] Update text error:", error);
            return response.status(500).json({
                status: false,
                message: "Error updating document"
            });
        }
    }

    /**
     * Index text document asynchronously
     */
    async indexTextDocumentAsync(document) {
        try {
            const rag = RAGService.instance();

            // Chunk the text content directly
            const chunks = rag.chunkText(document.text_content);
            console.log(`[AI DOCS] Created ${chunks.length} chunks from text`);

            // Index chunks
            const chunkCount = await rag.indexChunks(document.id, chunks);

            // Update document status
            await ai_documents.update({
                status: 'indexed',
                chunk_count: chunkCount,
                indexed_at: new Date()
            }, {
                where: { id: document.id }
            });

            console.log(`[AI DOCS] Indexed text: ${document.original_name} (${chunkCount} chunks)`);

        } catch (error) {
            console.error(`[AI DOCS] Text indexing failed for ${document.id}:`, error);

            await ai_documents.update({
                status: 'failed',
                error_message: error.message
            }, {
                where: { id: document.id }
            });
        }
    }

    /**
     * Reindex all documents
     * POST /api/admin/ai-docs/reindex-all
     */
    async reindexAll({ request, response }) {
        try {
            const documents = await ai_documents.findAll({
                where: { deletedAt: null }
            });

            if (documents.length === 0) {
                return response.status(200).json({
                    status: true,
                    message: "No documents to reindex"
                });
            }

            // Delete all embeddings
            await ai_embeddings.destroy({
                where: {},
                truncate: true
            });

            // Update all to processing
            await ai_documents.update({
                status: 'processing',
                error_message: null
            }, {
                where: { deletedAt: null }
            });

            // Reindex each document
            for (const doc of documents) {
                this.indexDocumentAsync(doc);
            }

            return response.status(200).json({
                status: true,
                message: `Reindexing ${documents.length} documents...`
            });

        } catch (error) {
            console.error("[AI DOCS] Reindex all error:", error);
            return response.status(500).json({
                status: false,
                message: "Error reindexing documents"
            });
        }
    }
}

module.exports = AiDocumentController;
