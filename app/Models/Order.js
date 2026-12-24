const RestModel = require("./RestModel");
const {ORDER_STATUS, ORDER_PAYMENT_STATUS, ROLES, REMINDER_DAYS, NOTIFICATION_TYPES, REFILL_INTERVAL_DAYS, ACTIVITY_TYPES} = require("../config/enum");
const {users, order_items, medications, locations, shipping_methods, Op, sequelize} = require("../Database");
const moment = require("moment");

class Order extends RestModel {

    constructor() {
        super("orders");
    }

    softdelete() {
        return true;
    }

    includeShow() {
        return [
            {
                model: users,
                as: "order_patient",
                required: true,
                paranoid: false,
                attributes: ["id", "name", "firstname", "lastname", "email", "mobile_no", "image_url", "dob", "gender", "address_line_1", "city", "state", "postal_code", "country", "height_cm", "weight_kg", "allergies"]
            },
            {
                model: users,
                as: "order_provider",
                required: true,
                paranoid: false,
                attributes: ["id", "name", "firstname", "lastname", "email", "mobile_no", "image_url", "npi_number", "credential"]
            },
            {
                model: locations,
                as: "order_location",
                required: false,
                paranoid: false,
                attributes: ["id", "name", "address", "city", "state", "postal_code", "scan_qr_value", "scan_points"]
            },
            {
                model: shipping_methods,
                as: "order_shipping_method",
                required: false
            },
            {
                model: order_items,
                as: "order_items",
                required: false,
                attributes: ["id", "order_id", "medication_id", "rx_number", "lot_number", "sig", "quantity", "price", "date_prescribed", "tracking_id", "pharmetika_workflow_status"],
                include: [
                    {
                        model: medications,
                        as: "item_medication",
                        required: true,
                        paranoid: false,
                        attributes: ["id", "name", "description", "image_url", "instruction"]
                    }
                ]
            },
            {
                model: this.orm,
                as: "refills",
                required: false,
                attributes: ["id", "order_number", "refill_number", "total_amount", "payment_status", "status", "due_date", "createdAt"]
            },
            {
                model: this.orm,
                as: "parent_order",
                required: false,
                attributes: ["id", "order_number", "refill_number", "status", "createdAt"]
            }
        ];
    }

    includeIndex() {
        return [
            {
                model: users,
                as: "order_patient",
                required: true,
                paranoid: false,
                attributes: ["id", "name", "firstname", "lastname", "email", "mobile_no", "image_url", "dob", "gender", "address_line_1", "city", "state", "postal_code", "country", "height_cm", "weight_kg", "allergies"]
            },
            {
                model: users,
                as: "order_provider",
                required: true,
                paranoid: false,
                attributes: ["id", "name", "firstname", "lastname", "email", "mobile_no", "image_url", "npi_number", "credential"]
            },
            {
                model: locations,
                as: "order_location",
                required: false,
                paranoid: false,
                attributes: ["id", "name", "address", "city", "state", "postal_code", "scan_qr_value", "scan_points"]
            },
            {
                model: shipping_methods,
                as: "order_shipping_method",
                required: false
            },
            {
                model: order_items,
                as: "order_items",
                required: false,
                attributes: ["id", "order_id", "medication_id", "rx_number", "lot_number", "sig", "quantity", "price", "date_prescribed", "tracking_id", "pharmetika_workflow_status"],
                include: [
                    {
                        model: medications,
                        as: "item_medication",
                        required: true,
                        paranoid: false,
                        attributes: ["id", "name", "description", "image_url", "instruction"]
                    }
                ]
            },
            {
                model: this.orm,
                as: "parent_order",
                required: false,
                attributes: ["id", "order_number", "refill_number", "status", "createdAt"]
            }
        ];
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    getFields() {
        return ["patient_id", "provider_id", "location_id", "order_number", "total_amount", "payment_status", "paid_at", "approved_at", "due_date", "status", "parent_order_id", "total_refills", "remaining_refills", "refill_number", "refill_interval", "next_refill_date", "shipping_method_id", "delivery_type", "pharmetika_order_identifier", "medication_order_group_identifier", "external_order_id", "pharmetika_workflow_status", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "patient_id", "provider_id", "location_id", "order_number", "total_amount", "payment_status", "paid_at", "approved_at", "due_date", "status", "parent_order_id", "total_refills", "remaining_refills", "refill_number", "refill_interval", "next_refill_date", "shipping_method_id", "delivery_type", "pharmetika_order_identifier", "pharmetika_workflow_status", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "patient_id", "provider_id", "location_id", "order_number", "parent_order_id", "total_refills", "refill_number", "refill_interval", "createdAt", "deletedAt"];
    }

    searchColumns() {
        return ["order_number", "$order_patient.name$", "$order_provider.firstname$"];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();

        // Show all orders including refills by default
        // Use ?parent_only=true to show only parent orders (not refills)
        if (request.query.parent_only === 'true') {
            query.where = {
                ...query.where,
                "parent_order_id": null
            }
        }

        if (request.user.user_type == ROLES.USER) {
            query.where = {
                ...query.where,
                "patient_id": request.user.id
            }
        }
        if (request.user.user_type == ROLES.PROVIDER) {
            query.where = {
                ...query.where,
                "provider_id": request.user.id,
                "location_id": request.user.location_id
            }
        }
        if (request.user.user_type == ROLES.STAFF) {
            query.where = {
                ...query.where,
                "location_id": request.user.location_id
            }
        }
        if (request.query.provider_id) {
            query.where = {
                ...query.where,
                "provider_id": request.query.provider_id
            }
        }
        if (request.query.location_id) {
            let location_ids = JSON.parse(request.query.location_id);
            location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];

            query.where = {
                ...query.where,
                "location_id": {[Op.in]: location_ids}
            }
        }
        if (request.query.patient_id) {
            query.where = {
                ...query.where,
                "patient_id": request.query.patient_id
            }
        }
        if (request.query.order_number) {
            query.where = {
                ...query.where,
                "order_number": request.query.order_number
            }
        }
        if (request.query.status) {
            query.where = {
                ...query.where,
                "status": request.query.status
            }
        }
        if (request.query.payment_status) {
            query.where = {
                ...query.where,
                "payment_status": request.query.payment_status
            }
        }
        if (request.query.due_date) {
            query.where = {
                ...query.where,
                "due_date": request.query.due_date
            }
        }
        if (request.query.from_date && request.query.to_date) {
            query.where = {
                ...query.where,
                "createdAt": {
                    $gte: request.query.from_date,
                    $lte: request.query.to_date
                }
            }
        }
        // Filter by refill status
        if (request.query.is_refill === 'true') {
            query.where = {
                ...query.where,
                "refill_number": {[Op.gt]: 0}
            }
        } else if (request.query.is_refill === 'false') {
            query.where = {
                ...query.where,
                "refill_number": 0
            }
        }
        // Filter by parent_order_id (get all refills of a specific order)
        if (request.query.parent_order_id) {
            query.where = {
                ...query.where,
                "parent_order_id": request.query.parent_order_id
            }
        }
        // Filter orders with pending refills
        if (request.query.has_pending_refills === 'true') {
            query.where = {
                ...query.where,
                "remaining_refills": {[Op.gt]: 0}
            }
        }
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    async beforeCreateHook(request, params) {
        params.provider_id = request.user.id;

        // Validate patient exists
        const patient = await users.findOne({
            where: {id: request.body.patient_id},
            attributes: ["id"],
            raw: true
        });
        if (!patient) {
            throw new Error("Patient not found");
        }

        // Get location from provider (provider's pharmacy has Pharmetika config)
        params.location_id = request.user.location_id;
        if (!params.location_id) {
            throw new Error("Provider does not have a location assigned");
        }

        params.order_number = await this.generateOrderNumber();
        params.status = params?.status || ORDER_STATUS.PAYMENT_PENDING;
        params.payment_status = params?.payment_status || ORDER_PAYMENT_STATUS.PENDING;

        // Handle refill settings
        if (params.total_refills && params.total_refills > 0 && params.refill_interval) {
            params.remaining_refills = params.total_refills;
            params.refill_number = 0;
            // Calculate next refill date based on interval
            const intervalDays = REFILL_INTERVAL_DAYS[params.refill_interval] ?? 7;
            params.next_refill_date = moment().add(intervalDays, 'days').format('YYYY-MM-DD');
        }
    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }

    async generateOrderNumber() {
        /* it should be unique */
        let orderNumber = "ORD-" + Math.floor(Math.random() * 1000000);
        while (await this.orm.findOne({where: {order_number: orderNumber}, raw: true})) {
            orderNumber = "ORD-" + Math.floor(Math.random() * 1000000);
        }
        return orderNumber;
    }

    async checkOverDueOrders() {
        /* find all orders where due_date is has passed 3 days from current date and status is not overdue */
        const orders = await this.orm.findAll({
            where: {
                due_date: {[Op.lte]: moment().add(3, 'days').format('YYYY-MM-DD')},
                status: {[Op.ne]: ORDER_STATUS.OVERDUE}
            }, raw: true
        });
        /* update status to overdue */
        await this.orm.update({status: ORDER_STATUS.OVERDUE}, {where: {id: {[Op.in]: orders.map(order => order.id)}}});
    }

    async orderPaymentReminder() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const maxDate = new Date(today);
        maxDate.setDate(today.getDate() + Math.max(...REMINDER_DAYS));
        const orders = await this.orm.findAll({
            where: {
                status: ORDER_STATUS.PAYMENT_PENDING,
                due_date: {
                    [Op.between]: [today.toLocaleDateString("en-CA"), maxDate.toLocaleDateString("en-CA")]
                }
            },
            raw: true
        });
        for (const order of orders) {
            const daysLeft = Math.ceil(
                (new Date(order.due_date) - today) / (1000 * 60 * 60 * 24)
            );
            if (!REMINDER_DAYS.includes(daysLeft)) continue;
            const notification_content = this.getNotificationContent(daysLeft);
            if (notification_content) {
                await Notification.instance().createRecord({}, {
                    user_id: order.patient_id,
                    type: NOTIFICATION_TYPES.MEDICATION_PAYMENT_REMINDER,
                    title: notification_content.title,
                    message: notification_content.message,
                    payload: {
                        ref_type: NOTIFICATION_TYPES.MEDICATION_PAYMENT_REMINDER,
                        ref_id: order.id.toString()
                    }
                });
            }
        }
    }

    getNotificationContent(days) {
        switch (days) {

            // 🔔 10 days before
            case 10:
                return {
                    title: "Payment Reminder",
                    message: "Your medication payment is due in 10 days. Please complete your purchase to avoid any delays."
                };

            // 🔔 7 days before
            case 7:
                return {
                    title: "Upcoming Payment Due",
                    message: "Your medication payment is due in 7 days. Please make your payment on time to continue your treatment."
                };

            // 🔔 3 days before
            case 3:
                return {
                    title: "Action Required – Payment Due Soon",
                    message: "Your medication payment is due in 3 days. Please complete your purchase to avoid interruption."
                };

            // 🔔 Due date (final reminder)
            case 0:
                return {
                    title: "Payment Due Today",
                    message: "Your medication payment is due today. Please complete your purchase as soon as possible."
                };

            default:
                return null;
        }
    }

    async getRecentOrders(request) {
        request.query.limit = 5;
        request.query.page = 1;
        return await this.getRecords(request);
    }

    /**
     * Create a refill order from the ORIGINAL order
     * All refills are created directly from the original order, not chained
     * @param {object} originalOrder - The original order (must have parent_order_id = null)
     * @returns {object} - The created refill order
     */
    async createRefillOrder(originalOrder) {
        const transaction = await sequelize.transaction();

        try {
            // Count existing refills to determine the new refill number
            const existingRefillsCount = await this.orm.count({
                where: {parent_order_id: originalOrder.id}
            });
            const newRefillNumber = existingRefillsCount + 1;

            // Generate refill order number
            const newOrderNumber = `${originalOrder.order_number}-R${newRefillNumber}`;

            // Due date is refill creation date + 7 days
            const newDueDate = moment().add(7, 'days').format('YYYY-MM-DD');

            // Interval days still used for next_refill_date calculation
            const intervalDays = REFILL_INTERVAL_DAYS[originalOrder.refill_interval] ?? 7;

            // Calculate next refill date for the original order
            const newRemainingRefills = originalOrder.remaining_refills - 1;
            const newNextRefillDate = newRemainingRefills > 0
                ? moment(originalOrder.next_refill_date).add(intervalDays, 'days').format('YYYY-MM-DD')
                : null;

            // Create refill order (refills don't track remaining_refills or next_refill_date)
            const refillOrder = await this.orm.create({
                patient_id: originalOrder.patient_id,
                provider_id: originalOrder.provider_id,
                location_id: originalOrder.location_id,
                order_number: newOrderNumber,
                parent_order_id: originalOrder.id,
                total_amount: originalOrder.total_amount,
                payment_status: ORDER_PAYMENT_STATUS.PENDING,
                due_date: newDueDate,
                status: ORDER_STATUS.PAYMENT_PENDING,
                total_refills: originalOrder.total_refills,
                remaining_refills: 0,  // Refills don't track this
                refill_number: newRefillNumber,
                refill_interval: originalOrder.refill_interval,
                next_refill_date: null  // Refills don't track this
            }, {transaction});

            // Copy order items from original order
            const originalItems = await order_items.findAll({
                where: {order_id: originalOrder.id},
                raw: true
            });

            const refillItems = originalItems.map(item => ({
                order_id: refillOrder.id,
                medication_id: item.medication_id,
                rx_number: item.rx_number,
                lot_number: item.lot_number,
                sig: item.sig,
                price: item.price,
                quantity: item.quantity,
                date_prescribed: item.date_prescribed
            }));

            await order_items.bulkCreate(refillItems, {transaction});

            // Update ONLY the original order's remaining_refills and next_refill_date
            await this.orm.update(
                {
                    remaining_refills: newRemainingRefills,
                    next_refill_date: newNextRefillDate
                },
                {where: {id: originalOrder.id}, transaction}
            );

            await transaction.commit();

            // Send notification to patient
            await Notification.instance().createRecord({}, {
                user_id: originalOrder.patient_id,
                type: NOTIFICATION_TYPES.REFILL_CREATED,
                title: "Medication Refill Ready",
                message: `Your refill order ${newOrderNumber} has been created. Payment due: ${newDueDate}`,
                payload: {
                    ref_type: NOTIFICATION_TYPES.REFILL_CREATED,
                    ref_id: refillOrder.id.toString(),
                    parent_order_id: originalOrder.id.toString()
                }
            });

            // Log activity
            await UserActivity.instance().logActivity({}, {
                user_id: originalOrder.patient_id,
                location_id: originalOrder.location_id,
                activity_type: ACTIVITY_TYPES.ORDER_REFILL_CREATED,
                reference_type: 'orders',
                reference_id: refillOrder.id,
                metadata: {
                    order_number: newOrderNumber,
                    parent_order_number: originalOrder.order_number,
                    refill_number: newRefillNumber,
                    total_amount: originalOrder.total_amount
                }
            });

            console.log(`[REFILL] Created refill order: ${newOrderNumber} from original ${originalOrder.order_number}`);
            console.log(`[REFILL] Original order ${originalOrder.id}: remaining_refills=${newRemainingRefills}, next_refill_date=${newNextRefillDate}`);
            return refillOrder;

        } catch (error) {
            await transaction.rollback();
            console.error(`[REFILL] Failed to create refill for order ${originalOrder.id}:`, error);
            throw error;
        }
    }

    /**
     * Process orders that need refills (Cron job)
     * Runs daily to check for ORIGINAL orders with next_refill_date = today
     * Only original orders (parent_order_id IS NULL) are processed
     */
    async processRefillOrders() {
        const today = moment().format('YYYY-MM-DD');
        console.log(`[REFILL] Checking for refills on date: ${today}`);

        // Debug: Show all ORIGINAL orders with remaining refills
        const allRefillOrders = await this.orm.findAll({
            where: {
                parent_order_id: null,  // Only original orders
                remaining_refills: {[Op.gt]: 0}
            },
            attributes: ['id', 'order_number', 'total_refills', 'remaining_refills', 'next_refill_date', 'status'],
            raw: true
        });
        console.log(`[REFILL] Original orders with remaining_refills > 0:`, JSON.stringify(allRefillOrders, null, 2));

        // Find ORIGINAL orders where next_refill_date is today or past and has remaining refills
        const ordersToRefill = await this.orm.findAll({
            where: {
                parent_order_id: null,  // Only original orders
                remaining_refills: {[Op.gt]: 0},
                next_refill_date: {[Op.lte]: today},
                status: {[Op.notIn]: [ORDER_STATUS.CANCELLED, ORDER_STATUS.OVERDUE]}
            },
            raw: true
        });

        console.log(`[REFILL] Original orders matching all conditions (parent_order_id=null, remaining > 0, next_refill_date <= ${today}, status not cancelled/overdue): ${ordersToRefill.length}`);

        for (const order of ordersToRefill) {
            try {
                await this.createRefillOrder(order);
            } catch (error) {
                console.error(`[REFILL] Error processing refill for order ${order.id}:`, error.message);
            }
        }
    }

    /**
     * Send refill reminders (Cron job)
     * Runs daily to notify patients about upcoming refills
     * Only original orders (parent_order_id IS NULL) are processed
     */
    async sendRefillReminders() {
        const reminderDate = moment().add(3, 'days').format('YYYY-MM-DD');

        // Find ORIGINAL orders where next_refill_date is 3 days away
        const ordersWithUpcomingRefills = await this.orm.findAll({
            where: {
                parent_order_id: null,  // Only original orders
                remaining_refills: {[Op.gt]: 0},
                next_refill_date: reminderDate,
                status: {[Op.notIn]: [ORDER_STATUS.CANCELLED, ORDER_STATUS.OVERDUE]}
            },
            raw: true
        });

        console.log(`[REFILL] Sending reminders for ${ordersWithUpcomingRefills.length} upcoming refills`);

        for (const order of ordersWithUpcomingRefills) {
            try {
                await Notification.instance().createRecord({}, {
                    user_id: order.patient_id,
                    type: NOTIFICATION_TYPES.REFILL_REMINDER,
                    title: "Upcoming Medication Refill",
                    message: `Your medication refill for order ${order.order_number} will be created in 3 days.`,
                    payload: {
                        ref_type: NOTIFICATION_TYPES.REFILL_REMINDER,
                        ref_id: order.id.toString()
                    }
                });

                // Fire workflow trigger: refill_due
                try {
                    const patient = await users.findByPk(order.patient_id, {
                        attributes: ['id', 'name', 'firstname', 'lastname', 'email', 'mobile_no'],
                        raw: true
                    });
                    await WorkflowEngine.instance().fireTrigger('refill_due', {
                        reference_type: 'orders',
                        reference_id: order.id,
                        patient_id: order.patient_id,
                        patient: patient,
                        order: {
                            id: order.id,
                            order_number: order.order_number,
                            total_amount: order.total_amount,
                            next_refill_date: order.next_refill_date,
                            remaining_refills: order.remaining_refills
                        },
                        days_until_refill: 3
                    }, order.location_id);
                } catch (err) {
                    console.error(`[REFILL] Workflow trigger error for order ${order.id}:`, err.message);
                }

                console.log(`[REFILL] Sent reminder for order ${order.order_number}`);
            } catch (error) {
                console.error(`[REFILL] Error sending reminder for order ${order.id}:`, error.message);
            }
        }
    }

}

module.exports = Order;
const Notification = require("./Notification");
const UserActivity = require("./UserActivity");
const WorkflowEngine = require("../Services/WorkflowEngine");
