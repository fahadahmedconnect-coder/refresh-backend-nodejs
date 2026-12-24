const express = require("express");
const router = express.Router();

const CheckApiToken = require("../Middleware/CheckApiToken");
const AdminApiAuthentication = require("../Middleware/AdminApiAuthentication");

const UserController = require("../Controllers/Api/Admin/UserController");
const PageController = require("../Controllers/Api/PageController");
const LookupController = require("../Controllers/Api/Admin/LookupController");
const LookupDataController = require("../Controllers/Api/Admin/LookupDataController");
const AppUserController = require("../Controllers/Api/User/UserController");
const AppUpdateController = require("../Controllers/Api/AppUpdateController");
const FaqController = require("../Controllers/Api/FaqController");
const ServiceController = require("../Controllers/Api/ServiceController");
const RewardTierController = require("../Controllers/Api/RewardTierController");
const SupportQueryController = require("../Controllers/Api/SupportQueryController");
const ConsentSubmissionController = require("../Controllers/Api/ConsentSubmissionController");
const ReferralController = require("../Controllers/Api/ReferralController");
const RedeemRequestController = require("../Controllers/Api/RedeemRequestController");
const MedicationQuestionController = require("../Controllers/Api/MedicationQuestionController");
const UserMedicationProgramDetailController = require("../Controllers/Api/UserMedicationProgramDetailController");
const ProviderController = require("../Controllers/Api/ProviderController");
const StaffController = require("../Controllers/Api/StaffController");
const MedicationController = require("../Controllers/Api/MedicationController");
const BlogController = require("../Controllers/Api/BlogController");
const SettingController = require("../Controllers/Api/User/SettingController");
const OrderController = require("../Controllers/Api/OrderController");
const PointTierController = require("../Controllers/Api/PointTierController");
const NotificationController = require("../Controllers/Api/NotificationController");
const PaymentQuestionController = require("../Controllers/Api/PaymentQuestionController");
const TransactionController = require("../Controllers/Api/TransactionController");
const LocationController = require("../Controllers/Api/LocationController");
const ScheduledNotificationController = require("../Controllers/Api/ScheduledNotificationController");
const ReportController = require("../Controllers/Api/ReportController");
const PaymentController = require("../Controllers/Api/PaymentController");
const PharmetikaController = require("../Controllers/Api/PharmetikaController");
const WorkflowController = require("../Controllers/Api/WorkflowController");
const GalleryCategoryController = require("../Controllers/Api/GalleryCategoryController");
const GalleryTreatmentController = require("../Controllers/Api/GalleryTreatmentController");
const GalleryResultController = require("../Controllers/Api/GalleryResultController");
const CareCategoryController = require("../Controllers/Api/CareCategoryController");
const CareGuideController = require("../Controllers/Api/CareGuideController");
const BadgeController = require("../Controllers/Api/BadgeController");
const StreakController = require("../Controllers/Api/StreakController");
const UserBadgeController = require("../Controllers/Api/UserBadgeController");
const UserStreakController = require("../Controllers/Api/UserStreakController");
const AiDocumentController = require("../Controllers/Api/AiDocumentController");
const QuickReplyController = require("../Controllers/Api/QuickReplyController");
const SupportTicketController = require("../Controllers/Api/SupportTicketController");
const multer = require("multer");
const uploadAiDoc = multer({ storage: multer.memoryStorage() });


/*---------------------------------- Gallery Category ROUTES ------------------------------*/
router.get("/gallery-category", AdminApiAuthentication.authenticate, (req, res) => (new GalleryCategoryController()).index({
    request: req,
    response: res
}))
router.get("/gallery-category/:id", AdminApiAuthentication.authenticate, (req, res) => (new GalleryCategoryController()).show({
    request: req,
    response: res
}))
router.post("/gallery-category", AdminApiAuthentication.authenticate, (req, res) => (new GalleryCategoryController()).store({
    request: req,
    response: res
}))
router.patch("/gallery-category/:id", AdminApiAuthentication.authenticate, (req, res) => (new GalleryCategoryController()).update({
    request: req,
    response: res
}))
router.delete("/gallery-category/:id", AdminApiAuthentication.authenticate, (req, res) => (new GalleryCategoryController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Gallery Treatment ROUTES ------------------------------*/
router.get("/gallery-treatment", AdminApiAuthentication.authenticate, (req, res) => (new GalleryTreatmentController()).index({
    request: req,
    response: res
}))
router.get("/gallery-treatment/:id", AdminApiAuthentication.authenticate, (req, res) => (new GalleryTreatmentController()).show({
    request: req,
    response: res
}))
router.post("/gallery-treatment", AdminApiAuthentication.authenticate, (req, res) => (new GalleryTreatmentController()).store({
    request: req,
    response: res
}))
router.patch("/gallery-treatment/:id", AdminApiAuthentication.authenticate, (req, res) => (new GalleryTreatmentController()).update({
    request: req,
    response: res
}))
router.delete("/gallery-treatment/:id", AdminApiAuthentication.authenticate, (req, res) => (new GalleryTreatmentController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Gallery Result ROUTES ------------------------------*/
router.get("/gallery-result", AdminApiAuthentication.authenticate, (req, res) => (new GalleryResultController()).index({
    request: req,
    response: res
}))
router.get("/gallery-result/:id", AdminApiAuthentication.authenticate, (req, res) => (new GalleryResultController()).show({
    request: req,
    response: res
}))
router.post("/gallery-result", AdminApiAuthentication.authenticate, (req, res) => (new GalleryResultController()).store({
    request: req,
    response: res
}))
router.patch("/gallery-result/:id", AdminApiAuthentication.authenticate, (req, res) => (new GalleryResultController()).update({
    request: req,
    response: res
}))
router.delete("/gallery-result/:id", AdminApiAuthentication.authenticate, (req, res) => (new GalleryResultController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Care Category ROUTES ------------------------------*/
router.get("/care-category", AdminApiAuthentication.authenticate, (req, res) => (new CareCategoryController()).index({
    request: req,
    response: res
}))
router.get("/care-category/:id", AdminApiAuthentication.authenticate, (req, res) => (new CareCategoryController()).show({
    request: req,
    response: res
}))
router.post("/care-category", AdminApiAuthentication.authenticate, (req, res) => (new CareCategoryController()).store({
    request: req,
    response: res
}))
router.patch("/care-category/:id", AdminApiAuthentication.authenticate, (req, res) => (new CareCategoryController()).update({
    request: req,
    response: res
}))
router.delete("/care-category/:id", AdminApiAuthentication.authenticate, (req, res) => (new CareCategoryController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Care Guide ROUTES ------------------------------*/
router.get("/care-guide", AdminApiAuthentication.authenticate, (req, res) => (new CareGuideController()).index({
    request: req,
    response: res
}))
router.get("/care-guide/:id", AdminApiAuthentication.authenticate, (req, res) => (new CareGuideController()).show({
    request: req,
    response: res
}))
router.post("/care-guide", AdminApiAuthentication.authenticate, (req, res) => (new CareGuideController()).store({
    request: req,
    response: res
}))
router.patch("/care-guide/:id", AdminApiAuthentication.authenticate, (req, res) => (new CareGuideController()).update({
    request: req,
    response: res
}))
router.delete("/care-guide/:id", AdminApiAuthentication.authenticate, (req, res) => (new CareGuideController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Badge ROUTES ------------------------------*/
router.get("/badge", AdminApiAuthentication.authenticate, (req, res) => (new BadgeController()).index({
    request: req,
    response: res
}))
router.get("/badge/:id", AdminApiAuthentication.authenticate, (req, res) => (new BadgeController()).show({
    request: req,
    response: res
}))
router.post("/badge", AdminApiAuthentication.authenticate, (req, res) => (new BadgeController()).store({
    request: req,
    response: res
}))
router.patch("/badge/:id", AdminApiAuthentication.authenticate, (req, res) => (new BadgeController()).update({
    request: req,
    response: res
}))
router.delete("/badge/:id", AdminApiAuthentication.authenticate, (req, res) => (new BadgeController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Streak ROUTES ------------------------------*/
router.get("/streak", AdminApiAuthentication.authenticate, (req, res) => (new StreakController()).index({
    request: req,
    response: res
}))
router.get("/streak/:id", AdminApiAuthentication.authenticate, (req, res) => (new StreakController()).show({
    request: req,
    response: res
}))
router.post("/streak", AdminApiAuthentication.authenticate, (req, res) => (new StreakController()).store({
    request: req,
    response: res
}))
router.patch("/streak/:id", AdminApiAuthentication.authenticate, (req, res) => (new StreakController()).update({
    request: req,
    response: res
}))
router.delete("/streak/:id", AdminApiAuthentication.authenticate, (req, res) => (new StreakController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- User Badge ROUTES (Admin) ------------------------------*/
router.post("/user-badge/award", AdminApiAuthentication.authenticate, (req, res) => (new UserBadgeController()).awardBadge({
    request: req,
    response: res
}))

/*---------------------------------- AI Document ROUTES (Admin) ------------------------------*/
router.get("/ai-docs", AdminApiAuthentication.authenticate, (req, res) => (new AiDocumentController()).index({
    request: req,
    response: res
}))
router.get("/ai-docs/:id", AdminApiAuthentication.authenticate, (req, res) => (new AiDocumentController()).show({
    request: req,
    response: res
}))
router.post("/ai-docs", AdminApiAuthentication.authenticate, uploadAiDoc.any(), (req, res) => (new AiDocumentController()).store({
    request: req,
    response: res
}))
router.delete("/ai-docs/:id", AdminApiAuthentication.authenticate, (req, res) => (new AiDocumentController()).destroy({
    request: req,
    response: res
}))
router.post("/ai-docs/:id/reindex", AdminApiAuthentication.authenticate, (req, res) => (new AiDocumentController()).reindex({
    request: req,
    response: res
}))
router.post("/ai-docs/reindex-all", AdminApiAuthentication.authenticate, (req, res) => (new AiDocumentController()).reindexAll({
    request: req,
    response: res
}))
router.post("/ai-docs/text", AdminApiAuthentication.authenticate, (req, res) => (new AiDocumentController()).storeText({
    request: req,
    response: res
}))
router.patch("/ai-docs/:id/text", AdminApiAuthentication.authenticate, (req, res) => (new AiDocumentController()).updateText({
    request: req,
    response: res
}))

/*---------------------------------- Quick Reply ROUTES (Admin) ------------------------------*/
router.get("/quick-replies", AdminApiAuthentication.authenticate, (req, res) => (new QuickReplyController()).index({
    request: req,
    response: res
}))
router.get("/quick-replies/:id", AdminApiAuthentication.authenticate, (req, res) => (new QuickReplyController()).show({
    request: req,
    response: res
}))
router.post("/quick-replies", AdminApiAuthentication.authenticate, (req, res) => (new QuickReplyController()).store({
    request: req,
    response: res
}))
router.patch("/quick-replies/:id", AdminApiAuthentication.authenticate, (req, res) => (new QuickReplyController()).update({
    request: req,
    response: res
}))
router.delete("/quick-replies/:id", AdminApiAuthentication.authenticate, (req, res) => (new QuickReplyController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Support Ticket ROUTES (Admin) ------------------------------*/
router.get("/support-tickets/stats", AdminApiAuthentication.authenticate, (req, res) => (new SupportTicketController()).stats({
    request: req,
    response: res
}))
router.get("/support-tickets", AdminApiAuthentication.authenticate, (req, res) => (new SupportTicketController()).index({
    request: req,
    response: res
}))
router.get("/support-tickets/:id", AdminApiAuthentication.authenticate, (req, res) => (new SupportTicketController()).show({
    request: req,
    response: res
}))
router.patch("/support-tickets/:id", AdminApiAuthentication.authenticate, (req, res) => (new SupportTicketController()).update({
    request: req,
    response: res
}))

/*---------------------------------- Workflow ROUTES ------------------------------*/
router.get("/workflow/trigger-types", AdminApiAuthentication.authenticate, (req, res) => (new WorkflowController()).getTriggerTypes({
    request: req,
    response: res
}))
router.get("/workflow/action-types", AdminApiAuthentication.authenticate, (req, res) => (new WorkflowController()).getActionTypes({
    request: req,
    response: res
}))
router.get("/workflow/step-types", AdminApiAuthentication.authenticate, (req, res) => (new WorkflowController()).getStepTypes({
    request: req,
    response: res
}))
router.get("/workflow/:id/executions", AdminApiAuthentication.authenticate, (req, res) => (new WorkflowController()).getExecutions({
    request: req,
    response: res
}))
router.post("/workflow/:id/toggle", AdminApiAuthentication.authenticate, (req, res) => (new WorkflowController()).toggleStatus({
    request: req,
    response: res
}))
router.get("/workflow", AdminApiAuthentication.authenticate, (req, res) => (new WorkflowController()).index({
    request: req,
    response: res
}))
router.get("/workflow/:id", AdminApiAuthentication.authenticate, (req, res) => (new WorkflowController()).show({
    request: req,
    response: res
}))
router.post("/workflow", AdminApiAuthentication.authenticate, (req, res) => (new WorkflowController()).store({
    request: req,
    response: res
}))
router.patch("/workflow/:id", AdminApiAuthentication.authenticate, (req, res) => (new WorkflowController()).update({
    request: req,
    response: res
}))
router.delete("/workflow/:id", AdminApiAuthentication.authenticate, (req, res) => (new WorkflowController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Pharmetika ROUTES ------------------------------*/
router.post("/pharmetika/sync-formulary", AdminApiAuthentication.authenticate, (req, res) => (new PharmetikaController()).syncFormulary({
    request: req,
    response: res
}))
router.post("/pharmetika/sync-shipping", AdminApiAuthentication.authenticate, (req, res) => (new PharmetikaController()).syncShippingMethods({
    request: req,
    response: res
}))
router.get("/shipping-methods", AdminApiAuthentication.authenticate, (req, res) => (new PharmetikaController()).getShippingMethods({
    request: req,
    response: res
}))
router.post("/pharmetika/reprocess-webhooks", AdminApiAuthentication.authenticate, (req, res) => (new PharmetikaController()).reprocessWebhooks({
    request: req,
    response: res
}))

/*---------------------------------- Report ROUTES ------------------------------*/
router.get("/report/activities", AdminApiAuthentication.authenticate, (req, res) => (new ReportController()).getActivityReport({
    request: req,
    response: res
}))
router.get("/report/activities/list", AdminApiAuthentication.authenticate, (req, res) => (new ReportController()).getActivitiesList({
    request: req,
    response: res
}))
router.get("/report/activities/export", AdminApiAuthentication.authenticate, (req, res) => (new ReportController()).exportActivities({
    request: req,
    response: res
}))
router.get("/report/activity-types", AdminApiAuthentication.authenticate, (req, res) => (new ReportController()).getActivityTypes({
    request: req,
    response: res
}))
router.get("/report/user-activities/:user_id", AdminApiAuthentication.authenticate, (req, res) => (new ReportController()).getUserActivities({
    request: req,
    response: res
}))

/*---------------------------------- Location ROUTES ------------------------------*/
router.get("/location", AdminApiAuthentication.authenticate, (req, res) => (new LocationController()).index({
    request: req,
    response: res
}))
router.get("/location/:id", AdminApiAuthentication.authenticate, (req, res) => (new LocationController()).show({
    request: req,
    response: res
}))
router.post("/location", AdminApiAuthentication.authenticate, (req, res) => (new LocationController()).store({
    request: req,
    response: res
}))
router.patch("/location/:id", AdminApiAuthentication.authenticate, (req, res) => (new LocationController()).update({
    request: req,
    response: res
}))
router.delete("/location/:id", AdminApiAuthentication.authenticate, (req, res) => (new LocationController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Transaction ROUTES ------------------------------*/
router.post("/transaction", AdminApiAuthentication.authenticate, (req, res) => (new TransactionController()).store({
    request: req,
    response: res
}))

/*---------------------------------- PaymentQuestion ROUTES ------------------------------*/
router.get("/payment-question", AdminApiAuthentication.authenticate, (req, res) => (new PaymentQuestionController()).index({
    request: req,
    response: res
}))
router.get("/payment-question/:id", AdminApiAuthentication.authenticate, (req, res) => (new PaymentQuestionController()).show({
    request: req,
    response: res
}))
router.post("/payment-question", AdminApiAuthentication.authenticate, (req, res) => (new PaymentQuestionController()).store({
    request: req,
    response: res
}))
router.patch("/payment-question/:id", AdminApiAuthentication.authenticate, (req, res) => (new PaymentQuestionController()).update({
    request: req,
    response: res
}))
router.delete("/payment-question/:id", AdminApiAuthentication.authenticate, (req, res) => (new PaymentQuestionController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Dashboard ROUTES ------------------------------*/
router.get("/dashboard", AdminApiAuthentication.authenticate, (req, res) => (new UserController()).dashboardData({
    request: req,
    response: res
}));

/*----------------------------------   Notification Routes  ------------------------------*/
router.post("/send-notification", AdminApiAuthentication.authenticate, (req, res) => (new NotificationController()).sendNotification({
    request: req,
    response: res
}))

/*---------------------------------- ScheduledNotification ROUTES ------------------------------*/
router.get("/scheduled-notification/test-cron", AdminApiAuthentication.authenticate, (req, res) => (new ScheduledNotificationController()).testCron({
    request: req,
    response: res
}))
router.post("/scheduled-notification/process-now", AdminApiAuthentication.authenticate, (req, res) => (new ScheduledNotificationController()).processNow({
    request: req,
    response: res
}))
router.get("/scheduled-notification", AdminApiAuthentication.authenticate, (req, res) => (new ScheduledNotificationController()).index({
    request: req,
    response: res
}))
router.get("/scheduled-notification/:id", AdminApiAuthentication.authenticate, (req, res) => (new ScheduledNotificationController()).show({
    request: req,
    response: res
}))
router.post("/scheduled-notification", AdminApiAuthentication.authenticate, (req, res) => (new ScheduledNotificationController()).store({
    request: req,
    response: res
}))
router.patch("/scheduled-notification/:id", AdminApiAuthentication.authenticate, (req, res) => (new ScheduledNotificationController()).update({
    request: req,
    response: res
}))
router.delete("/scheduled-notification/:id", AdminApiAuthentication.authenticate, (req, res) => (new ScheduledNotificationController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- PointTier ROUTES ------------------------------*/
router.get("/point-tier", AdminApiAuthentication.authenticate, (req, res) => (new PointTierController()).index({
    request: req,
    response: res
}))
router.get("/point-tier/:id", AdminApiAuthentication.authenticate, (req, res) => (new PointTierController()).show({
    request: req,
    response: res
}))
router.post("/point-tier", AdminApiAuthentication.authenticate, (req, res) => (new PointTierController()).store({
    request: req,
    response: res
}))
router.patch("/point-tier/:id", AdminApiAuthentication.authenticate, (req, res) => (new PointTierController()).update({
    request: req,
    response: res
}))
router.delete("/point-tier/:id", AdminApiAuthentication.authenticate, (req, res) => (new PointTierController()).destroy({
    request: req,
    response: res
}))
/*---------------------------------- Order ROUTES ------------------------------*/
router.get("/order/refill-intervals", AdminApiAuthentication.authenticate, (req, res) => (new OrderController()).getRefillIntervals({
    request: req,
    response: res
}))
router.get("/order", AdminApiAuthentication.authenticate, (req, res) => (new OrderController()).index({
    request: req,
    response: res
}))
router.get("/order/:id", AdminApiAuthentication.authenticate, (req, res) => (new OrderController()).show({
    request: req,
    response: res
}))
router.post("/order", AdminApiAuthentication.authenticate, (req, res) => (new OrderController()).store({
    request: req,
    response: res
}))
router.patch("/order/:id", AdminApiAuthentication.authenticate, (req, res) => (new OrderController()).update({
    request: req,
    response: res
}))
router.delete("/order/:id", AdminApiAuthentication.authenticate, (req, res) => (new OrderController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Payment ROUTES ------------------------------*/
router.post("/payment/refund", AdminApiAuthentication.authenticate, (req, res) => (new PaymentController()).refund({
    request: req,
    response: res
}))

/*----------------------------------   Setting Routes  ------------------------------*/
router.get('/setting', AdminApiAuthentication.authenticate, (req, res) => (new SettingController()).index({
    request: req,
    response: res
}))
router.patch('/setting/:id', AdminApiAuthentication.authenticate, (req, res) => (new SettingController()).update({
    request: req,
    response: res
}))

/*---------------------------------- Blog ROUTES ------------------------------*/
router.get("/blog", AdminApiAuthentication.authenticate, (req, res) => (new BlogController()).index({
    request: req,
    response: res
}))
router.get("/blog/:id", AdminApiAuthentication.authenticate, (req, res) => (new BlogController()).show({
    request: req,
    response: res
}))
router.post("/blog", AdminApiAuthentication.authenticate, (req, res) => (new BlogController()).store({
    request: req,
    response: res
}))
router.patch("/blog/:id", AdminApiAuthentication.authenticate, (req, res) => (new BlogController()).update({
    request: req,
    response: res
}))
router.delete("/blog/:id", AdminApiAuthentication.authenticate, (req, res) => (new BlogController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Medication ROUTES ------------------------------*/
router.get("/medication", AdminApiAuthentication.authenticate, (req, res) => (new MedicationController()).index({
    request: req,
    response: res
}))
router.get("/medication/:id", AdminApiAuthentication.authenticate, (req, res) => (new MedicationController()).show({
    request: req,
    response: res
}))
router.post("/medication", AdminApiAuthentication.authenticate, (req, res) => (new MedicationController()).store({
    request: req,
    response: res
}))
router.patch("/medication/:id", AdminApiAuthentication.authenticate, (req, res) => (new MedicationController()).update({
    request: req,
    response: res
}))
router.delete("/medication/:id", AdminApiAuthentication.authenticate, (req, res) => (new MedicationController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Provider Routes  ------------------------------*/
router.post('/provider', AdminApiAuthentication.authenticate, (req, res) => (new ProviderController()).store({
    request: req,
    response: res
}))
router.get('/provider', AdminApiAuthentication.authenticate, (req, res) => (new ProviderController()).index({
    request: req,
    response: res
}))
router.patch('/provider/:id', AdminApiAuthentication.authenticate, (req, res) => (new ProviderController()).update({
    request: req,
    response: res
}))
router.delete('/provider/:id', AdminApiAuthentication.authenticate, (req, res) => (new ProviderController()).destroy({
    request: req,
    response: res
}))
/*---------------------------------- Staff Routes  ------------------------------*/
router.post('/staff', AdminApiAuthentication.authenticate, (req, res) => (new StaffController()).store({
    request: req,
    response: res
}))
router.get('/staff', AdminApiAuthentication.authenticate, (req, res) => (new StaffController()).index({
    request: req,
    response: res
}))
router.patch('/staff/:id', AdminApiAuthentication.authenticate, (req, res) => (new StaffController()).update({
    request: req,
    response: res
}))
router.delete('/staff/:id', AdminApiAuthentication.authenticate, (req, res) => (new StaffController()).destroy({
    request: req,
    response: res
}))
/*----------------------------------   Account Routes  ------------------------------*/
router.post('/block-user/:id', AdminApiAuthentication.authenticate, (req, res) => (new UserController()).blockUser({
    request: req,
    response: res
}))
router.post('/unblock-user/:id', AdminApiAuthentication.authenticate, (req, res) => (new UserController()).unBlockUser({
    request: req,
    response: res
}))
router.post('/change-user-password/:id', AdminApiAuthentication.authenticate, (req, res) => (new UserController()).changeUserPassword({
    request: req,
    response: res
}))

/*---------------------------------- User ROUTES ------------------------------*/
router.get("/patients", AdminApiAuthentication.authenticate, (req, res) => (new AppUserController()).index({
    request: req,
    response: res
}))
router.get("/patient/:id", AdminApiAuthentication.authenticate, (req, res) => (new AppUserController()).show({
    request: req,
    response: res
}))
router.post("/assign-provider", AdminApiAuthentication.authenticate, (req, res) => (new AppUserController()).assignProvider({
    request: req,
    response: res
}))

/*---------------------------------- UserMedicationProgramDetail ROUTES ------------------------------*/
router.get("/user-medication-program-detail", AdminApiAuthentication.authenticate, (req, res) => (new UserMedicationProgramDetailController()).index({
    request: req,
    response: res
}))
router.get("/user-medication-program-detail/:id", AdminApiAuthentication.authenticate, (req, res) => (new UserMedicationProgramDetailController()).show({
    request: req,
    response: res
}))
router.patch("/user-medication-program-detail/:id", AdminApiAuthentication.authenticate, (req, res) => (new UserMedicationProgramDetailController()).update({
    request: req,
    response: res
}))
router.delete("/user-medication-program-detail/:id", AdminApiAuthentication.authenticate, (req, res) => (new UserMedicationProgramDetailController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- MedicationQuestion ROUTES ------------------------------*/
router.get("/medication-question", AdminApiAuthentication.authenticate, (req, res) => (new MedicationQuestionController()).index({
    request: req,
    response: res
}))
router.get("/medication-question/:id", AdminApiAuthentication.authenticate, (req, res) => (new MedicationQuestionController()).show({
    request: req,
    response: res
}))
router.post("/medication-question", AdminApiAuthentication.authenticate, (req, res) => (new MedicationQuestionController()).store({
    request: req,
    response: res
}))
router.patch("/medication-question/:id", AdminApiAuthentication.authenticate, (req, res) => (new MedicationQuestionController()).update({
    request: req,
    response: res
}))
router.delete("/medication-question/:id", AdminApiAuthentication.authenticate, (req, res) => (new MedicationQuestionController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- RedeemRequest ROUTES ------------------------------*/
router.get("/redeem-request", AdminApiAuthentication.authenticate, (req, res) => (new RedeemRequestController()).index({
    request: req,
    response: res
}))
router.get("/redeem-request/:id", AdminApiAuthentication.authenticate, (req, res) => (new RedeemRequestController()).show({
    request: req,
    response: res
}))
router.post("/redeem-request", AdminApiAuthentication.authenticate, (req, res) => (new RedeemRequestController()).store({
    request: req,
    response: res
}))
router.patch("/redeem-request/:id", AdminApiAuthentication.authenticate, (req, res) => (new RedeemRequestController()).update({
    request: req,
    response: res
}))
router.delete("/redeem-request/:id", AdminApiAuthentication.authenticate, (req, res) => (new RedeemRequestController()).destroy({
    request: req,
    response: res
}))


/*---------------------------------- Referral ROUTES ------------------------------*/
router.get("/referral", AdminApiAuthentication.authenticate, (req, res) => (new ReferralController()).index({
    request: req,
    response: res
}))
router.get("/referral/:id", AdminApiAuthentication.authenticate, (req, res) => (new ReferralController()).show({
    request: req,
    response: res
}))
router.patch("/referral/:id", AdminApiAuthentication.authenticate, (req, res) => (new ReferralController()).update({
    request: req,
    response: res
}))

/*---------------------------------- ConsentSubmission ROUTES ------------------------------*/
router.get("/consent-submission", AdminApiAuthentication.authenticate, (req, res) => (new ConsentSubmissionController()).index({
    request: req,
    response: res
}))
router.get("/consent-submission/:id", AdminApiAuthentication.authenticate, (req, res) => (new ConsentSubmissionController()).show({
    request: req,
    response: res
}))
router.post("/consent-submission/:id/approve", AdminApiAuthentication.authenticate, (req, res) => (new ConsentSubmissionController()).approve({
    request: req,
    response: res
}))
router.post("/consent-submission/:id/reject", AdminApiAuthentication.authenticate, (req, res) => (new ConsentSubmissionController()).reject({
    request: req,
    response: res
}))
/*---------------------------------- SupportQuery ROUTES ------------------------------*/
router.get("/support-query", AdminApiAuthentication.authenticate, (req, res) => (new SupportQueryController()).index({
    request: req,
    response: res
}))
router.get("/support-query/:id", AdminApiAuthentication.authenticate, (req, res) => (new SupportQueryController()).show({
    request: req,
    response: res
}))
router.post("/support-query", AdminApiAuthentication.authenticate, (req, res) => (new SupportQueryController()).store({
    request: req,
    response: res
}))
router.patch("/support-query/:id", AdminApiAuthentication.authenticate, (req, res) => (new SupportQueryController()).update({
    request: req,
    response: res
}))
router.delete("/support-query/:id", AdminApiAuthentication.authenticate, (req, res) => (new SupportQueryController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- RewardTier ROUTES ------------------------------*/
router.get("/reward-tier", AdminApiAuthentication.authenticate, (req, res) => (new RewardTierController()).index({
    request: req,
    response: res
}))
router.get("/reward-tier/:id", AdminApiAuthentication.authenticate, (req, res) => (new RewardTierController()).show({
    request: req,
    response: res
}))
router.post("/reward-tier", AdminApiAuthentication.authenticate, (req, res) => (new RewardTierController()).store({
    request: req,
    response: res
}))
router.patch("/reward-tier/:id", AdminApiAuthentication.authenticate, (req, res) => (new RewardTierController()).update({
    request: req,
    response: res
}))
router.delete("/reward-tier/:id", AdminApiAuthentication.authenticate, (req, res) => (new RewardTierController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Service ROUTES ------------------------------*/
router.get("/service", AdminApiAuthentication.authenticate, (req, res) => (new ServiceController()).index({
    request: req,
    response: res
}))
router.get("/service/:id", AdminApiAuthentication.authenticate, (req, res) => (new ServiceController()).show({
    request: req,
    response: res
}))
router.post("/service", AdminApiAuthentication.authenticate, (req, res) => (new ServiceController()).store({
    request: req,
    response: res
}))
router.patch("/service/:id", AdminApiAuthentication.authenticate, (req, res) => (new ServiceController()).update({
    request: req,
    response: res
}))
router.delete("/service/:id", AdminApiAuthentication.authenticate, (req, res) => (new ServiceController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Faq ROUTES ------------------------------*/
router.get("/faq", AdminApiAuthentication.authenticate, (req, res) => (new FaqController()).index({
    request: req,
    response: res
}))
router.get("/faq/:id", AdminApiAuthentication.authenticate, (req, res) => (new FaqController()).show({
    request: req,
    response: res
}))
router.post("/faq", AdminApiAuthentication.authenticate, (req, res) => (new FaqController()).store({
    request: req,
    response: res
}))
router.patch("/faq/:id", AdminApiAuthentication.authenticate, (req, res) => (new FaqController()).update({
    request: req,
    response: res
}))
router.delete("/faq/:id", AdminApiAuthentication.authenticate, (req, res) => (new FaqController()).destroy({
    request: req,
    response: res
}))


/*---------------------------------- AppUpdate ROUTES------------------------------*/
router.get("/app-updates", AdminApiAuthentication.authenticate, (req, res) => (new AppUpdateController()).index({
    request: req,
    response: res
}))
router.post("/app-updates", AdminApiAuthentication.authenticate, (req, res) => (new AppUpdateController()).store({
    request: req,
    response: res
}))

/*---------------------------------- Attachments ROUTES ------------------------------*/
router.post('/upload-attachments', AdminApiAuthentication.authenticate, (req, res) => (new AppUserController()).uploadAttachments({
    request: req,
    response: res
}))

/*----------------------------------   Lookups Routes  ------------------------------*/
router.get('/lookup', AdminApiAuthentication.authenticate, (req, res) => (new LookupController()).index({
    request: req,
    response: res
}))
router.post('/lookup/:id', AdminApiAuthentication.authenticate, (req, res) => (new LookupDataController()).store({
    request: req,
    response: res
}))

/*---------------------------------- Page ROUTES ------------------------------*/
router.get("/page", AdminApiAuthentication.authenticate, (req, res) => (new PageController()).index({
    request: req,
    response: res
}))
router.get("/page/:id", AdminApiAuthentication.authenticate, (req, res) => (new PageController()).show({
    request: req,
    response: res
}))
router.post("/page", AdminApiAuthentication.authenticate, (req, res) => (new PageController()).store({
    request: req,
    response: res
}))
router.patch("/page/:id", AdminApiAuthentication.authenticate, (req, res) => (new PageController()).update({
    request: req,
    response: res
}))
router.delete("/page/:id", AdminApiAuthentication.authenticate, (req, res) => (new PageController()).destroy({
    request: req,
    response: res
}))

/*----------------------------------   Account Routes  ------------------------------*/
router.post('/login', CheckApiToken, (req, res) => (new UserController()).login({request: req, response: res}))
router.patch('/', AdminApiAuthentication.authenticate, (req, res) => (new UserController()).update({
    request: req,
    response: res
}))
router.post('/forgot-password', CheckApiToken, (req, res) => (new UserController()).forgotPassword({
    request: req,
    response: res
}))
router.post('/change-password', AdminApiAuthentication.authenticate, (req, res) => (new UserController()).changePassword({
    request: req,
    response: res
}))
router.post('/logout', AdminApiAuthentication.authenticate, (req, res) => (new UserController()).logout({
    request: req,
    response: res
}))
router.get('/', AdminApiAuthentication.authenticate, (req, res) => (new UserController()).getMyProfile({
    request: req,
    response: res
}))


module.exports = router