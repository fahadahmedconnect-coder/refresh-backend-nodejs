const _ = require("lodash")
const {getImageUrl} = require("../../Helper");

class Order {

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
            "patient_id": record.patient_id,
            "provider_id": record.provider_id,
            "location_id": record.location_id,
            "location": record?.order_location || null,
            "order_number": record.order_number,
            "total_amount": record.total_amount,
            "payment_status": record.payment_status,
            "paid_at": record.paid_at,
            "approved_at": record.approved_at,
            "due_date": record.due_date,
            "status": record.status,
            "parent_order_id": record.parent_order_id,
            "total_refills": record.total_refills,
            "remaining_refills": record.remaining_refills,
            "refill_number": record.refill_number,
            "refill_interval": record.refill_interval,
            "refill_interval_label": this.getIntervalLabel(record.refill_interval),
            "next_refill_date": record.next_refill_date,
            "is_refill": record.refill_number > 0,
            "shipping_method_id": record.shipping_method_id,
            "shipping_method": record?.order_shipping_method || null,
            "delivery_type": record.delivery_type,
            "pharmetika_order_identifier": record.pharmetika_order_identifier,
            "pharmetika_workflow_status": record.pharmetika_workflow_status,
            "pharmetika_submission": record.pharmetika_submission || null,
            "pharmetika_cancellation": record.pharmetika_cancellation || null,
            "patient": this.transformUser(record?.order_patient),
            "provider": this.transformUser(record?.order_provider),
            "order_items": this.transformOrderItems(record?.order_items || []),
            "refills": this.transformRefills(record?.refills || []),
            "parent_order": record?.parent_order || null,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        }
    }

    static transformRefills(refills) {
        return refills.map(refill => ({
            "id": refill.id,
            "order_number": refill.order_number,
            "refill_number": refill.refill_number,
            "total_amount": refill.total_amount,
            "payment_status": refill.payment_status,
            "status": refill.status,
            "due_date": refill.due_date,
            "createdAt": refill.createdAt
        }));
    }

    static transformOrderItems(items) {
        return items.map(item => ({
            "id": item.id,
            "order_id": item.order_id,
            "medication_id": item.medication_id,
            "rx_number": item.rx_number,
            "lot_number": item.lot_number,
            "sig": item.sig,
            "quantity": item.quantity,
            "price": item.price,
            "date_prescribed": item.date_prescribed,
            "tracking_id": item.tracking_id,
            "pharmetika_workflow_status": item.pharmetika_workflow_status,
            "medication": item?.item_medication ? {
                "id": item.item_medication.id,
                "name": item.item_medication.name,
                "description": item.item_medication.description,
                "image_url": getImageUrl(item.item_medication.image_url),
                "instruction": item.item_medication.instruction
            } : null
        }));
    }

    static getIntervalLabel(interval) {
        const labels = {
            '2_WEEKS': '2 Weeks',
            '4_WEEKS': '4 Weeks',
            '6_WEEKS': '6 Weeks',
            '8_WEEKS': '8 Weeks',
            '10_WEEKS': '10 Weeks',
            '12_WEEKS': '12 Weeks',
            'WEEKLY': '1 Week',
            'MONTHLY': '1 Month',
            'TEST': 'Test'
        };
        return labels[interval] || interval;
    }

    static getRefillIntervalOptions() {
        return [
            { value: '2_WEEKS', label: '2 Weeks', days: 14 },
            { value: '4_WEEKS', label: '4 Weeks', days: 28 },
            { value: '6_WEEKS', label: '6 Weeks', days: 42 },
            { value: '8_WEEKS', label: '8 Weeks', days: 56 },
            { value: '10_WEEKS', label: '10 Weeks', days: 70 },
            { value: '12_WEEKS', label: '12 Weeks', days: 84 }
        ];
    }

    static transformUser(user) {
        if (!user) return null;
        return {
            "id": user.id,
            "name": user.name,
            "firstname": user.firstname,
            "lastname": user.lastname,
            "email": user.email,
            "mobile_no": user.mobile_no,
            "image_url": getImageUrl(user.image_url),
            "dob": user.dob,
            "gender": user.gender,
            "address_line_1": user.address_line_1,
            "city": user.city,
            "state": user.state,
            "postal_code": user.postal_code,
            "country": user.country || 'US',
            "height_cm": user.height_cm,
            "weight_kg": user.weight_kg,
            "allergies": user.allergies
        };
    }
}

module.exports = Order;