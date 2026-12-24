const _ = require("lodash")

class Transaction {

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
            "referral_id": record.referral_id,
            "reference_type": record.reference_type,
            "reference_id": record.reference_id,
            "transaction_type": record.transaction_type,
            "previous_points": record.previous_points,
            "new_points": record.new_points,
            "transaction_points": record.transaction_points,
            "status": record.status,
            "description": record.description,
            "referral": record?.transaction_referral || null,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }
}

module.exports = Transaction;