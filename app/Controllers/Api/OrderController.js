const {validateAll} = require("../../Helper");
const RestController = require("../RestController");
const OrderItem = require("../../Models/OrderItem");
const Notification = require("../../Models/Notification");
const UserActivity = require("../../Models/UserActivity");
const {sequelize} = require("../../Database");
const {NOTIFICATION_TYPES, ORDER_STATUS, ACTIVITY_TYPES} = require("../../config/enum");
const OrderResource = require("../Resource/Order");
const PharmetikaController = require("./PharmetikaController");
const WorkflowEngine = require("../../Services/WorkflowEngine");

class OrderController extends RestController {
    constructor() {
        super('Order');
        this.resource = "Order";
        this.request;
        this.response;
        this.params = {};
    }

    /**
     * This function is used for validate restfull request
     * @param $action
     * @param string $slug
     * @return validator response
     */
    async validation(action, slug = '') {
        let validator = [];
        let rules;
        switch (action) {
            case "store":
                rules = {
                    "patient_id": "required",
                    "due_date": "required",
                    "items": "required|array",
                    "items.*.medication_id": "required",
                    "items.*.quantity": "required",
                    "total_refills": "integer|min:0",
                    "refill_interval": "in:2_WEEKS,4_WEEKS,6_WEEKS,8_WEEKS,10_WEEKS,12_WEEKS,WEEKLY,MONTHLY,TEST",
                    "shipping_method_id": "required|integer",
                    "delivery_type": "in:patient,clinic"
                }
                validator = await validateAll(this.request.body, rules)
                break;
            case "update":
                rules = {}
                validator = await validateAll(this.request.body, rules);
                break;
        }
        return validator;
    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async beforeIndexLoadModel() {

    }

    /**
     * This function loads before response send to client
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async afterIndexLoadModel() {

    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async beforeStoreLoadModel() {
        // Validate Pharmetika required fields before creating order
        const pharmetikaErrors = await this.validatePharmetikaFields();
        if (pharmetikaErrors.length > 0) {
            this.__is_error = true;
            return this.sendError("Missing required fields for pharmacy submission", { pharmetika_errors: pharmetikaErrors }, 400);
        }

        const transaction = await sequelize.transaction();
        this.request.transaction = transaction;
    }

    /**
     * Validate required Pharmetika fields for patient and provider
     */
    async validatePharmetikaFields() {
        const errors = [];
        const User = require("../../Models/User");

        // Get patient data
        const patient = await User.instance().getUserByID(this.request.body.patient_id);
        if (!patient) {
            errors.push({ field: 'patient_id', message: 'Patient not found' });
            return errors;
        }

        // Get provider data (from authenticated user)
        const provider = this.request.user;

        // Required patient fields for Pharmetika
        const patientRequiredFields = {
            'mobile_no': 'Phone number',
            'dob': 'Date of birth',
            'gender': 'Gender',
            'address_line_1': 'Address',
            'city': 'City',
            'state': 'State',
            'postal_code': 'Postal code'
        };

        for (const [field, label] of Object.entries(patientRequiredFields)) {
            if (!patient[field]) {
                errors.push({ field: `patient.${field}`, message: `Patient ${label} is required` });
            }
        }

        // Required provider fields for Pharmetika
        const providerRequiredFields = {
            'mobile_no': 'Phone number',
            'credential': 'Credential (MD, DO, NP, PA)',
            'npi_number': 'NPI number'
        };

        for (const [field, label] of Object.entries(providerRequiredFields)) {
            if (!provider[field]) {
                errors.push({ field: `provider.${field}`, message: `Provider ${label} is required` });
            }
        }

        return errors;
    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async afterStoreLoadModel(record) {
        try {
            /* create order items */
            await OrderItem.instance().bulkCreate(this.request, record);
            await this.request.transaction.commit();
            this.request.transaction = null;
        } catch (error) {
            /* rollback transaction on error */
            if (this.request.transaction) {
                await this.request.transaction.rollback();
                this.request.transaction = null;
            }
            throw error;
        }
        /* send notification to patient */
        await Notification.instance().createRecord(this.request, {
            user_id: record.patient_id,
            type: NOTIFICATION_TYPES.ORDER_PLACED,
            title: "New Order Added",
            message: "Your healthcare provider has created a new order for you. Please check your order details.",
            payload: {
                ref_type: NOTIFICATION_TYPES.ORDER_PLACED,
                ref_id: record.id.toString()
            }
        });
        /* log activity */
        await UserActivity.instance().logActivity(this.request, {
            user_id: record.patient_id,
            location_id: record.location_id,
            activity_type: ACTIVITY_TYPES.ORDER_PLACED,
            reference_type: 'orders',
            reference_id: record.id,
            metadata: {
                order_number: record.order_number,
                total_amount: record.total_amount,
                provider_id: record.provider_id
            }
        });

        /* Fire workflow trigger: order_created */
        try {
            const User = require("../../Models/User");
            const patient = await User.instance().getUserByID(record.patient_id);
            await WorkflowEngine.instance().fireTrigger('order_created', {
                reference_type: 'orders',
                reference_id: record.id,
                patient_id: record.patient_id,
                patient: patient,
                order: {
                    id: record.id,
                    order_number: record.order_number,
                    total_amount: record.total_amount,
                    status: record.status
                }
            }, record.location_id);
        } catch (err) {
            console.error('[ORDER] Workflow trigger error:', err.message);
        }
    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async beforeShowLoadModel() {

    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async afterShowLoadModel(record) {

    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async beforeUpdateLoadModel() {
        if (this.request.body.status == ORDER_STATUS.APPROVED) {
            this.request.body.approved_at = new Date();
        }
    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async afterUpdateLoadModel(record) {
        /* log activity based on status change */
        let activityType = null;
        let pharmetikaResult = null;

        if (this.request.body.status == ORDER_STATUS.PAID) {
            activityType = ACTIVITY_TYPES.ORDER_PAID;

            // Submit to Pharmetika when provider updates status to PAID (manual trigger)
            // Also happens automatically when user pays via PaymentController
            if (this.request.body.submit_to_pharmetika !== false) {
                try {
                    pharmetikaResult = await (new PharmetikaController()).submitOrderToPharmetika(record.id);
                    if (pharmetikaResult.success) {
                        console.log(`[ORDER] Order ${record.id} submitted to Pharmetika on payment`);
                        record.pharmetika_submission = { success: true, message: 'Order submitted to pharmacy' };
                    } else {
                        console.error(`[ORDER] Order ${record.id} Pharmetika submission failed:`, pharmetikaResult.error);
                        record.pharmetika_submission = { success: false, error: pharmetikaResult.error };
                    }
                } catch (err) {
                    console.error(`[ORDER] Order ${record.id} Pharmetika submission error:`, err.message);
                    record.pharmetika_submission = { success: false, error: err.message };
                }
            }

        } else if (this.request.body.status == ORDER_STATUS.APPROVED) {
            activityType = ACTIVITY_TYPES.ORDER_APPROVED;

            // Submit to Pharmetika when provider approves order (manual trigger)
            if (this.request.body.submit_to_pharmetika !== false) {
                try {
                    pharmetikaResult = await (new PharmetikaController()).submitOrderToPharmetika(record.id);
                    if (pharmetikaResult.success) {
                        console.log(`[ORDER] Order ${record.id} submitted to Pharmetika on approval`);
                        record.pharmetika_submission = { success: true, message: 'Order submitted to pharmacy' };
                    } else {
                        console.error(`[ORDER] Order ${record.id} Pharmetika submission failed:`, pharmetikaResult.error);
                        record.pharmetika_submission = { success: false, error: pharmetikaResult.error };
                    }
                } catch (err) {
                    console.error(`[ORDER] Order ${record.id} Pharmetika submission error:`, err.message);
                    record.pharmetika_submission = { success: false, error: err.message };
                }
            }

        } else if (this.request.body.status == ORDER_STATUS.CANCELLED) {
            activityType = ACTIVITY_TYPES.ORDER_CANCELLED;

            // Cancel order in Pharmetika
            try {
                const cancelReason = this.request.body.cancel_reason || 'Order cancelled by provider';
                const cancelResult = await (new PharmetikaController()).cancelOrderInPharmetika(record.id, cancelReason);

                if (cancelResult.success) {
                    console.log(`[ORDER] Order ${record.id} cancelled in Pharmetika`);
                    record.pharmetika_cancellation = { success: true, message: cancelResult.message };
                } else {
                    console.error(`[ORDER] Order ${record.id} Pharmetika cancellation failed:`, cancelResult.error);
                    record.pharmetika_cancellation = { success: false, error: cancelResult.error, details: cancelResult.details };
                }
            } catch (err) {
                console.error(`[ORDER] Order ${record.id} Pharmetika cancellation error:`, err.message);
                record.pharmetika_cancellation = { success: false, error: err.message };
            }
        }

        if (activityType) {
            await UserActivity.instance().logActivity(this.request, {
                user_id: record.patient_id,
                location_id: record.location_id,
                activity_type: activityType,
                reference_type: 'orders',
                reference_id: record.id,
                metadata: {
                    order_number: record.order_number,
                    status: this.request.body.status
                }
            });
        }

        /* Fire workflow trigger based on status change */
        try {
            let triggerType = null;
            if (this.request.body.status == ORDER_STATUS.PAID) {
                triggerType = 'order_paid';
            } else if (this.request.body.status == ORDER_STATUS.APPROVED) {
                triggerType = 'order_approved';
            } else if (this.request.body.status == ORDER_STATUS.CANCELLED) {
                triggerType = 'order_cancelled';
            }

            if (triggerType) {
                const User = require("../../Models/User");
                const patient = await User.instance().getUserByID(record.patient_id);
                await WorkflowEngine.instance().fireTrigger(triggerType, {
                    reference_type: 'orders',
                    reference_id: record.id,
                    patient_id: record.patient_id,
                    patient: patient,
                    order: {
                        id: record.id,
                        order_number: record.order_number,
                        total_amount: record.total_amount,
                        status: this.request.body.status
                    }
                }, record.location_id);
            }
        } catch (err) {
            console.error('[ORDER] Workflow trigger error:', err.message);
        }
    }

    /**
     * This function loads before a model load
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async beforeDestroyLoadModel() {

    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     * @param {adonis param object} this.params
     */
    async afterDestoryLoadModel() {

    }

    /**
     * Get refill interval options for dropdown
     * GET /api/admin/order/refill-intervals
     */
    async getRefillIntervals({request, response}) {
        return response.status(200).json({
            status: true,
            data: OrderResource.getRefillIntervalOptions()
        });
    }

}

module.exports = OrderController;