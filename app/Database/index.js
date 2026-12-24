const dbConfig = require("../config/db.js");

const ChatAssociation = require("./Associations/ChatAssociation");
const LookUpAssociation = require("./Associations/LookUpAssociation");
const UserAssociation = require("./Associations/UserAssociation");
const NotificationAssociation = require("./Associations/NotificationAssociation");
const ReferralAssociation = require("./Associations/ReferralAssociation");
const MedicationProgramAssociation = require("./Associations/MedicationProgramAssociation");
const RewardTierAssociation = require("./Associations/RewardTierAssociation");
const OrderAssociation = require("./Associations/OrderAssociation");
const UserActivityAssociation = require("./Associations/UserActivityAssociation");
const PaymentTransactionAssociation = require("./Associations/PaymentTransactionAssociation");
const WorkflowAssociation = require("./Associations/WorkflowAssociation");
const GalleryAssociation = require("./Associations/GalleryAssociation");
const CareAssociation = require("./Associations/CareAssociation");
const StreakAssociation = require("./Associations/StreakAssociation");
const AiAssociation = require("./Associations/AiAssociation");
const SupportChatAssociation = require("./Associations/SupportChatAssociation");

const Sequelize = require("sequelize");
const sequelize = new Sequelize(dbConfig.DB, dbConfig.USER, dbConfig.PASSWORD, {
    host: dbConfig.HOST,
    port: dbConfig.PORT,
    dialect: dbConfig.DIALECT,
    define: dbConfig.DIALECT_OPTIONS,
    operatorsAliases: 0,
    logging: process.env.APP_ENV == "production" ? false : true,
    pool: {
        max: dbConfig.pool.max,
        min: dbConfig.pool.min,
        acquire: dbConfig.pool.acquire,
        idle: dbConfig.pool.idle
    }
});

const db = {};

db.Sequelize = Sequelize;
db.sequelize = sequelize;
db.Op = Sequelize.Op;
db.QueryTypes = Sequelize.QueryTypes;


/**Import All Models */
db.user_groups = require("./UserGroups.js")(sequelize, Sequelize);
db.users = require("./User.js")(sequelize, Sequelize);
db.user_api_tokens = require("./UserApiTokens.js")(sequelize, Sequelize);
db.user_otp = require("./UserOTP.js")(sequelize, Sequelize);
db.social_user = require("./SocialUser.js")(sequelize, Sequelize);
db.reset_passwords = require("./ResetPasswords.js")(sequelize, Sequelize);

db.settings = require("./Setting.js")(sequelize, Sequelize);
db.lookups = require("./Lookup.js")(sequelize, Sequelize);
db.lookup_data = require("./LookupData.js")(sequelize, Sequelize);
db.pages = require("./Page.js")(sequelize, Sequelize);
db.notifications = require("./Notification.js")(sequelize, Sequelize);
db.app_updates = require("./AppUpdate.js")(sequelize, Sequelize);
db.faqs = require("./Faq.js")(sequelize, Sequelize);
db.services = require("./Service.js")(sequelize, Sequelize);
db.reward_tiers = require("./RewardTier.js")(sequelize, Sequelize);
db.support_queries = require("./SupportQuery.js")(sequelize, Sequelize);
db.consent_submissions = require("./ConsentSubmission.js")(sequelize, Sequelize);

/* chat room models */
db.chat_rooms = require('./ChatRooms.js')(sequelize, Sequelize)
db.chat_room_users = require('./ChatRoomUsers.js')(sequelize, Sequelize)
db.chat_messages = require('./ChatMessages.js')(sequelize, Sequelize)
db.chat_message_status = require('./ChatMessageStatus.js')(sequelize, Sequelize)

db.transactions = require("./Transaction.js")(sequelize, Sequelize);
db.referrals = require("./Referral.js")(sequelize, Sequelize);
db.referral_timelines = require("./ReferralTimeline.js")(sequelize, Sequelize);
db.redeem_requests = require("./RedeemRequest.js")(sequelize, Sequelize);
db.user_tiers = require("./UserTier.js")(sequelize, Sequelize);
db.point_tiers = require("./PointTier.js")(sequelize, Sequelize);


db.medication_questions = require("./MedicationQuestion.js")(sequelize, Sequelize);
db.user_medication_program_details = require("./UserMedicationProgramDetail.js")(sequelize, Sequelize);
db.medications = require("./Medication.js")(sequelize, Sequelize);


db.blogs = require("./Blog.js")(sequelize, Sequelize);

/* Order Models */
db.orders = require("./Order.js")(sequelize, Sequelize);
db.order_items = require("./OrderItem.js")(sequelize, Sequelize);
db.shipping_methods = require("./ShippingMethod.js")(sequelize, Sequelize);
db.pharmetika_webhooks = require("./PharmetikaWebhook.js")(sequelize, Sequelize);

db.payment_questions = require("./PaymentQuestion.js")(sequelize, Sequelize);

db.locations = require("./Location.js")(sequelize, Sequelize);
db.scheduled_notifications = require("./ScheduledNotification.js")(sequelize, Sequelize);
db.user_activities = require("./UserActivity.js")(sequelize, Sequelize);
db.payment_transactions = require("./PaymentTransaction.js")(sequelize, Sequelize);

/* Workflow Models */
db.workflows = require("./Workflow.js")(sequelize, Sequelize);
db.workflow_steps = require("./WorkflowStep.js")(sequelize, Sequelize);
db.workflow_executions = require("./WorkflowExecution.js")(sequelize, Sequelize);

/* Gallery Models */
db.gallery_categories = require("./GalleryCategory.js")(sequelize, Sequelize);
db.gallery_treatments = require("./GalleryTreatment.js")(sequelize, Sequelize);
db.gallery_results = require("./GalleryResult.js")(sequelize, Sequelize);

/* Care Library Models */
db.care_categories = require("./CareCategory.js")(sequelize, Sequelize);
db.care_guides = require("./CareGuide.js")(sequelize, Sequelize);

/* Streak & Badge Models */
db.badges = require("./Badge.js")(sequelize, Sequelize);
db.streaks = require("./Streak.js")(sequelize, Sequelize);
db.user_streaks = require("./UserStreak.js")(sequelize, Sequelize);
db.user_badges = require("./UserBadge.js")(sequelize, Sequelize);

/* AI Chatbot Models */
db.ai_documents = require("./AiDocument.js")(sequelize, Sequelize);
db.ai_embeddings = require("./AiEmbedding.js")(sequelize, Sequelize);
db.ai_chat_logs = require("./AiChatLog.js")(sequelize, Sequelize);

/* Support Chat Models */
db.SupportChatSession = require("./SupportChatSession.js")(sequelize, Sequelize);
db.SupportChatMessage = require("./SupportChatMessage.js")(sequelize, Sequelize);
db.QuickReply = require("./QuickReply.js")(sequelize, Sequelize);
db.SupportTicket = require("./SupportTicket.js")(sequelize, Sequelize);

/* Associations */
UserAssociation(db);
LookUpAssociation(db);
ChatAssociation(db);
NotificationAssociation(db);
ReferralAssociation(db);
MedicationProgramAssociation(db);
RewardTierAssociation(db);
OrderAssociation(db);
UserActivityAssociation(db);
PaymentTransactionAssociation(db);
WorkflowAssociation(db);
GalleryAssociation(db);
CareAssociation(db);
StreakAssociation(db);
AiAssociation(db);
SupportChatAssociation(db);


module.exports = db;