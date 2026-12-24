
    const _ = require("lodash")

class OrderItem {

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
            "order_id": record.order_id,
            "medication_id": record.medication_id,
            "rx_number": record.rx_number,
            "lot_number": record.lot_number,
            "sig": record.sig,
            "price": record.price,
            "quantity": record.quantity,
            "date_prescribed": record.date_prescribed,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt,
            "deletedAt": record.deletedAt
        }
    }
}

module.exports = OrderItem;