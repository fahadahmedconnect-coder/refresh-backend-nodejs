module.exports = (sequelize, DataTypes) => {
    const AiDocument = sequelize.define("ai_documents", {
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        filename: {
            type: DataTypes.STRING(255),
            allowNull: true,
            comment: 'Stored filename (UUID) - null for text docs'
        },
        original_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
            comment: 'Original uploaded filename or title'
        },
        file_path: {
            type: DataTypes.STRING(500),
            allowNull: true,
            comment: 'File path - null for text docs'
        },
        file_size: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
            comment: 'File size in bytes'
        },
        mime_type: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        doc_type: {
            type: DataTypes.ENUM('pdf', 'text'),
            defaultValue: 'pdf',
            comment: 'Document source type'
        },
        text_content: {
            type: DataTypes.TEXT('long'),
            allowNull: true,
            comment: 'Direct text content (for text type docs)'
        },
        page_count: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true
        },
        chunk_count: {
            type: DataTypes.INTEGER.UNSIGNED,
            defaultValue: 0,
            comment: 'Number of chunks created'
        },
        status: {
            type: DataTypes.ENUM('pending', 'processing', 'indexed', 'failed'),
            defaultValue: 'pending'
        },
        error_message: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        indexed_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        uploaded_by: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
            comment: 'Admin user ID who uploaded'
        },
        createdAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
            allowNull: false
        },
        updatedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
            allowNull: false
        },
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        timestamps: true,
        paranoid: true
    });

    return AiDocument;
};
