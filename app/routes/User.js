const express = require("express")
const router = express.Router();
const multer = require("multer");
const upload = multer()

const checkApiToken = require('../Middleware/CheckApiToken');
const apiAuthentication = require("../Middleware/ApiAuthentication");

const UserOTPController = require("../Controllers/Api/User/UserOTPController");
const OTPTokenAuthentication = require("../Middleware/OTPTokenAuthentication");


const SettingController = require("../Controllers/Api/User/SettingController");
const PageController = require("../Controllers/Api/PageController");
const LookupController = require("../Controllers/Api/User/LookupController");
const UserController = require("../Controllers/Api/User/UserController");
const UserApiTokenController = require("../Controllers/Api/User/UserApiTokenController");
const NotificationController = require("../Controllers/Api/NotificationController");
const AdminUserController = require("../Controllers/Api/Admin/UserController");
const AppUpdateController = require("../Controllers/Api/AppUpdateController");
const FaqController = require("../Controllers/Api/FaqController");
const ServiceController = require("../Controllers/Api/ServiceController");
const RewardTierController = require("../Controllers/Api/RewardTierController");
const SupportQueryController = require("../Controllers/Api/SupportQueryController");
const ConsentSubmissionController = require("../Controllers/Api/ConsentSubmissionController");
const TransactionController = require("../Controllers/Api/TransactionController");
const ReferralController = require("../Controllers/Api/ReferralController");
const RedeemRequestController = require("../Controllers/Api/RedeemRequestController");
const UserTierController = require("../Controllers/Api/UserTierController");
const MedicationQuestionController = require("../Controllers/Api/MedicationQuestionController");
const UserMedicationProgramDetailController = require("../Controllers/Api/UserMedicationProgramDetailController");
const BlogController = require("../Controllers/Api/BlogController");
const OrderController = require("../Controllers/Api/OrderController");
const PointTierController = require("../Controllers/Api/PointTierController");
const PaymentQuestionController = require("../Controllers/Api/PaymentQuestionController");
const LocationController = require("../Controllers/Api/LocationController");
const PaymentController = require("../Controllers/Api/PaymentController");
const PharmetikaController = require("../Controllers/Api/PharmetikaController");
const GalleryCategoryController = require("../Controllers/Api/GalleryCategoryController");
const GalleryTreatmentController = require("../Controllers/Api/GalleryTreatmentController");
const GalleryResultController = require("../Controllers/Api/GalleryResultController");
const CareCategoryController = require("../Controllers/Api/CareCategoryController");
const CareGuideController = require("../Controllers/Api/CareGuideController");
const UserStreakController = require("../Controllers/Api/UserStreakController");
const UserBadgeController = require("../Controllers/Api/UserBadgeController");
const SupportChatController = require("../Controllers/Api/SupportChatController");


/*---------------------------------- Gallery ROUTES (Public) ------------------------------*/
router.get("/gallery/categories", checkApiToken, (req, res) => (new GalleryCategoryController()).index({
    request: req,
    response: res
}))
router.get("/gallery/treatments", checkApiToken, (req, res) => (new GalleryTreatmentController()).index({
    request: req,
    response: res
}))
router.get("/gallery/treatments/:id", checkApiToken, (req, res) => (new GalleryTreatmentController()).show({
    request: req,
    response: res
}))
router.get("/gallery/results", checkApiToken, (req, res) => (new GalleryResultController()).index({
    request: req,
    response: res
}))

/*---------------------------------- Care Library ROUTES (Public) ------------------------------*/
router.get("/care/categories", checkApiToken, (req, res) => (new CareCategoryController()).index({
    request: req,
    response: res
}))
router.get("/care/categories/:id", checkApiToken, (req, res) => (new CareCategoryController()).show({
    request: req,
    response: res
}))
router.get("/care/guides", checkApiToken, (req, res) => (new CareGuideController()).index({
    request: req,
    response: res
}))
router.get("/care/guides/:id", checkApiToken, (req, res) => (new CareGuideController()).show({
    request: req,
    response: res
}))

/*---------------------------------- Streaks & Badges ROUTES ------------------------------*/
router.get("/streaks", apiAuthentication, (req, res) => (new UserStreakController()).getSummary({
    request: req,
    response: res
}))
router.post("/streaks/update-progress", apiAuthentication, (req, res) => (new UserStreakController()).updateProgress({
    request: req,
    response: res
}))
router.get("/badges", apiAuthentication, (req, res) => (new UserBadgeController()).getSummary({
    request: req,
    response: res
}))

/*---------------------------------- Support Chat ROUTES ------------------------------*/
// Get or create session (auto-creates if no active session exists)
router.get("/support-chat/session", apiAuthentication, (req, res) => (new SupportChatController()).getSession({
    request: req,
    response: res
}))
// Send message
router.post("/support-chat/message", apiAuthentication, (req, res) => (new SupportChatController()).sendMessage({
    request: req,
    response: res
}))
// Submit feedback (resolved/unresolved)
router.post("/support-chat/feedback", apiAuthentication, (req, res) => (new SupportChatController()).submitFeedback({
    request: req,
    response: res
}))
// Get quick replies
router.get("/support-chat/quick-replies", apiAuthentication, (req, res) => (new SupportChatController()).getQuickReplies({
    request: req,
    response: res
}))
// Get rate limit status
router.get("/support-chat/limit", apiAuthentication, (req, res) => (new SupportChatController()).getLimit({
    request: req,
    response: res
}))

/*---------------------------------- Shipping Methods ROUTES ------------------------------*/
router.get("/shipping-methods", apiAuthentication, (req, res) => (new PharmetikaController()).getShippingMethods({
    request: req,
    response: res
}))

/*---------------------------------- Location ROUTES ------------------------------*/
router.get("/location", checkApiToken, (req, res) => (new LocationController()).index({
    request: req,
    response: res
}))

/*---------------------------------- PaymentQuestion ROUTES ------------------------------*/
router.get("/payment-question", apiAuthentication, (req, res) => (new PaymentQuestionController()).index({
    request: req,
    response: res
}))

/*---------------------------------- PointTier ROUTES ------------------------------*/
router.get("/point-tier", apiAuthentication, (req, res) => (new PointTierController()).index({
    request: req,
    response: res
}))
router.get("/point-tier-details", apiAuthentication, (req, res) => (new PointTierController()).getPointTierDetails({
    request: req,
    response: res
}))
/*---------------------------------- Order ROUTES ------------------------------*/
router.get("/order", apiAuthentication, (req, res) => (new OrderController()).index({request: req, response: res}))
router.get("/order/:id", apiAuthentication, (req, res) => (new OrderController()).show({request: req, response: res}))

/*---------------------------------- Payment ROUTES ------------------------------*/
router.post("/payment/process", apiAuthentication, (req, res) => (new PaymentController()).process({request: req, response: res}))
router.post("/payment/charge", apiAuthentication, (req, res) => (new PaymentController()).charge({request: req, response: res}))
router.get("/payment/status/:orderId", apiAuthentication, (req, res) => (new PaymentController()).status({request: req, response: res}))
router.get("/payment/config", apiAuthentication, (req, res) => (new PaymentController()).config({request: req, response: res}))

/*---------------------------------- Blog ROUTES ------------------------------*/
router.get("/blog", apiAuthentication, (req, res) => (new BlogController()).index({request: req, response: res}))
router.get("/blog/:id", apiAuthentication, (req, res) => (new BlogController()).show({request: req, response: res}))

/*---------------------------------- UserMedicationProgramDetail ROUTES ------------------------------*/
router.post("/user-medication-program-detail", apiAuthentication, (req, res) => (new UserMedicationProgramDetailController()).store({
    request: req,
    response: res
}))
router.get("/get-medication-program-details", apiAuthentication, (req, res) => (new UserMedicationProgramDetailController()).index({
    request: req,
    response: res
}))

/*---------------------------------- MedicationQuestion ROUTES ------------------------------*/
router.get("/medication-question", apiAuthentication, (req, res) => (new MedicationQuestionController()).index({
    request: req,
    response: res
}))

/*---------------------------------- UserTier ROUTES ------------------------------*/
router.get("/user-tier", apiAuthentication, (req, res) => (new UserTierController()).index({
    request: req,
    response: res
}))


/*---------------------------------- RedeemRequest ROUTES ------------------------------*/
router.get("/redeem-request", apiAuthentication, (req, res) => (new RedeemRequestController()).index({
    request: req,
    response: res
}))
router.get("/redeem-request/:id", apiAuthentication, (req, res) => (new RedeemRequestController()).show({
    request: req,
    response: res
}))
router.post("/redeem-request", apiAuthentication, (req, res) => (new RedeemRequestController()).store({
    request: req,
    response: res
}))
router.delete("/redeem-request/:id", apiAuthentication, (req, res) => (new RedeemRequestController()).destroy({
    request: req,
    response: res
}))

/*---------------------------------- Referral ROUTES ------------------------------*/
router.get("/referral", apiAuthentication, (req, res) => (new ReferralController()).index({
    request: req,
    response: res
}))
router.get("/referral/:id", apiAuthentication, (req, res) => (new ReferralController()).show({
    request: req,
    response: res
}))
router.post("/referral", checkApiToken, (req, res) => (new ReferralController()).store({
    request: req,
    response: res
}))

/*---------------------------------- Transaction ROUTES ------------------------------*/
router.get("/transaction", apiAuthentication, (req, res) => (new TransactionController()).index({
    request: req,
    response: res
}))
/*---------------------------------- Scan QR ROUTES ------------------------------*/
router.post("/scanned-qr-code", apiAuthentication, (req, res) => (new SettingController()).earnScanPoints({
    request: req,
    response: res
}))

/*---------------------------------- ConsentSubmission ROUTES ------------------------------*/
router.post("/consent-submission", apiAuthentication, (req, res) => (new ConsentSubmissionController()).store({
    request: req,
    response: res
}))
router.get("/consent-submission", apiAuthentication, (req, res) => (new ConsentSubmissionController()).index({
    request: req,
    response: res
}))

/*---------------------------------- SupportQuery ROUTES ------------------------------*/
router.post("/support-query", apiAuthentication, (req, res) => (new SupportQueryController()).store({
    request: req,
    response: res
}))

/*---------------------------------- RewardTier ROUTES ------------------------------*/
router.get("/reward-tier", apiAuthentication, (req, res) => (new RewardTierController()).index({
    request: req,
    response: res
}))

/*---------------------------------- Service ROUTES ------------------------------*/
router.get("/service", checkApiToken, (req, res) => (new ServiceController()).index({request: req, response: res}))

/*---------------------------------- Faq ROUTES ------------------------------*/
router.get("/faq", checkApiToken, (req, res) => (new FaqController()).index({request: req, response: res}))

/*---------------------------------- AppUpdate ROUTES------------------------------*/
router.get("/app-updates", checkApiToken, (req, res) => (new AppUpdateController()).index({
    request: req,
    response: res
}))

/*----------------------------------  Notification Routes  ------------------------------*/
router.get('/notifications', apiAuthentication, (req, res) => (new NotificationController()).index({
    request: req,
    response: res
}))
router.get('/get-unread-count', apiAuthentication, (req, res) => (new NotificationController()).getUnreadCount({
    request: req,
    response: res
}))
router.post('/mark-all-read', apiAuthentication, (req, res) => (new NotificationController()).markAllRead({
    request: req,
    response: res
}))
router.post('/mark-single-read/:id', apiAuthentication, (req, res) => (new NotificationController()).markSingleRead({
    request: req,
    response: res
}))
router.post('/send-test-notification', apiAuthentication, (req, res) => (new NotificationController()).sendTestNotification({
    request: req,
    response: res
}))

/*---------------------------------- Attachments ROUTES ------------------------------*/
router.post('/upload-attachments', apiAuthentication, (req, res) => (new UserController()).uploadAttachments({
    request: req,
    response: res
}))


/*----------------------------------   Lookups Routes  ------------------------------*/
router.get('/lookup', (req, res) => (new LookupController()).index({request: req, response: res}))


/*----------------------------------   Setting Routes  ------------------------------*/
router.get('/setting', apiAuthentication, (req, res) => (new SettingController()).index({
    request: req,
    response: res
}))

/*---------------------------------- Page ROUTES------------------------------*/
router.get("/page", checkApiToken, (req, res) => (new PageController()).index({request: req, response: res}))
router.get("/page/:slug", checkApiToken, (req, res) => (new PageController()).getRecordBySlug({
    request: req,
    response: res
}))

/*----------------------------------   OTP Routes  ------------------------------*/
router.post('/send-otp/mail', checkApiToken, (req, res) => (new UserOTPController()).store({
    request: req,
    response: res
}))
router.post('/verify-otp/register', checkApiToken, (req, res) => (new UserOTPController()).verifyOTPRegister({
    request: req,
    response: res
}))
router.post('/verify-otp/forgot-password', checkApiToken, (req, res) => (new UserOTPController()).verifyOTPForgotPassword({
    request: req,
    response: res
}))


/* User Configure Account Routes */
router.post('/', checkApiToken, upload.any(), (req, res) => (new UserController()).store({request: req, response: res}))
router.post('/login', checkApiToken, (req, res) => (new UserController()).login({request: req, response: res}))
router.patch('/device-token', apiAuthentication, (req, res) => (new UserApiTokenController()).update({
    request: req,
    response: res
}))
router.post('/social-login', checkApiToken, (req, res) => (new UserController()).socialLogin({
    request: req,
    response: res
}))
router.patch('/', apiAuthentication, (req, res) => (new UserController()).update({request: req, response: res}))
router.post('/toggle-notification', apiAuthentication, (req, res) => (new UserController()).toggleNotification({
    request: req,
    response: res
}))
router.get('/', apiAuthentication, (req, res) => (new UserController()).getMyProfile({request: req, response: res}))
router.post('/forgot-password', checkApiToken, (req, res) => (new UserController()).forgotPassword({
    request: req,
    response: res
}))
router.post('/change-password', apiAuthentication, (req, res) => (new UserController()).changePassword({
    request: req,
    response: res
}))
router.post('/set-password', OTPTokenAuthentication.authenticate, (req, res) => (new UserController()).setNewPassword({
    request: req,
    response: res
}))
router.post('/update-device-token', apiAuthentication, (req, res) => (new UserController()).updateDeviceToken({
    request: req,
    response: res
}))
router.post('/logout', apiAuthentication, (req, res) => (new UserController()).logout({request: req, response: res}))
router.delete('/', checkApiToken, apiAuthentication, (req, res) => (new UserController()).deleteAccount({
    request: req,
    response: res
}))
router.post('/forgot-password-link', checkApiToken, (req, res) => (new AdminUserController()).forgotPassword({
    request: req,
    response: res
}))


module.exports = router;