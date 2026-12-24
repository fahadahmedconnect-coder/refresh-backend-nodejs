const {USER_UPLOAD_DIRECTORY} = require("./constants")

const ROLES = {
    ADMIN: 'ADMIN',
    USER: 'USER',
    PROVIDER: 'PROVIDER',
    STAFF: 'STAFF'
}


const UPLOAD_DIRECTORY = {
    USER: "user",
}

const UPLOAD_DIRECTORY_MAPPING = {
    [UPLOAD_DIRECTORY.USER]: 'user',
}

const LOGIN_TYPE = {
    CUSTOM: "custom",
    GOOGLE: "google",
    APPLE: 'apple',
    FACEBOOK: 'facebook'
}

const API_TOKENS_ENUM = {
    ACCESS: "ACCESS",
    RESET: 'RESET'
}

const OTP_VERIFICATION_TYPE = {
    EMAIL: 'EMAIL',
    MOBILE_NO: 'MOBILE_NO'
}


const SETTING_ENUM = {
    PRIVACY_POLICY: 'privacy-policy',
    TERMS_AND_CONDITION: 'terms-and-condition'
}

const SETTING_MAPPING_ENUM = {
    'privacy-policy': SETTING_ENUM.PRIVACY_POLICY,
    'terms-and-condition': SETTING_ENUM.TERMS_AND_CONDITION,
}


const CHAT_ROOM_STATUS_ENUM = {
    PENDING: 'pending',
    ACCEPTED: 'accepted',
    REJECTED: 'rejected'
}

const MESSAGE_TYPE_ENUM = {
    TEXT: 'TEXT',
    FILE: 'FILE',
    BADGE: 'BADGE'
}
const CHAT_ROOM_TYPE_ENUM = {
    SINGLE: 'single',
    GROUP: 'group'
}
const NOTIFICATION_TYPES = {
    CHAT_MESSAGE: "chat_message",
    ADMIN_NOTIFICATION: "admin_notification",
    SCHEDULED_NOTIFICATION: "scheduled_notification",
    SUPPORT_TICKET_RESOLVED: "support_ticket_resolved",
    MEDICATION_PROGRAM_REQUEST_ACCEPTED: "medication_program_request_accepted",
    MEDICATION_PROGRAM_REQUEST_REJECTED: "medication_program_request_rejected",
    ORDER_PLACED: "order_placed",
    MEDICATION_PAYMENT_REMINDER: "medication_payment_reminder",
    REFERRAL_SUBMITTED: "referral_submitted",
    REFERRAL_BOOKING_CONFIRMED: "referral_booking_confirmed",
    REFERRAL_REWARD_AWARDED: "referral_reward_awarded",
    REFILL_REMINDER: "refill_reminder",
    REFILL_CREATED: "refill_created",
    // Payment notifications
    PAYMENT_SUCCESS: "payment_success",
    PAYMENT_FAILED: "payment_failed",
    PAYMENT_REFUNDED: "payment_refunded",
    // Order status notifications (Pharmetika)
    ORDER_SUBMITTED: "order_submitted",
    ORDER_PROCESSING: "order_processing",
    ORDER_SHIPPING: "order_shipping",
    ORDER_DELIVERED: "order_delivered",
    // Workflow notifications
    WORKFLOW_NOTIFICATION: "workflow_notification",
}
const SUPPORT_QUERY_STATUS = {
    SUBMITTED: 10,
    COMPLETED: 20
}
const TRANSACTION_REFERENCE_TYPE = {
    REFERRAL: 10,
    SCAN: 20,
    REDEEM: 30,
    REWARD: 40,
    REWARD_REDEEM: 50,
    STREAK: 60
}
const TRANSACTION_TYPE = {
    DEBIT: "debit",
    CREDIT: "credit"
}
const TRANSACTION_STATUS = {
    SUCCESS: 10
}
const REFERRAL_STATUS = {
    FORM_SENT: 10,
    FORM_FILLED: 20,
    BOOKING_CONFIRMED: 30,
    REWARDS_EARNED: 40
}
const REDEEM_REQUEST_STATUS = {
    PENDING: 10,
    COMPLETED: 20,
    REJECTED: 30
}
const INPUT_TYPE = {
    TEXT: 10,
    SINGLE_SELECT: 20,
    MULTI_SELECT: 30
}
const MEDICATION_PROGRAM_STATUS = {
    REQUESTED: 10,
    ACCEPTED: 20,
    REJECTED: 30
}
const CONSENT_SUBMISSION_STATUS = {
    PENDING: 10,
    APPROVED: 20,
    REJECTED: 30
}
const ORDER_STATUS = {
    PAYMENT_PENDING: 10,
    PAID: 20,
    PENDING_APPROVAL: 30,
    APPROVED: 40,
    OVERDUE: 50,
    CANCELLED: 60
}
const ORDER_PAYMENT_STATUS = {
    PENDING: 10,
    PAID: 20,
    FAILED: 30,
    REFUNDED: 40,
    VOIDED: 50,
    CHARGEBACK: 60
}
const REMINDER_DAYS = [0, 3, 7, 10]

const REFILL_INTERVAL = {
    '2_WEEKS': '2_WEEKS',
    '4_WEEKS': '4_WEEKS',
    '6_WEEKS': '6_WEEKS',
    '8_WEEKS': '8_WEEKS',
    '10_WEEKS': '10_WEEKS',
    '12_WEEKS': '12_WEEKS',
    // Legacy support
    WEEKLY: 'WEEKLY',
    MONTHLY: 'MONTHLY',
    TEST: 'TEST'  // For testing - immediate
}

const REFILL_INTERVAL_DAYS = {
    '2_WEEKS': 14,
    '4_WEEKS': 28,
    '6_WEEKS': 42,
    '8_WEEKS': 56,
    '10_WEEKS': 70,
    '12_WEEKS': 84,
    // Legacy support
    WEEKLY: 7,
    MONTHLY: 30,
    TEST: 0  // 0 days = immediate (for testing)
}

const NOTIFICATION_TARGET_TYPE = {
    ALL: 'all',
    USERS: 'users',
    LOCATIONS: 'locations'
}

const ACTIVITY_TYPES = {
    // Orders
    ORDER_PLACED: 'ORDER_PLACED',
    ORDER_PAID: 'ORDER_PAID',
    ORDER_APPROVED: 'ORDER_APPROVED',
    ORDER_CANCELLED: 'ORDER_CANCELLED',
    ORDER_REFILL_CREATED: 'ORDER_REFILL_CREATED',
    REFILL_REMINDER_SENT: 'REFILL_REMINDER_SENT',

    // Medication Program
    MED_PROGRAM_REQUESTED: 'MED_PROGRAM_REQUESTED',
    MED_PROGRAM_ACCEPTED: 'MED_PROGRAM_ACCEPTED',
    MED_PROGRAM_REJECTED: 'MED_PROGRAM_REJECTED',

    // Referrals
    REFERRAL_SUBMITTED: 'REFERRAL_SUBMITTED',
    REFERRAL_FORM_FILLED: 'REFERRAL_FORM_FILLED',
    REFERRAL_BOOKING_CONFIRMED: 'REFERRAL_BOOKING_CONFIRMED',
    REFERRAL_REWARDS_EARNED: 'REFERRAL_REWARDS_EARNED',

    // Redeem
    REDEEM_REQUESTED: 'REDEEM_REQUESTED',
    REDEEM_COMPLETED: 'REDEEM_COMPLETED',

    // User
    USER_REGISTERED: 'USER_REGISTERED',
    USER_LOGIN: 'USER_LOGIN',

    // Support
    SUPPORT_QUERY_SUBMITTED: 'SUPPORT_QUERY_SUBMITTED'
}

module.exports = {
    ROLES,
    LOGIN_TYPE,
    API_TOKENS_ENUM,
    OTP_VERIFICATION_TYPE,
    UPLOAD_DIRECTORY,
    UPLOAD_DIRECTORY_MAPPING,
    SETTING_ENUM,
    SETTING_MAPPING_ENUM,
    CHAT_ROOM_STATUS_ENUM,
    MESSAGE_TYPE_ENUM,
    CHAT_ROOM_TYPE_ENUM,
    NOTIFICATION_TYPES,
    SUPPORT_QUERY_STATUS,
    TRANSACTION_REFERENCE_TYPE,
    TRANSACTION_TYPE,
    TRANSACTION_STATUS,
    REFERRAL_STATUS,
    REDEEM_REQUEST_STATUS,
    INPUT_TYPE,
    MEDICATION_PROGRAM_STATUS,
    CONSENT_SUBMISSION_STATUS,
    ORDER_STATUS,
    ORDER_PAYMENT_STATUS,
    REMINDER_DAYS,
    NOTIFICATION_TARGET_TYPE,
    ACTIVITY_TYPES,
    REFILL_INTERVAL,
    REFILL_INTERVAL_DAYS
}