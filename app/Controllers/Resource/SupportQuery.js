const _ = require("lodash")

class SupportQuery {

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
            "location_id": record.location_id,
            "name": record.name,
            "email": record.email,
            "phone": record.phone,
            "message": record.message,
            "status": record.status,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }
}

module.exports = SupportQuery;