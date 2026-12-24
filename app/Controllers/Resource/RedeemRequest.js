const _ = require("lodash")

class RedeemRequest {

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
            "location_id": record.location_id,
            "points": record.points,
            "conversion_rate": record.conversion_rate,
            "value": record.value,
            "status": record.status,
            "user": record?.redeem_request_user || null,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }
}

module.exports = RedeemRequest;