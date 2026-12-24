const _ = require("lodash")

class Medication {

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
            "price": record.price,
            "description": record.description,
            "image_url": record.image_url,
            "instruction": record.instruction,
            "status": record.status,
            "pharmacy_product_identifier": record.pharmacy_product_identifier || null,
            "unit_of_measure": record.unit_of_measure || null,
            "unit_of_measure_code": record.unit_of_measure_code || null,
            "requires_cold_pack": record.requires_cold_pack || false,
            "require_reason_for_compounding": record.require_reason_for_compounding || false,
            "is_synced_from_pharmetika": record.is_synced_from_pharmetika || false,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }
}

module.exports = Medication;