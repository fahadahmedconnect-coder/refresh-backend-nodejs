module.exports = (db) => {
    // SupportChatSession belongs to User
    db.SupportChatSession.belongsTo(db.users, {
        foreignKey: 'user_id',
        as: 'user'
    });

    // User has many SupportChatSessions
    db.users.hasMany(db.SupportChatSession, {
        foreignKey: 'user_id',
        as: 'supportChatSessions'
    });

    // SupportChatSession has many SupportChatMessages
    db.SupportChatSession.hasMany(db.SupportChatMessage, {
        foreignKey: 'session_id',
        as: 'messages'
    });

    // SupportChatMessage belongs to SupportChatSession
    db.SupportChatMessage.belongsTo(db.SupportChatSession, {
        foreignKey: 'session_id',
        as: 'session'
    });

    // SupportChatMessage belongs to QuickReply (optional)
    db.SupportChatMessage.belongsTo(db.QuickReply, {
        foreignKey: 'quick_reply_id',
        as: 'quickReply'
    });

    // SupportTicket belongs to SupportChatSession
    db.SupportTicket.belongsTo(db.SupportChatSession, {
        foreignKey: 'session_id',
        as: 'session'
    });

    // SupportTicket belongs to User
    db.SupportTicket.belongsTo(db.users, {
        foreignKey: 'user_id',
        as: 'user'
    });

    // SupportChatSession has one SupportTicket
    db.SupportChatSession.hasOne(db.SupportTicket, {
        foreignKey: 'session_id',
        as: 'ticket'
    });
};
