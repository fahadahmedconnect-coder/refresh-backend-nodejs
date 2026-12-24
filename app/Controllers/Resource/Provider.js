const {getImageUrl} = require("../../Helper");
const _ = require("lodash")

class Provider {

    static async initResponse(data, request) {
        if (_.isEmpty(data))
            return data;

        this.headers = request.headers;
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
            "location": record?.user_location || null,
            "firstname": record.firstname || '',
            "lastname": record.lastname || '',
            "name": record.name || '',
            "email": record.email,
            "user_type": record.user_type,
            "image_url": getImageUrl(record.image_url),
            "mobile_no": record.mobile_no,
            "credential": record.credential || null,
            "push_notification": !!record.push_notification,
            "is_blocked": record.is_blocked,
            "license_number": record.license_number,
            "is_licensed": record.is_licensed,
            "npi_number": record.npi_number,
            "dea_number": record.dea_number
        }
    }
}

module.exports = Provider;