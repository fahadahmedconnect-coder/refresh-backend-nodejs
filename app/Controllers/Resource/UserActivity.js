const _ = require("lodash")

class UserActivity {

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
            "activity_type": record.activity_type,
            "reference_type": record.reference_type,
            "reference_id": record.reference_id,
            "metadata": record.metadata,
            "user": record?.activity_user || null,
            "location": record?.activity_location || null,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }
}

module.exports = UserActivity;
