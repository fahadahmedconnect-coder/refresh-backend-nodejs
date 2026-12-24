const {getImageUrl} = require("../../Helper");
const _ = require("lodash")

class Patient {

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
            "firstname": record.firstname || '',
            "lastname": record.lastname || '',
            "name": record.name || '',
            "email": record.email,
            "user_type": record.user_type,
            "provider_id": record.provider_id,
            "location_id": record.location_id,
            "location": record?.user_location || null,
            "image_url": getImageUrl(record.image_url),
            "mobile_no": record.mobile_no,
            'total_referrals': record.total_referrals,
            'total_points': record.total_points,
            'dob': record.dob,
            'code': record.code,
            "provider": record.user_provider || null,
            "push_notification": !!record.push_notification,
            "login_type": record.login_type,
            "is_blocked": record.is_blocked,
            // Address fields
            "gender": record.gender || null,
            "address_line_1": record.address_line_1 || null,
            "city": record.city || null,
            "state": record.state || null,
            "postal_code": record.postal_code || null,
            "country": record.country || 'US',
            // Health data
            "height_cm": record.height_cm ? parseFloat(record.height_cm) : null,
            "weight_kg": record.weight_kg ? parseFloat(record.weight_kg) : null,
            "allergies": record.allergies || null
        }
    }
}

module.exports = Patient;