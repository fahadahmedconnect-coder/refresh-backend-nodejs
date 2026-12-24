const _ = require("lodash")
const {ROLES} = require("../../config/enum")

class Setting {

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
            "phone": record.phone,
            "email": record.email,
            "gst": record.gst,
            "platform_fee": record.platform_fee,
            "conversion_rate": record.conversion_rate,
            "referral_points": record.referral_points,
            "scan_points": record.scan_points,
            "scan_qr_value": record.scan_qr_value,
            "app_store_url": record.app_store_url,
            "play_store_url": record.play_store_url,
            "referral_link": record?.referral_link && request.user.user_type === ROLES.USER ? record?.referral_link + "?referral_code_=" + request.user.code : record?.referral_link,
            "booking_url": record?.booking_url,
        }
    }
}

module.exports = Setting