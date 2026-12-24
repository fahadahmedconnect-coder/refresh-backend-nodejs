const _ = require("lodash")

class Location {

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
        const response = {
            "id": record.id,
            "name": record.name,
            "address": record.address,
            "city": record.city || null,
            "state": record.state || null,
            "postal_code": record.postal_code || null,
            "scan_qr_value": record.scan_qr_value,
            "scan_points": record.scan_points,
            "payrix_enabled": record.payrix_enabled,
            "pharmetika_pharmacy_id": record.pharmetika_pharmacy_id || null,
            "ncpdp_id": record.ncpdp_id || null,
            "brand_identifier": record.brand_identifier || null,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };
        // Only include sensitive Payrix fields for admin requests
        if (request?.user?.user_type === 'ADMIN') {
            response.payrix_merchant_id = record.payrix_merchant_id;
            response.payrix_api_key = record.payrix_api_key ? "********" : null;
        }
        return response;
    }
}

module.exports = Location;