const _ = require("lodash")

class PaymentTransaction {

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
            "order_id": record.order_id,
            "user_id": record.user_id,
            "location_id": record.location_id,
            "payrix_txn_id": record.payrix_txn_id,
            "amount": record.amount,
            "currency": record.currency,
            "status": record.status,
            "card_last_four": record.card_last_four,
            "card_brand": record.card_brand,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };

        // Include related data if available
        if (record.payment_user) {
            response.user = {
                id: record.payment_user.id,
                name: record.payment_user.name,
                email: record.payment_user.email
            };
        }

        if (record.payment_order) {
            response.order = {
                id: record.payment_order.id,
                order_number: record.payment_order.order_number,
                total_amount: record.payment_order.total_amount,
                status: record.payment_order.status
            };
        }

        if (record.payment_location) {
            response.location = {
                id: record.payment_location.id,
                name: record.payment_location.name
            };
        }

        return response;
    }
}

module.exports = PaymentTransaction;
