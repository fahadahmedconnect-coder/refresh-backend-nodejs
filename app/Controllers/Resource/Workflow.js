const _ = require("lodash");

class Workflow {

    static async initResponse(data, request) {
        if (_.isEmpty(data))
            return data;

        let response;
        if (Array.isArray(data)) {
            response = [];
            for (var i = 0; i < data.length; i++) {
                response.push(this.jsonSchema(data[i], request));
            }
        } else {
            response = this.jsonSchema(data, request);
        }
        return response;
    }

    static jsonSchema(record, request) {
        return {
            "id": record.id,
            "name": record.name,
            "description": record.description,
            "location_id": record.location_id,
            "location": record?.location || null,
            "is_active": record.is_active,
            "steps": this.transformSteps(record?.steps || []),
            "executions_count": record?.executions?.length || 0,
            "createdAt": record.createdAt,
            "updatedAt": record.updatedAt
        };
    }

    static transformSteps(steps) {
        if (!steps || !Array.isArray(steps)) return [];
        return steps.map(step => ({
            "id": step.id,
            "step_order": step.step_order,
            "step_type": step.step_type,
            "step_label": this.getStepLabel(step),
            "config": step.config,
            "next_step_order": step.next_step_order,
            "createdAt": step.createdAt
        }));
    }

    static getStepLabel(step) {
        if (step.step_type === 'trigger') {
            return this.getTriggerLabel(step.config?.type);
        } else if (step.step_type === 'action') {
            return this.getActionLabel(step.config?.action_type);
        } else if (step.step_type === 'delay') {
            const minutes = step.config?.delay_minutes || 0;
            return `Wait ${this.formatDelay(minutes)}`;
        }
        return step.step_type;
    }

    static formatDelay(minutes) {
        if (minutes < 60) {
            return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
        } else if (minutes < 1440) {
            const hours = Math.floor(minutes / 60);
            return `${hours} hour${hours !== 1 ? 's' : ''}`;
        } else {
            const days = Math.floor(minutes / 1440);
            return `${days} day${days !== 1 ? 's' : ''}`;
        }
    }

    static getTriggerLabel(triggerType) {
        const labels = {
            'order_created': 'Order Created',
            'order_paid': 'Order Paid',
            'order_approved': 'Order Approved',
            'order_cancelled': 'Order Cancelled',
            'order_shipped': 'Order Shipped',
            'order_delivered': 'Order Delivered',
            'refill_due': 'Refill Due',
            'patient_created': 'Patient Created',
            'payment_failed': 'Payment Failed'
        };
        return labels[triggerType] || triggerType;
    }

    static getActionLabel(actionType) {
        const labels = {
            'send_push': 'Send Push Notification',
            'send_sms': 'Send SMS',
            'send_email': 'Send Email'
        };
        return labels[actionType] || actionType;
    }
}

module.exports = Workflow;
