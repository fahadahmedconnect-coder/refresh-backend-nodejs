module.exports = (db) => {
    // AiDocument has many AiEmbeddings
    db.ai_documents.hasMany(db.ai_embeddings, {
        foreignKey: 'document_id',
        as: 'embeddings',
        onDelete: 'CASCADE'
    });

    // AiEmbedding belongs to AiDocument
    db.ai_embeddings.belongsTo(db.ai_documents, {
        foreignKey: 'document_id',
        as: 'document'
    });

    // AiChatLog belongs to User
    db.ai_chat_logs.belongsTo(db.users, {
        foreignKey: 'user_id',
        as: 'user'
    });

    // User has many AiChatLogs
    db.users.hasMany(db.ai_chat_logs, {
        foreignKey: 'user_id',
        as: 'ai_chat_logs'
    });
};
