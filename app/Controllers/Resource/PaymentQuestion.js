const _ = require("lodash")

class PaymentQuestion {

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
            "question": record.question,
            "options": record.options,
            "allow_multiple": record.allow_multiple,
            "has_text_input": record.has_text_input,
            "is_text_area": record.is_text_area,
            "max_length": record.max_length,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }
}

module.exports = PaymentQuestion;