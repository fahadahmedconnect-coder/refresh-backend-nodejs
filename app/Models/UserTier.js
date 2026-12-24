const _ = require("lodash");
const RestModel = require("./RestModel");
const {reward_tiers, Op} = require("../Database");

const {TRANSACTION_REFERENCE_TYPE, TRANSACTION_TYPE, TRANSACTION_STATUS} = require("../config/enum");

class UserTier extends RestModel {

    constructor() {
        super("user_tiers");
    }

    softdelete() {
        return true;
    }

    includeShow() {
        return [];
    }

    includeIndex() {
        return [
            {
                model: reward_tiers,
                as: "user_reward_tier",
                required: true,
                paranoid: false,
                attributes: ["id", "title", "description", "referral_count", "reward_points", "reward_service", "reward_service_cost", "icon_url"]
            }
        ];
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    getFields() {
        return ["user_id", "reward_tier_id", "points", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "user_id", "reward_tier_id", "points", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "user_id", "reward_tier_id", "points", "createdAt", "updatedAt", "deletedAt"];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    async beforeCreateHook(request, params) {

    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }


    async manageUserTier(request, user) {
        /* const user_id = user.id;
         const total_referrals = user.total_referrals;
         let achieved_tiers = (await this.orm.findAll({
             where: {
                 user_id: user_id
             },
             raw: true,
             attributes: ["reward_tier_id"]
         })).map((item) => {
             return item.reward_tier_id
         });
         let reward_data = await reward_tiers.findAll({
             where: {
                 id: {
                     [Op.notIn]: achieved_tiers
                 },
                 referral_count: {
                     [Op.lte]: total_referrals
                 }
             },
             raw: true
         });
         for (let reward of reward_data) {
             await User.instance().getModel().increment('total_points', {
                 by: reward.reward_points,
                 where: {
                     id: user_id
                 },
                 transaction: request.transaction
             });
             /!* add user tier *!/
             const user_tier = await this.orm.create({
                 user_id: user_id,
                 reward_tier_id: reward.id,
                 points: reward.reward_points
             }, { transaction: request.transaction });
             /!* add transaction *!/
             await Transaction.instance().createRecord(request, {
                 user_id: user_id,
                 reference_type: TRANSACTION_REFERENCE_TYPE.REWARD,
                 reference_id: user_tier.id,
                 transaction_type: TRANSACTION_TYPE.CREDIT,
                 previous_points: user.total_points,
                 new_points: user.total_points + reward.reward_points,
                 transaction_points: reward.reward_points,
                 status: TRANSACTION_STATUS.SUCCESS,
                 description: `Credit of points ${reward.reward_points} through reward ref#${reward.id}`
             });
         }*/
    }

}

module.exports = UserTier;
const User = require("./User");
const Transaction = require("./Transaction");