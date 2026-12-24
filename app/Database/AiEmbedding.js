module.exports = (sequelize, DataTypes) => {
    const AiEmbedding = sequelize.define("ai_embeddings", {
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        document_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            references: {
                model: 'ai_documents',
                key: 'id'
            }
        },
        chunk_index: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            comment: 'Order of chunk in document'
        },
        chunk_text: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        chunk_tokens: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
            comment: 'Approximate token count'
        },
        embedding: {
            type: DataTypes.JSON,
            allowNull: false,
            comment: '1536-dim vector from OpenAI'
        },
        keywords: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Extracted keywords for hybrid search'
        },
        metadata: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Page number, section, etc.'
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
        }
    }, {
        timestamps: true,
        indexes: [
            {
                fields: ['document_id']
            }
        ]
    });

    return AiEmbedding;
};
