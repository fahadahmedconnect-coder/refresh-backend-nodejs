const _ = require("lodash")

class Referral {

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
            "first_name": record.first_name,
            "last_name": record.last_name,
            "dob": record.dob,
            "phone": record.phone,
            "email": record.email,
            "referral_code": record.referral_code,
            "referral_user_id": record.referral_user_id,
            "lead_id": record.lead_id,
            "location_id": record.location_id,
            "location": record?.referral_location || null,
            "points_rewarded": record.points_rewarded,
            "user": record?.referral_user || null,
            "timeline": record?.referral_timelines || [],
            "status": record.status,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }
}

module.exports = Referral;