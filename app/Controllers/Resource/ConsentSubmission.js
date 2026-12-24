const _ = require("lodash")

class ConsentSubmission {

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
            "submission_date": record.submission_date,
            "status": record.status,
            "user": record?.consent_submission_user || null,
            "questionnaire_details": record.questionnaire_details,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }
}

module.exports = ConsentSubmission;