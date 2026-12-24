const {v4: uuidv4} = require('uuid');
const _ = require("lodash")
const randomstring = require("randomstring");
const moment = require("moment")

const {generateHash, generateCode, isPseudoEmail} = require("../Helper");
const RestModel = require("./RestModel")
const ResetPassword = require("./ResetPassword")
const emailHandler = require("../Libraries/EmailHandler/EmailHandler");
const {LOGIN_TYPE, API_TOKENS_ENUM, ROLES, ACTIVITY_TYPES} = require('../config/enum');
const constants = require('../config/constants');
const {Sequelize, locations, user_streaks, streaks, user_badges, badges} = require('../Database');
const {Op} = require("sequelize");


class User extends RestModel {

    constructor() {
        super("users")
    }

    softdelete() {
        return true;
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */

    getFields() {
        return [
            'firstname', 'lastname', 'name', 'username', 'email', 'mobile_no', 'password',
            'image_url', 'is_mobile_verify', 'mobile_verifyAt', 'is_email_verify', 'email_verifyAt',
            'status', 'is_activated', 'is_blocked', 'login_type', 'platform_type', 'platform_id', 'is_licensed',
            'createdAt', 'updatedAt', 'deletedAt', 'dob', 'code', 'license_number', 'npi_number', 'dea_number', 'provider_id', 'location_id',
            // Pharmetika patient fields
            'gender', 'address_line_1', 'city', 'state', 'postal_code', 'country',
            'height_cm', 'weight_kg', 'allergies', 'no_known_allergies', 'diagnoses',
            'credential'
        ];
    }


    showColumns() {
        return [
            'id', 'user_type', 'firstname', 'lastname', 'name', 'username',
            'email', 'mobile_no', 'image_url', 'is_mobile_verify', 'mobile_verifyAt', 'is_email_verify', 'email_verifyAt',
            'status', 'is_activated', 'login_type', 'platform_type', 'platform_id', 'provider_id', 'is_licensed',
            'is_blocked', 'createdAt', 'total_referrals', 'total_points', 'dob', 'code', 'license_number', 'npi_number', 'dea_number', 'location_id',
            // Pharmetika patient fields
            'gender', 'address_line_1', 'city', 'state', 'postal_code', 'country',
            'height_cm', 'weight_kg', 'allergies', 'no_known_allergies', 'diagnoses',
            'credential'
        ];
    }

    /**
     * Check if user has a real email (not a pseudo-email)
     * @param {Object} user - User object with email property
     * @returns {boolean}
     */
    hasRealEmail(user) {
        return user && user.email && !isPseudoEmail(user.email);
    }

    /**
     * omit fields from update request
     */
    exceptUpdateField() {
        return [
            'id', 'user_type',
            'email', 'is_email_verify', 'email_verifyAt', 'is_mobile_verify', 'mobile_verifyAt',
            'login_type', 'platform_type', 'platform_id',
            'createdAt', 'total_referrals', 'total_points', 'code'
        ];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} id
     */
    async indexQueryHook(query, request, id = {}) {
        query.include = [
            {
                model: this.getModel(),
                as: "user_provider",
                required: false,
                paranoid: false,
                attributes: ["id", "firstname", "lastname", "image_url", "license_number", "npi_number", "dea_number"]
            },
            {
                model: locations,
                as: "user_location",
                required: false,
                paranoid: false,
                attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
            }
        ];
        query.where = {
            user_type: ROLES.USER,
            deletedAt: null
        }
        if (request.user.user_type == ROLES.PROVIDER) {
            query.where = {
                ...query.where,
                provider_id: request.user.id
            }
        }
        if (request.query.search) {
            const searchQuery = request?.query?.search
            query.where = {
                ...query.where,
                [Op.or]: [
                    {firstname: {[Op.like]: `%${searchQuery}%`}},
                    {lastname: {[Op.like]: `%${searchQuery}%`}},
                    {name: {[Op.like]: `%${searchQuery}%`}},
                    {email: {[Op.like]: `%${searchQuery}%`}},
                    {mobile_no: {[Op.like]: `%${searchQuery}%`}},
                    Sequelize.where(
                        Sequelize.fn('CONCAT', Sequelize.col('users.firstname'), ' ', Sequelize.col('users.lastname')),
                        {[Op.like]: `%${searchQuery}%`}
                    )
                ]
            }
        }
        if (request.query.is_blocked) {
            query.where = {
                ...query.where,
                is_blocked: request.query.is_blocked
            }
        }
        if (request.query.provider_id) {
            query.where = {
                ...query.where,
                provider_id: request.query.provider_id
            }
        }
        if (request.query.location_id) {
            let location_ids = JSON.parse(request.query.location_id);
            location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];

            query.where = {
                ...query.where,
                location_id: {[Op.in]: location_ids}
            }
        }
    }

    async singleQueryHook(query, request, id = {}) {
        query.include = [
            {
                model: this.getModel(),
                as: "user_provider",
                required: false,
                paranoid: false,
                attributes: ["id", "firstname", "lastname", "image_url", "license_number", "npi_number", "dea_number"]
            },
            {
                model: locations,
                as: "user_location",
                required: false,
                paranoid: false,
                attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
            }
        ];
    }

    /**
     * Hook for manipulate data input before add data is execute
     * @param {adonis request object} request
     * @param {payload object} params
     */
    async beforeCreateHook(request, params) {
        params.user_type = ROLES.USER;
        params.username = params.name;
        params.password = generateHash(params.password)
        params.login_type = LOGIN_TYPE.CUSTOM
        params.platform_type = LOGIN_TYPE.CUSTOM
        params.platform_id = null
        params.code = await this.getUniqueReferralCode();
        params.createdAt = new Date();
    }

    async getUniqueReferralCode() {
        let existingUser;
        let unique_code;

        do {
            unique_code = generateCode();
            existingUser = await this.getRecordByCondition({}, {code: unique_code});
        } while (existingUser);

        return unique_code;
    }

    /**
     * Hook for execute command after add public static function called
     * @param {saved record object} record
     * @param {controller request object} request
     * @param {payload object} params
     */
    async afterCreateHook(record, request, params) {
        // OTP is now sent only when user selects method via /send-otp/mail endpoint

        /* log user registration activity */
        try {
            const UserActivity = require('./UserActivity');
            await UserActivity.instance().logActivity(request, {
                user_id: record.id,
                location_id: record.location_id || null,
                activity_type: ACTIVITY_TYPES.USER_REGISTERED,
                reference_type: 'users',
                reference_id: record.id,
                metadata: {
                    email: record.email,
                    login_type: record.login_type
                }
            });
        } catch (error) {
            console.error("Failed to log user registration activity:", error);
        }

        return;
    }

    /**
     * Hook for manipulate data input before update data is execute
     * @param {adonis request object} request
     * @param {payload object} params
     * @param {integer} int
     */
    async beforeEditHook(request, params, id) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });

        if (request?.image_url) {
            params.image_url = request.image_url;
        }

        // Handle allergies - accept string (comma-separated) or array, store as comma-separated string
        if ('allergies' in params) {
            let allergiesArray = [];

            if (typeof params.allergies === 'string') {
                // Parse comma-separated string
                allergiesArray = params.allergies
                    .split(',')
                    .map(a => a.trim())
                    .filter(a => a.length > 0);
            } else if (Array.isArray(params.allergies)) {
                allergiesArray = params.allergies.filter(a => a && a.length > 0);
            }

            if (allergiesArray.length === 0) {
                params.no_known_allergies = true;
                params.allergies = null;
            } else {
                params.no_known_allergies = false;
                // Store as comma-separated string
                params.allergies = allergiesArray.join(',');
            }
        }
    }

    async socialLogin(request) {
        let user;
        let params = request.body;

        if (!_.isEmpty(params.email)) {
            user = await this.getUserByEmail(params.email);
        }
        if (_.isEmpty(user)) {
            user = await this.getUserByPlatformID(params.platform_type, params.platform_id);
        }

        //add new user
        if (_.isEmpty(user)) {
            let password = randomstring.generate(8);
            user = await this.orm.create({
                user_type: ROLES.USER,
                name: params.name,
                firstname: params.firstname || null,
                lastname: params.lastname || null,
                email: params.email,
                mobile_no: params.mobile_no,
                image_url: _.isEmpty(params.image_url) ? null : params.image_url,
                username: params.name,
                password: password,
                code: await this.getUniqueReferralCode(),
                is_activated: true,
                is_email_verify: true,
                email_verifyAt: new Date(),
                is_mobile_verify: true,
                mobile_verifyAt: new Date(),
                login_type: params.platform_type,
                platform_type: request.body.platform_type,
                platform_id: request.body.platform_id,
                createdAt: new Date()
            });

        } else {

            //update user
            let updateParams = {
                updated_at: new Date()
            };
            if (!_.isEmpty(params.name)) {
                user.name = updateParams.name = params.name
                user.username = updateParams.username = params.name
            }
            if (!_.isEmpty(params.firstname) && !_.isEmpty(params.lastname)) {
                user.firstname = updateParams.firstname = params.firstname
                user.lastname = updateParams.lastname = params.lastname
            }
            if (!_.isEmpty(params.image_url))
                user.image_url = updateParams.image_url = params.image_url

            // Upgrade pseudo-email to real email if provided
            if (!_.isEmpty(params.email) && isPseudoEmail(user.email) && !isPseudoEmail(params.email)) {
                user.email = updateParams.email = params.email
            }

            await this.orm.update(updateParams, {
                where: {
                    id: user.id
                }
            })
        }
        return user;
    }


    async getUserByEmail(email) {
        let query = await this.orm.findOne({
            where: {
                email: email,
                deletedAt: null
            },
            include: [
                {
                    model: locations,
                    as: "user_location",
                    required: false,
                    paranoid: false,
                    attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
                }
            ]
        })
        return !_.isEmpty(query) ? query.toJSON() : {};
    }

    async getUserByID(user_id) {
        let query = await this.orm.findOne({
            where: {
                id: user_id,
                deletedAt: null,
            },
            include: [
                {
                    model: locations,
                    as: "user_location",
                    required: false,
                    paranoid: false,
                    attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
                }
            ],
            raw: true,
            nest: true
        });
        return query;
    }

    async getUserByMobileNo(mobile_no) {
        let query = await this.orm.findOne({
            where: {
                mobile_no: mobile_no,
                deletedAt: null
            }
        })
        return !_.isEmpty(query) ? query.toJSON() : {};
    }

    async getUserByPlatformID(platform_type, platform_id) {
        let query = await this.orm.findOne({
            where: {
                platform_type: platform_type,
                platform_id: platform_id,
                deletedAt: null
            },
            include: [
                {
                    model: locations,
                    as: "user_location",
                    required: false,
                    paranoid: false,
                    attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
                }
            ],
            order: [['createdAt', 'DESC']]
        })
        return !_.isEmpty(query) ? query.toJSON() : {};
    }

    async forgotPassword(record) {
        let resetPasswordToken = encodeURI(record.id + '|' + moment().valueOf());
        resetPasswordToken = Buffer.from(resetPasswordToken).toString('base64')
        await ResetPassword.instance().createRecord(record.email, resetPasswordToken)

        //send reset password email
        await emailHandler.forgotPassword(record.email, resetPasswordToken);
        return true;
    }

    async getUserByApiToken(api_token, type = API_TOKENS_ENUM.ACCESS) {
        let query = await this.orm.findOne({
            where: {
                user_type: ROLES.USER
            },
            include: [
                {
                    model: locations,
                    as: "user_location",
                    required: false,
                    paranoid: false,
                    attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
                },
                {
                    model: UserApiToken.instance().getModel(),
                    where: {
                        api_token: api_token,
                        type: type,
                        deletedAt: null
                    },
                    order: [['createdAt', 'DESC']]
                },
            ]
        })

        return _.isEmpty(query) ? {} : _.isEmpty(query.toJSON()?.user_api_tokens) ? {} : query.toJSON();
    }

    async updateUser(condition, data) {
        await this.orm.update(data, {
            where: condition
        });
        return true;
    }

    async verifySocial(request, user_id) {
        await this.orm.update(
            {
                email_verifyAt: new Date(),
                is_email_verify: true,
                mobile_verifyAt: new Date(),
                is_mobile_verify: true,
            },
            {
                where: {
                    id: user_id,
                    deletedAt: null
                }
            })
        return true;
    }

    async verifyMobile(request, user_id) {
        await this.orm.update(
            {
                mobile_verifyAt: new Date(),
                is_mobile_verify: true,
            },
            {
                where: {
                    id: user_id,
                    deletedAt: null
                }
            })
        return true;
    }

    async verifyEmail(request, user_id) {
        await this.orm.update(
            {
                email_verifyAt: new Date(),
                is_email_verify: true,
            },
            {
                where: {
                    id: user_id,
                    deletedAt: null
                }
            })
        return true;
    }

    async getResetPassReq(reset_password_token) {
        const token = await ResetPassword.instance().getRecordByResetPasswordToken(reset_password_token);
        if (_.isEmpty(token)) return {};

        let query = await this.orm.findOne({
            where: {
                email: token.email,
                deletedAt: null
            },
            raw: true
        })

        if (_.isEmpty(query)) return {}

        query.reset_passwords = token
        return query;
    }

    async updateResetPassword(user, params) {
        let new_password = generateHash(params.newPassword)
        await this.orm.update({
            password: new_password
        }, {
            where: {
                email: user.email
            }
        })
        await ResetPassword.instance().deleteResetPassToken(user.email, params.resetPassToken);
        return true;
    }


    async getMyProfile(request) {
        const record = await this.orm.findOne({
            where: {
                id: request.user.id,
                deletedAt: null
            },
            include: [
                {
                    model: locations,
                    as: "user_location",
                    required: false,
                    paranoid: false,
                    attributes: ["id", "name", "address", "scan_qr_value", "scan_points"]
                }
            ]
        })

        if (_.isEmpty(record)) return {};

        const profile = record.toJSON();

        // Get streaks summary
        const userStreaks = await user_streaks.findAll({
            where: {
                user_id: request.user.id,
                deletedAt: null
            },
            include: [{
                model: streaks,
                as: 'streak',
                where: { is_active: true, deletedAt: null },
                attributes: ['id', 'name', 'slug', 'icon', 'target_count', 'target_unit', 'reward_points']
            }],
            order: [['status', 'ASC'], ['updatedAt', 'DESC']]
        });

        // Get badges summary
        const earnedBadges = await user_badges.findAll({
            where: {
                user_id: request.user.id,
                deletedAt: null
            },
            include: [{
                model: badges,
                as: 'badge',
                where: { is_active: true, deletedAt: null },
                attributes: ['id', 'name', 'slug', 'icon', 'badge_type']
            }],
            order: [['earned_at', 'DESC']],
            limit: 10
        });

        const totalBadges = await badges.count({
            where: { is_active: true, deletedAt: null }
        });

        // Add streaks to profile
        profile.streaks = {
            total: userStreaks.length,
            in_progress: userStreaks.filter(s => s.status === 'in_progress').length,
            completed: userStreaks.filter(s => s.status === 'completed').length,
            items: userStreaks.map(us => ({
                id: us.streak?.id,
                name: us.streak?.name,
                icon: us.streak?.icon,
                current_count: us.current_count,
                target_count: us.streak?.target_count,
                target_unit: us.streak?.target_unit,
                progress_percent: Math.min(100, Math.round((us.current_count / us.streak?.target_count) * 100)),
                status: us.status,
                reward_points: us.streak?.reward_points
            }))
        };

        // Add badges to profile
        profile.badges = {
            total: totalBadges,
            earned: earnedBadges.length,
            items: earnedBadges.map(ub => ({
                id: ub.badge?.id,
                name: ub.badge?.name,
                icon: ub.badge?.icon,
                background_color: ub.badge?.background_color || '#FFD700',
                badge_type: ub.badge?.badge_type,
                earned_at: ub.earned_at
            }))
        };

        return profile;
    }

    async validateUser(user_id) {
        const record = await this.orm.findOne({
            where: {
                id: user_id,
                user_type: ROLES.USER,
                is_activated: true,
                is_blocked: false,
                deletedAt: null
            }
        })
        return _.isEmpty(record) ? {} : record.toJSON()
    }

    async toggleNotification(user_id) {
        await this.orm.update({
            push_notification: Sequelize.literal('case when push_notification=0 then 1 else 0 end')
        }, {
            where: {
                id: user_id
            }
        })
        return;
    }

    /**
     * Hook for execute command after edit
     * @param {updated record object} record
     * @param {adonis request object} request
     * @param {payload object} params
     */
    async afterEditHook(record, request, params) {

    }

    /**
     * Hook for execute command before delete
     * @param {adonis request object} request
     * @param {payload object} params
     * @param {integer} id
     */
    async beforeDeleteHook(request, params, id) {

    }

    /**
     * Hook for execute command after delete
     * @param {adonis request object} request
     * @param {payload object} params
     * @param {integer} id
     */
    async afterDeleteHook(request, params, id) {
        await UserApiToken.instance().deleteRecord(id);
        await UserOTP.instance().deleteRecord(request.user.email, request.user.mobile_no)
    }

    /**
     * Hook for manipulate query of datatable result
     * @param {current mongo query} query
     * @param {adonis request object} request
     */
    async datatable_query_hook(query, request) {

    }


}

module.exports = User;

const UserApiToken = require('./UserApiToken');
const UserOTP = require('./UserOTP');

