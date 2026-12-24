const _ = require("lodash")

class RewardTier {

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
            "title": record.title,
            "description": record.description,
            "referral_count": record.referral_count,
            "reward_points": record.reward_points,
            "icon_url": record.icon_url,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }
}

module.exports = RewardTier;