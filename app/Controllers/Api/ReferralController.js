const {validateAll, extractFields} = require("../../Helper");
const RestController = require("../RestController");
const {
    REFERRAL_STATUS,
    TRANSACTION_STATUS,
    TRANSACTION_TYPE,
    TRANSACTION_REFERENCE_TYPE,
    NOTIFICATION_TYPES,
    ACTIVITY_TYPES
} = require("../../config/enum");
const Transaction = require("../../Models/Transaction");
const User = require("../../Models/User");
const Setting = require("../../Models/Setting");
const UserTier = require("../../Models/UserTier");
const UserActivity = require("../../Models/UserActivity");
const StreakService = require("../../Services/StreakService");
const {referral_timelines, sequelize} = require("../../Database");
const transaction = require("lodash/seq");
const Notification = require("../../Models/Notification");
const Referral = require("../../Models/Referral");
const _ = require("lodash");

class ReferralController extends RestController {
    constructor() {
        super('Referral');
        this.resource = "Referral";
        this.request;
        this.response;
        this.params = {};
    }

    /**
     * This function is used for validate restfull request
     * @param $action
     * @param string $slug
     * @return validator response
     */
    async validation(action, slug = '') {
        let validator = [];
        let rules;
        switch (action) {
            case "store":
                rules = {
                    "first_name": "required",
                    //"last_name": "required",
                    //"dob": "required",
                    //"phone": "required",
                    //"email": "required",
                    //"location": "required"
                }
                validator = await validateAll(this.request.body, rules)
                break;
            case "update":
                rules = {
                    "status": "required|in:" + REFERRAL_STATUS.BOOKING_CONFIRMED + "," + REFERRAL_STATUS.REWARDS_EARNED
                }
                validator = await validateAll(this.request.body, rules);
                break;
        }
        return validator;
    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async beforeIndexLoadModel() {

    }

    /**
     * This function loads before response send to client
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async afterIndexLoadModel() {

    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async beforeStoreLoadModel() {
        if (this.request.body?.referral_code && this.request.body?.referral_code != "") {
            const user = await User.instance().getRecordByCondition(this.request, {
                code: this.request.body.referral_code,
                deletedAt: null
            });
            if (user) {
                // Check for self-referral (user trying to refer themselves)
                const formEmail = this.request.body.email?.toLowerCase()?.trim();
                const formPhone = this.request.body.phone?.trim();
                const userEmail = user.email?.toLowerCase()?.trim();
                const userPhone = user.mobile_no?.trim();

                if ((formEmail && userEmail && formEmail === userEmail) ||
                    (formPhone && userPhone && formPhone === userPhone)) {
                    this.__is_error = true;
                    return this.sendResponse(200, "You cannot refer yourself", {});
                }

                // Check for duplicate referral (same email or phone already referred)
                let existingReferral = null;
                if (formEmail) {
                    existingReferral = await Referral.instance().getRecordByCondition(this.request, {
                        email: formEmail,
                        deletedAt: null
                    });
                }
                if (!existingReferral && formPhone) {
                    existingReferral = await Referral.instance().getRecordByCondition(this.request, {
                        phone: formPhone,
                        deletedAt: null
                    });
                }
                if (existingReferral) {
                    this.__is_error = true;
                    return this.sendResponse(200, "This person has already been referred", {});
                }

                const setting = await Setting.instance().getLastRecord();
                this.request.body.referral_user_id = user.id;
                this.request.body.location_id = user.location_id;
                this.request.body.points_rewarded = setting.referral_points;
            }
            this.request.body.lead_id = this.request.body?.id || null;
        } else {
            this.__is_error = true;
            return this.sendResponse(200, "referral not found", {});
        }
    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async afterStoreLoadModel(record) {
        if (record.referral_user_id) {
            await Notification.instance().createRecord(this.request, {
                user_id: record.referral_user_id,
                type: NOTIFICATION_TYPES.REFERRAL_SUBMITTED,
                title: "🎉 New Referral Alert!",
                message: `You've just received a referral from ${record.first_name}! Check it out and see how it can benefit you.`,
                payload: {
                    ref_type: NOTIFICATION_TYPES.REFERRAL_SUBMITTED,
                    ref_id: record.id.toString()
                }
            });
            /* log activity - form filled by referred person */
            await UserActivity.instance().logActivity(this.request, {
                user_id: record.referral_user_id,
                location_id: record.location_id || null,
                activity_type: ACTIVITY_TYPES.REFERRAL_FORM_FILLED,
                reference_type: 'referrals',
                reference_id: record.id,
                metadata: {
                    first_name: record.first_name,
                    email: record.email,
                    phone: record.phone
                }
            });
            /* log activity - referral submitted to referrer */
            await UserActivity.instance().logActivity(this.request, {
                user_id: record.referral_user_id,
                location_id: record.location_id || null,
                activity_type: ACTIVITY_TYPES.REFERRAL_SUBMITTED,
                reference_type: 'referrals',
                reference_id: record.id,
                metadata: {
                    first_name: record.first_name,
                    points_rewarded: record.points_rewarded
                }
            });
        }
    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async beforeShowLoadModel() {

    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async afterShowLoadModel(record) {

    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async beforeUpdateLoadModel() {
        this.request.transaction = await sequelize.transaction();
    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async afterUpdateLoadModel(record) {
        if (this.request.body?.status && this.request.body?.status == REFERRAL_STATUS.BOOKING_CONFIRMED && record.referral_user_id) {
            // Check if reward already given for this referral
            const existingTransaction = await Transaction.instance().getRecordByCondition(this.request, {
                referral_id: record.id,
                reference_type: TRANSACTION_REFERENCE_TYPE.REFERRAL,
                deletedAt: null
            });
            if (existingTransaction) {
                // Reward already given, skip
                return;
            }

            const setting = await Setting.instance().getLastRecord();
            const user = await User.instance().getUserByID(record.referral_user_id);
            if (user) {
                await User.instance().getModel().increment(
                    {
                        total_referrals: 1,
                        total_points: setting.referral_points
                    }, {
                        where: {
                            id: record.referral_user_id
                        },
                        transaction: this.request.transaction
                    });
                /* add transaction */
                await Transaction.instance().createRecord(this.request, {
                    user_id: record.referral_user_id,
                    referral_id: record.id,
                    reference_type: TRANSACTION_REFERENCE_TYPE.REFERRAL,
                    transaction_type: TRANSACTION_TYPE.CREDIT,
                    previous_points: user.total_points,
                    new_points: user.total_points + setting.referral_points,
                    transaction_points: setting.referral_points,
                    status: TRANSACTION_STATUS.SUCCESS,
                    description: `Credit of points ${setting.referral_points} through referral ref#${record.id}`
                });
                /* add timeline */
                await referral_timelines.create({
                    referral_id: record.id,
                    status: REFERRAL_STATUS.REWARDS_EARNED
                }, {transaction: this.request.transaction});
                /* check reward tiers */
                user.total_referrals = user.total_referrals + 1;
                user.total_points = user.total_points + setting.referral_points;
                //await UserTier.instance().manageUserTier(this.request, user)

                /* log activity - booking confirmed */
                await UserActivity.instance().logActivity(this.request, {
                    user_id: record.referral_user_id,
                    location_id: record.location_id || null,
                    activity_type: ACTIVITY_TYPES.REFERRAL_BOOKING_CONFIRMED,
                    reference_type: 'referrals',
                    reference_id: record.id,
                    metadata: {status: REFERRAL_STATUS.BOOKING_CONFIRMED}
                });

                /* log activity - rewards earned */
                await UserActivity.instance().logActivity(this.request, {
                    user_id: record.referral_user_id,
                    location_id: record.location_id || null,
                    activity_type: ACTIVITY_TYPES.REFERRAL_REWARDS_EARNED,
                    reference_type: 'referrals',
                    reference_id: record.id,
                    metadata: {
                        points_earned: setting.referral_points,
                        new_total_points: user.total_points + setting.referral_points
                    }
                });
            }
        }
        console.log("transaction:", this.request.transaction)
        if (this.request.transaction) {
            await this.request.transaction.commit();
        }
    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async beforeDestroyLoadModel() {

    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async afterDestoryLoadModel() {

    }

    async store({request, response}) {
        try {
            this.request = request;
            this.response = response;
            //validation
            if (_.isFunction(this.validation)) {
                let validator = await this.validation("store");
                if (!_.isEmpty(validator) && validator.fails()) {
                    this.sendError(
                        this.setValidatorMessagesResponse(validator),
                        {},
                        400
                    )
                    return;
                }
            }
            // before store hook
            if (_.isFunction(this.beforeStoreLoadModel)) {
                var hookResponse = await this.beforeStoreLoadModel();
                if (this.__is_error) {
                    return hookResponse;
                }
            }
            let record = await this.modal.createRecord(this.request, extractFields(this.request.body, this.modal.getFields()));
            let data = record;
            // after store hook
            if (_.isFunction(this.afterStoreLoadModel)) {
                var afterHookResponse = await this.afterStoreLoadModel(record);
                if (typeof afterHookResponse != 'undefined') {
                    record = afterHookResponse;
                }
            }
            this.__is_paginate = false;
            return this.sendResponse(
                200,
                'Store record successfully!.',
                {}
            );
        } catch (err) {
            console.log(err);
            return this.sendResponse(200,
                "Store record failed!",
                {}
            )
        }
    }

    async leadBookedTrigger({request, response}) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;
            const leadId = this.request.body.contact_id || this.request.body.id;
            if (!leadId) {
                return this.sendError("contact_id or id is required", {}, 400);
            }
            const referral = await this.modal.getRecordByCondition(this.request, {
                lead_id: leadId
            });
            if (!referral) {
                throw new Error("Lead not found");
            }
            if (!referral?.referral_user_id) {
                throw new Error("Referral not found");
            }
            if (referral.status == REFERRAL_STATUS.BOOKING_CONFIRMED) {
                throw new Error("Already Booked");
            }
            if (referral.status == REFERRAL_STATUS.REWARDS_EARNED) {
                throw new Error("Already Rewarded");
            }
            /* add timeline */
            await referral_timelines.create({
                referral_id: referral.id,
                status: REFERRAL_STATUS.BOOKING_CONFIRMED
            });
            /* update referral */
            await this.modal.updateRecord(this.request, {status: REFERRAL_STATUS.BOOKING_CONFIRMED}, referral.id)

            Notification.instance().createRecord(this.request, {
                user_id: referral.referral_user_id,
                type: NOTIFICATION_TYPES.REFERRAL_BOOKING_CONFIRMED,
                title: "🎉 Referral Booking Confirmed!",
                message: `Great news! Your referred user has successfully booked a service.`,
                payload: {
                    ref_type: NOTIFICATION_TYPES.REFERRAL_BOOKING_CONFIRMED,
                    ref_id: referral.id.toString()
                }
            });
            return this.sendResponse(200, "success", {});
        } catch (error) {
            console.log(error)
            return this.sendResponse(200, "success", {});
        }
    }

    async leadPurchasedTrigger({request, response}) {
        const transaction = await sequelize.transaction();
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;
            this.request.transaction = transaction;
            const leadId = this.request.body.contact_id || this.request.body.id;
            if (!leadId) {
                return this.sendError("contact_id or id is required", {}, 400);
            }
            const referral = await this.modal.getRecordByCondition(this.request, {
                lead_id: leadId
            });
            if (!referral) {
                throw new Error("Lead not found");
            }
            if (!referral?.referral_user_id) {
                throw new Error("Referral not found");
            }
            if (referral.status == REFERRAL_STATUS.REWARDS_EARNED) {
                throw new Error("Already Rewarded");
            }
            // Check if reward already given for this referral
            const existingTransaction = await Transaction.instance().getRecordByCondition(this.request, {
                referral_id: referral.id,
                reference_type: TRANSACTION_REFERENCE_TYPE.REFERRAL,
                deletedAt: null
            });
            if (existingTransaction) {
                // Reward already given, skip
                throw new Error("Already Rewarded");
            }

            const user = await User.instance().getUserByID(referral.referral_user_id);
            if (user) {
                await User.instance().getModel().increment(
                    {
                        total_referrals: 1,
                        total_points: referral.points_rewarded
                    }, {
                        where: {
                            id: referral.referral_user_id
                        },
                        transaction: this.request.transaction
                    });
                /* add transaction */
                await Transaction.instance().createRecord(this.request, {
                    user_id: referral.referral_user_id,
                    referral_id: referral.id,
                    reference_type: TRANSACTION_REFERENCE_TYPE.REFERRAL,
                    transaction_type: TRANSACTION_TYPE.CREDIT,
                    previous_points: user.total_points,
                    new_points: user.total_points + referral.points_rewarded,
                    transaction_points: referral.points_rewarded,
                    status: TRANSACTION_STATUS.SUCCESS,
                    description: `Credit of points ${referral.points_rewarded} through referral ref#${referral.id}`
                });
                /* add timeline */
                await referral_timelines.create({
                    referral_id: referral.id,
                    status: REFERRAL_STATUS.REWARDS_EARNED
                }, {transaction: this.request.transaction});
                /* update referral */
                await this.modal.updateRecord(this.request, {status: REFERRAL_STATUS.REWARDS_EARNED}, referral.id)
                /* check reward tiers */
                //user.total_referrals = user.total_referrals + 1;
                //user.total_points = user.total_points + referral.points_rewarded;
                // await UserTier.instance().manageUserTier(this.request, user)
            }
            await transaction.commit();
            this.request.transaction = null;
            Notification.instance().createRecord(this.request, {
                user_id: referral.referral_user_id,
                type: NOTIFICATION_TYPES.REFERRAL_REWARD_AWARDED,
                title: "🎉 Reward Earned!",
                message: `Congrats! You've received your reward for a successful referral. Keep sharing the love!`,
                payload: {
                    ref_type: NOTIFICATION_TYPES.REFERRAL_REWARD_AWARDED,
                    ref_id: referral.id.toString()
                }
            });

            // Update referral streaks (non-blocking)
            StreakService.instance().onActivity(this.request, referral.referral_user_id, 'referral').catch(err => {
                console.log('[STREAK] Referral streak update error:', err.message);
            });

            return this.sendResponse(200, "success", {});
        } catch (error) {
            console.log(error)
            if (this.request.transaction) {
                await transaction.rollback();
            }
            return this.sendResponse(200, "success", {});
        }
    }

}

module.exports = ReferralController;