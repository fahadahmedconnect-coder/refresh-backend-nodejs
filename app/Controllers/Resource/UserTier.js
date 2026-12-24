const _ = require("lodash")

class UserTier {

    static async initResponse(data, request) {
        if (_.isEmpty(data))
            return data;

        let response;
        if (Array.isArray(data)) {
            response = []
            for (var i = 0; i < data.length; i++) {
                response.push(this.jsonSchema(data[i], request));
            }
        } else {
            response = this.jsonSchema(data, request)
        }
        return response;

    }


    static jsonSchema(record, request) {
        return {
            "id": record.id,
            "user_id": record.user_id,
            "reward_tier_id": record.reward_tier_id,
            "reward": record?.user_reward_tier || null,
            "points": record.points,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }
}

module.exports = UserTier;