const {validateAll} = require("../../Helper");
const PayrixService = require("../../Services/PayrixService");
const PaymentTransaction = require("../../Models/PaymentTransaction");
const Order = require("../../Models/Order");
const Notification = require("../../Models/Notification");
const UserActivity = require("../../Models/UserActivity");
const StreakService = require("../../Services/StreakService");
const {locations, orders, users} = require("../../Database");
const {ORDER_STATUS, ORDER_PAYMENT_STATUS, NOTIFICATION_TYPES, ACTIVITY_TYPES} = require("../../config/enum");
const PharmetikaController = require("./PharmetikaController");
const WorkflowEngine = require("../../Services/WorkflowEngine");

class PaymentController {
    constructor() {
        this.request = null;
        this.response = null;
    }

    /**
     * Process payment - Full flow (Frontend sends card, Backend handles everything)
     * POST /api/user/payment/process
     * Body: { order_id, card_number, card_expiry, card_cvv }
     *
     * Flow:
     * 1. Get order details
     * 2. Get location's Payrix credentials
     * 3. Tokenize card with Payrix
     * 4. Charge the token
     * 5. Update order status
     */
    async process({request, response}) {
        this.request = request;
        this.response = response;

        try {
            // Validate request
            const validator = await validateAll(request.body, {
                order_id: "required|integer",
                card_number: "required|string",
                card_expiry: "required|string|min:4|max:4",
                card_cvv: "required|string|min:3|max:4"
            });

            if (validator.fails()) {
                return response.status(400).json({
                    status: false,
                    message: "Validation failed",
                    errors: validator.errors.all()
                });
            }

            const {order_id, card_number, card_expiry, card_cvv} = request.body;
            const userId = request.user.id;

            // Clean card number (remove spaces/dashes)
            const cleanCardNumber = card_number.replace(/[\s-]/g, '');

            console.log(`[PAYMENT] Processing payment for order ${order_id} by user ${userId}`);

            // Get order details
            const order = await orders.findOne({
                where: {id: order_id},
                raw: true
            });

            if (!order) {
                return response.status(404).json({
                    status: false,
                    message: "Order not found"
                });
            }

            // Verify order belongs to user
            if (order.patient_id !== userId) {
                return response.status(403).json({
                    status: false,
                    message: "Unauthorized to pay for this order"
                });
            }

            // Check if order is already paid
            if (order.payment_status === ORDER_PAYMENT_STATUS.PAID) {
                return response.status(400).json({
                    status: false,
                    message: "Order is already paid"
                });
            }

            // Get location with Payrix credentials
            const location = await locations.findOne({
                where: {id: order.location_id},
                raw: true
            });

            if (!location) {
                return response.status(404).json({
                    status: false,
                    message: "Location not found"
                });
            }

            if (!location.payrix_enabled || !location.payrix_api_key || !location.payrix_merchant_id) {
                return response.status(400).json({
                    status: false,
                    message: "Payment is not configured for this location"
                });
            }

            console.log(`[PAYMENT] Using merchant: ${location.payrix_merchant_id} for location: ${location.name}`);

            // Initialize Payrix service with location's credentials
            const payrix = new PayrixService(location.payrix_api_key, location.payrix_merchant_id);

            // Create pending transaction record
            const transaction = await PaymentTransaction.instance().createTransaction({
                order_id: order.id,
                user_id: userId,
                location_id: order.location_id,
                payrix_merchant_id: location.payrix_merchant_id,
                amount: order.total_amount,
                currency: "USD",
                status: "pending",
                card_last_four: cleanCardNumber.slice(-4),
                ip_address: request.ip || request.headers['x-forwarded-for']
            });

            // Direct Sale - Send card details directly to Payrix (no tokenization)
            const amountInCents = Math.round(parseFloat(order.total_amount) * 100);

            console.log(`[PAYMENT] Processing direct sale for card ending in ${cleanCardNumber.slice(-4)}`);
            console.log(`[PAYMENT] Amount: ${amountInCents} cents ($${order.total_amount})`);

            const chargeResult = await payrix.createDirectSale(
                {
                    number: cleanCardNumber,
                    expiration: card_expiry,
                    cvv: card_cvv
                },
                amountInCents
            );

            if (chargeResult.success && chargeResult.approved) {
                // Update transaction as successful
                await PaymentTransaction.instance().updateTransaction(transaction.id, {
                    payrix_txn_id: chargeResult.transactionId,
                    status: "success",
                    card_brand: chargeResult.cardBrand,
                    payrix_response: chargeResult.data
                });

                // Update order status
                await orders.update({
                    payment_status: ORDER_PAYMENT_STATUS.PAID,
                    status: ORDER_STATUS.PAID,
                    paid_at: new Date()
                }, {where: {id: order.id}});

                // Send notification
                await Notification.instance().createRecord(request, {
                    user_id: userId,
                    type: NOTIFICATION_TYPES.PAYMENT_SUCCESS,
                    title: "Payment Successful",
                    message: `Your payment of $${order.total_amount} for order ${order.order_number} was successful.`,
                    payload: {
                        ref_type: NOTIFICATION_TYPES.PAYMENT_SUCCESS,
                        ref_id: order.id.toString()
                    }
                });

                // Log activity
                await UserActivity.instance().logActivity(request, {
                    user_id: userId,
                    location_id: order.location_id,
                    activity_type: ACTIVITY_TYPES.ORDER_PAID,
                    reference_type: 'orders',
                    reference_id: order.id,
                    metadata: {
                        order_number: order.order_number,
                        amount: order.total_amount,
                        transaction_id: chargeResult.transactionId
                    }
                });

                console.log(`[PAYMENT] Payment successful for order ${order.order_number}`);

                // Fire workflow trigger: order_paid
                try {
                    const patient = await users.findByPk(userId, {
                        attributes: ['id', 'name', 'firstname', 'lastname', 'email', 'mobile_no'],
                        raw: true
                    });
                    await WorkflowEngine.instance().fireTrigger('order_paid', {
                        reference_type: 'orders',
                        reference_id: order.id,
                        patient_id: userId,
                        patient: patient,
                        order: {
                            id: order.id,
                            order_number: order.order_number,
                            total_amount: order.total_amount,
                            status: ORDER_STATUS.PAID
                        }
                    }, order.location_id);
                } catch (err) {
                    console.error('[PAYMENT] Workflow trigger error:', err.message);
                }

                // Submit to Pharmetika (non-blocking)
                (new PharmetikaController()).submitOrderToPharmetika(order.id)
                    .then(result => {
                        if (result.success) {
                            console.log(`[PAYMENT] Order ${order.id} submitted to Pharmetika successfully`);
                        } else {
                            console.error(`[PAYMENT] Order ${order.id} Pharmetika submission failed:`, result.error);
                        }
                    })
                    .catch(err => {
                        console.error(`[PAYMENT] Order ${order.id} Pharmetika submission error:`, err.message);
                    });

                // Update service streaks (non-blocking)
                StreakService.instance().onActivity(request, userId, 'service').catch(err => {
                    console.log('[STREAK] Service streak update error:', err.message);
                });

                return response.status(200).json({
                    status: true,
                    message: "Payment successful",
                    data: {
                        transaction_id: chargeResult.transactionId,
                        order_id: order.id,
                        order_number: order.order_number,
                        amount: order.total_amount,
                        card_last_four: cleanCardNumber.slice(-4),
                        card_brand: chargeResult.cardBrand,
                        paid_at: new Date()
                    }
                });

            } else {
                // Log full response for debugging
                console.log(`[PAYMENT] Charge result:`, JSON.stringify(chargeResult, null, 2));

                // Extract error message from various possible locations
                let errorMessage = chargeResult.error || "Payment failed";
                if (!errorMessage || errorMessage === "Payment failed") {
                    if (chargeResult.data?.status === 2) {
                        errorMessage = "Card declined";
                    } else if (chargeResult.details?.response?.errors?.[0]?.msg) {
                        errorMessage = chargeResult.details.response.errors[0].msg;
                    } else if (chargeResult.data?.message) {
                        errorMessage = chargeResult.data.message;
                    }
                }

                // Update transaction as failed
                await PaymentTransaction.instance().updateTransaction(transaction.id, {
                    payrix_txn_id: chargeResult.transactionId || null,
                    status: "failed",
                    error_message: errorMessage,
                    payrix_response: chargeResult.details || chargeResult.data
                });

                // Update order payment status
                await orders.update({
                    payment_status: ORDER_PAYMENT_STATUS.FAILED
                }, {where: {id: order.id}});

                console.log(`[PAYMENT] Payment failed for order ${order.order_number}: ${errorMessage}`);

                // Fire workflow trigger: payment_failed
                try {
                    const patient = await users.findByPk(userId, {
                        attributes: ['id', 'name', 'firstname', 'lastname', 'email', 'mobile_no'],
                        raw: true
                    });
                    await WorkflowEngine.instance().fireTrigger('payment_failed', {
                        reference_type: 'orders',
                        reference_id: order.id,
                        patient_id: userId,
                        patient: patient,
                        order: {
                            id: order.id,
                            order_number: order.order_number,
                            total_amount: order.total_amount
                        },
                        error: errorMessage
                    }, order.location_id);
                } catch (err) {
                    console.error('[PAYMENT] Workflow trigger error:', err.message);
                }

                return response.status(400).json({
                    status: false,
                    message: errorMessage,
                    error_code: chargeResult.errorCode,
                    details: chargeResult.data || chargeResult.details
                });
            }

        } catch (error) {
            console.error("[PAYMENT] Process error:", error);
            return response.status(500).json({
                status: false,
                message: "Payment processing error",
                error: error.message
            });
        }
    }

    /**
     * Charge payment using token from Flutter (alternative method)
     * POST /api/user/payment/charge
     * Body: { order_id, token }
     */
    async charge({request, response}) {
        this.request = request;
        this.response = response;

        try {
            // Validate request
            const validator = await validateAll(request.body, {
                order_id: "required|integer",
                token: "required|string"
            });

            if (validator.fails()) {
                return response.status(400).json({
                    status: false,
                    message: "Validation failed",
                    errors: validator.errors.all()
                });
            }

            const {order_id, token} = request.body;
            const userId = request.user.id;

            // Get order details
            const order = await orders.findOne({
                where: {id: order_id},
                raw: true
            });

            if (!order) {
                return response.status(404).json({
                    status: false,
                    message: "Order not found"
                });
            }

            // Verify order belongs to user
            if (order.patient_id !== userId) {
                return response.status(403).json({
                    status: false,
                    message: "Unauthorized to pay for this order"
                });
            }

            // Check if order is already paid
            if (order.payment_status === ORDER_PAYMENT_STATUS.PAID) {
                return response.status(400).json({
                    status: false,
                    message: "Order is already paid"
                });
            }

            // Get location with Payrix credentials
            const location = await locations.findOne({
                where: {id: order.location_id},
                raw: true
            });

            if (!location) {
                return response.status(404).json({
                    status: false,
                    message: "Location not found"
                });
            }

            if (!location.payrix_enabled || !location.payrix_api_key || !location.payrix_merchant_id) {
                return response.status(400).json({
                    status: false,
                    message: "Payment is not configured for this location"
                });
            }

            // Initialize Payrix service with location's credentials
            const payrix = new PayrixService(location.payrix_api_key, location.payrix_merchant_id);

            // Convert amount to cents
            const amountInCents = Math.round(parseFloat(order.total_amount) * 100);

            // Create pending transaction record
            const transaction = await PaymentTransaction.instance().createTransaction({
                order_id: order.id,
                user_id: userId,
                location_id: order.location_id,
                payrix_merchant_id: location.payrix_merchant_id,
                amount: order.total_amount,
                currency: "USD",
                status: "pending",
                ip_address: request.ip || request.headers['x-forwarded-for']
            });

            // Charge the token
            const result = await payrix.chargeToken(token, amountInCents, {
                order: {
                    orderId: order.order_number
                }
            });

            if (result.success && result.approved) {
                // Update transaction as successful
                await PaymentTransaction.instance().updateTransaction(transaction.id, {
                    payrix_txn_id: result.transactionId,
                    status: "success",
                    card_last_four: result.cardLastFour,
                    card_brand: result.cardBrand,
                    payrix_response: result.data
                });

                // Update order status
                await orders.update({
                    payment_status: ORDER_PAYMENT_STATUS.PAID,
                    status: ORDER_STATUS.PAID,
                    paid_at: new Date()
                }, {where: {id: order.id}});

                // Send notification
                await Notification.instance().createRecord(request, {
                    user_id: userId,
                    type: NOTIFICATION_TYPES.PAYMENT_SUCCESS,
                    title: "Payment Successful",
                    message: `Your payment of $${order.total_amount} for order ${order.order_number} was successful.`,
                    payload: {
                        ref_type: NOTIFICATION_TYPES.PAYMENT_SUCCESS,
                        ref_id: order.id.toString()
                    }
                });

                // Log activity
                await UserActivity.instance().logActivity(request, {
                    user_id: userId,
                    location_id: order.location_id,
                    activity_type: ACTIVITY_TYPES.ORDER_PAID,
                    reference_type: 'orders',
                    reference_id: order.id,
                    metadata: {
                        order_number: order.order_number,
                        amount: order.total_amount,
                        transaction_id: result.transactionId
                    }
                });

                // Submit to Pharmetika (non-blocking)
                (new PharmetikaController()).submitOrderToPharmetika(order.id)
                    .then(pharmetikaResult => {
                        if (pharmetikaResult.success) {
                            console.log(`[PAYMENT] Order ${order.id} submitted to Pharmetika successfully`);
                        } else {
                            console.error(`[PAYMENT] Order ${order.id} Pharmetika submission failed:`, pharmetikaResult.error);
                        }
                    })
                    .catch(err => {
                        console.error(`[PAYMENT] Order ${order.id} Pharmetika submission error:`, err.message);
                    });

                // Update service streaks (non-blocking)
                StreakService.instance().onActivity(request, userId, 'service').catch(err => {
                    console.log('[STREAK] Service streak update error:', err.message);
                });

                return response.status(200).json({
                    status: true,
                    message: "Payment successful",
                    data: {
                        transaction_id: result.transactionId,
                        order_id: order.id,
                        order_number: order.order_number,
                        amount: order.total_amount,
                        card_last_four: result.cardLastFour,
                        card_brand: result.cardBrand
                    }
                });

            } else {
                // Update transaction as failed
                await PaymentTransaction.instance().updateTransaction(transaction.id, {
                    payrix_txn_id: result.transactionId || null,
                    status: "failed",
                    error_message: result.error,
                    payrix_response: result.details
                });

                // Update order payment status
                await orders.update({
                    payment_status: ORDER_PAYMENT_STATUS.FAILED
                }, {where: {id: order.id}});

                return response.status(400).json({
                    status: false,
                    message: result.error || "Payment failed",
                    error_code: result.errorCode
                });
            }

        } catch (error) {
            console.error("[PAYMENT] Charge error:", error);
            return response.status(500).json({
                status: false,
                message: "Payment processing error",
                error: error.message
            });
        }
    }

    /**
     * Get payment status for an order
     * GET /api/user/payment/status/:orderId
     */
    async status({request, response}) {
        this.request = request;
        this.response = response;

        try {
            const orderId = request.params.orderId;
            const userId = request.user.id;

            // Get order
            const order = await orders.findOne({
                where: {id: orderId},
                raw: true
            });

            if (!order) {
                return response.status(404).json({
                    status: false,
                    message: "Order not found"
                });
            }

            // Verify order belongs to user
            if (order.patient_id !== userId) {
                return response.status(403).json({
                    status: false,
                    message: "Unauthorized"
                });
            }

            // Get latest transaction for this order
            const transactions = await PaymentTransaction.instance().getOrderTransactions(orderId);

            return response.status(200).json({
                status: true,
                data: {
                    order_id: order.id,
                    order_number: order.order_number,
                    total_amount: order.total_amount,
                    payment_status: order.payment_status,
                    paid: order.payment_status === ORDER_PAYMENT_STATUS.PAID,
                    paid_at: order.paid_at,
                    transactions: transactions.map(t => ({
                        id: t.id,
                        payrix_txn_id: t.payrix_txn_id,
                        amount: t.amount,
                        status: t.status,
                        card_last_four: t.card_last_four,
                        card_brand: t.card_brand,
                        created_at: t.createdAt
                    }))
                }
            });

        } catch (error) {
            console.error("[PAYMENT] Status error:", error);
            return response.status(500).json({
                status: false,
                message: "Error fetching payment status",
                error: error.message
            });
        }
    }

    /**
     * Get Payrix public key for Flutter tokenization
     * GET /api/user/payment/config
     */
    async config({request, response}) {
        try {
            // Return non-sensitive config for Flutter
            return response.status(200).json({
                status: true,
                data: {
                    api_url: process.env.PAYRIX_API_URL || 'https://test-api.payrix.com',
                    environment: process.env.APP_ENV === 'production' ? 'live' : 'test'
                }
            });
        } catch (error) {
            return response.status(500).json({
                status: false,
                message: "Error fetching config"
            });
        }
    }

    /**
     * Refund a payment (Admin only)
     * POST /api/admin/payment/refund
     * Body: { order_id, amount? }
     */
    async refund({request, response}) {
        this.request = request;
        this.response = response;

        try {
            const validator = await validateAll(request.body, {
                order_id: "required|integer",
                amount: "numeric"
            });

            if (validator.fails()) {
                return response.status(400).json({
                    status: false,
                    message: "Validation failed",
                    errors: validator.errors.all()
                });
            }

            const {order_id, amount} = request.body;

            // Get order
            const order = await orders.findOne({
                where: {id: order_id},
                raw: true
            });

            if (!order) {
                return response.status(404).json({
                    status: false,
                    message: "Order not found"
                });
            }

            // Get successful transaction
            const transaction = await PaymentTransaction.instance().orm.findOne({
                where: {order_id: order_id, status: "success"},
                order: [['createdAt', 'DESC']],
                raw: true
            });

            if (!transaction) {
                return response.status(400).json({
                    status: false,
                    message: "No successful payment found for this order"
                });
            }

            // Get location credentials
            const location = await locations.findOne({
                where: {id: order.location_id},
                raw: true
            });

            if (!location.payrix_api_key) {
                return response.status(400).json({
                    status: false,
                    message: "Payment configuration not found"
                });
            }

            // Initialize Payrix
            const payrix = new PayrixService(location.payrix_api_key, location.payrix_merchant_id);

            // Calculate refund amount
            const refundAmount = amount ? Math.round(parseFloat(amount) * 100) : null;

            // Process refund
            const result = await payrix.refundTransaction(transaction.payrix_txn_id, refundAmount);

            if (result.success) {
                // Create refund transaction record
                await PaymentTransaction.instance().createTransaction({
                    order_id: order.id,
                    user_id: order.patient_id,
                    location_id: order.location_id,
                    payrix_txn_id: result.refundId,
                    payrix_merchant_id: location.payrix_merchant_id,
                    amount: amount || order.total_amount,
                    currency: "USD",
                    status: "refunded",
                    payrix_response: result.data
                });

                // Update order status
                await orders.update({
                    payment_status: ORDER_PAYMENT_STATUS.REFUNDED
                }, {where: {id: order.id}});

                // Notify user
                await Notification.instance().createRecord(request, {
                    user_id: order.patient_id,
                    type: NOTIFICATION_TYPES.PAYMENT_REFUNDED,
                    title: "Payment Refunded",
                    message: `Your payment for order ${order.order_number} has been refunded.`,
                    payload: {
                        ref_type: NOTIFICATION_TYPES.PAYMENT_REFUNDED,
                        ref_id: order.id.toString()
                    }
                });

                return response.status(200).json({
                    status: true,
                    message: "Refund successful",
                    data: {
                        refund_id: result.refundId,
                        order_id: order.id,
                        amount: amount || order.total_amount
                    }
                });

            } else {
                return response.status(400).json({
                    status: false,
                    message: result.error || "Refund failed"
                });
            }

        } catch (error) {
            console.error("[PAYMENT] Refund error:", error);
            return response.status(500).json({
                status: false,
                message: "Refund processing error",
                error: error.message
            });
        }
    }

    /**
     * Webhook handler for Payrix events
     * POST /payment/webhook
     *
     * Configure this URL in Payrix Portal:
     * https://your-domain.com/payment/webhook
     *
     * Payrix Webhook Payload Structure:
     * {
     *   "response": {
     *     "alert": { "txnStatus": "Approved", "txnId": "...", ... },
     *     "data": [{ "id": "...", "status": "1", ... }]
     *   }
     * }
     *
     * Status codes: 1 = Approved, 2 = Declined, 3 = Pending, 4 = Voided, 5 = Refunded
     */
    async webhook({request, response}) {
        try {
            console.log("[PAYRIX WEBHOOK] Received:", JSON.stringify(request.body, null, 2));

            const payload = request.body;

            // Verify webhook signature if provided
            const signature = request.headers['x-payrix-signature'] || request.headers['payrix-signature'];
            if (signature && process.env.PAYRIX_WEBHOOK_SECRET) {
                const PayrixService = require("../../Services/PayrixService");
                const payrix = new PayrixService(null, null);
                const isValid = payrix.validateWebhookSignature(payload, signature, process.env.PAYRIX_WEBHOOK_SECRET);
                if (!isValid) {
                    console.error("[PAYRIX WEBHOOK] Invalid signature");
                    return response.status(401).json({error: "Invalid signature"});
                }
            }

            // Handle Payrix payload structure: { response: { alert: {...}, data: [...] } }
            const responseData = payload.response || payload;
            const alert = responseData.alert || {};
            const txnData = responseData.data?.[0] || payload.data?.[0] || payload;

            const txnId = txnData.id || alert.txnId;
            const txnStatus = txnData.status || alert.txnStatus;

            if (!txnId) {
                console.log("[PAYRIX WEBHOOK] No transaction ID found in payload");
                return response.status(200).json({received: true, message: "No transaction ID"});
            }

            console.log(`[PAYRIX WEBHOOK] Processing txn: ${txnId}, status: ${txnStatus}`);

            // Handle based on status code
            // Payrix status: 1 = Approved, 2 = Declined, 3 = Pending, 4 = Voided, 5 = Refunded
            switch (String(txnStatus)) {
                case '1':
                case 'Approved':
                    await this.handleTxnSuccessful({data: txnData, alert});
                    break;

                case '2':
                case 'Declined':
                    await this.handleTxnFailed({data: txnData, alert});
                    break;

                case '4':
                case 'Voided':
                    await this.handleTxnVoided({data: txnData, alert});
                    break;

                case '5':
                case 'Refunded':
                    await this.handleTxnRefunded({data: txnData, alert});
                    break;

                default:
                    console.log(`[PAYRIX WEBHOOK] Status ${txnStatus} - no action needed`);
            }

            return response.status(200).json({
                received: true,
                txn_id: txnId,
                status: txnStatus
            });

        } catch (error) {
            console.error("[PAYRIX WEBHOOK] Error:", error);
            return response.status(500).json({error: error.message});
        }
    }

    async handleTxnSuccessful(event) {
        const txnId = event.data?.id;
        if (!txnId) return;

        console.log(`[PAYRIX WEBHOOK] Processing successful txn: ${txnId}`);

        const transaction = await PaymentTransaction.instance().findByPayrixTxnId(txnId);
        if (transaction && transaction.status === 'pending') {
            await PaymentTransaction.instance().updateTransaction(transaction.id, {
                status: 'success',
                payrix_response: event.data
            });

            await orders.update({
                payment_status: ORDER_PAYMENT_STATUS.PAID,
                status: ORDER_STATUS.PAID,
                paid_at: new Date()
            }, {where: {id: transaction.order_id}});

            // Send notification to user
            const order = await orders.findOne({where: {id: transaction.order_id}, raw: true});
            if (order) {
                await Notification.instance().createRecord({}, {
                    user_id: order.patient_id,
                    type: NOTIFICATION_TYPES.PAYMENT_SUCCESS,
                    title: "Payment Successful",
                    message: `Your payment of $${order.total_amount} for order ${order.order_number} was successful.`,
                    payload: {
                        ref_type: NOTIFICATION_TYPES.PAYMENT_SUCCESS,
                        ref_id: order.id.toString()
                    }
                });
            }

            console.log(`[PAYRIX WEBHOOK] Payment confirmed for order: ${transaction.order_id}`);
        } else if (transaction) {
            console.log(`[PAYRIX WEBHOOK] Transaction already processed: ${txnId}, status: ${transaction.status}`);
        } else {
            console.log(`[PAYRIX WEBHOOK] No matching transaction found for: ${txnId}`);
        }
    }

    async handleTxnFailed(event) {
        const txnId = event.data?.id;
        if (!txnId) return;

        console.log(`[PAYRIX WEBHOOK] Processing failed txn: ${txnId}`);

        const transaction = await PaymentTransaction.instance().findByPayrixTxnId(txnId);
        if (transaction) {
            const errorMessage = event.alert?.txnStatus || event.data?.unauthReason || 'Transaction declined';

            await PaymentTransaction.instance().updateTransaction(transaction.id, {
                status: 'failed',
                error_message: errorMessage,
                payrix_response: event.data
            });

            await orders.update({
                payment_status: ORDER_PAYMENT_STATUS.FAILED
            }, {where: {id: transaction.order_id}});

            // Fire workflow trigger: payment_failed
            try {
                const order = await orders.findOne({where: {id: transaction.order_id}, raw: true});
                if (order) {
                    const patient = await users.findByPk(order.patient_id, {
                        attributes: ['id', 'name', 'firstname', 'lastname', 'email', 'mobile_no'],
                        raw: true
                    });
                    await WorkflowEngine.instance().fireTrigger('payment_failed', {
                        reference_type: 'orders',
                        reference_id: order.id,
                        patient_id: order.patient_id,
                        patient: patient,
                        order: {
                            id: order.id,
                            order_number: order.order_number,
                            total_amount: order.total_amount
                        },
                        error: errorMessage
                    }, order.location_id);
                }
            } catch (err) {
                console.error('[PAYRIX WEBHOOK] Workflow trigger error:', err.message);
            }

            console.log(`[PAYRIX WEBHOOK] Payment failed for order: ${transaction.order_id}`);
        }
    }

    async handleTxnRefunded(event) {
        const txnId = event.data?.id;
        if (!txnId) return;

        console.log(`[PAYRIX WEBHOOK] Processing refund for txn: ${txnId}`);

        const transaction = await PaymentTransaction.instance().findByPayrixTxnId(txnId);
        if (transaction) {
            const refundedAmount = event.data?.refunded ? (event.data.refunded / 100) : transaction.amount;

            await PaymentTransaction.instance().updateTransaction(transaction.id, {
                status: 'refunded',
                payrix_response: event.data
            });

            await orders.update({
                payment_status: ORDER_PAYMENT_STATUS.REFUNDED
            }, {where: {id: transaction.order_id}});

            // Send notification to user
            const order = await orders.findOne({where: {id: transaction.order_id}, raw: true});
            if (order) {
                await Notification.instance().createRecord({}, {
                    user_id: order.patient_id,
                    type: NOTIFICATION_TYPES.PAYMENT_REFUNDED,
                    title: "Payment Refunded",
                    message: `Your payment of $${refundedAmount} for order ${order.order_number} has been refunded.`,
                    payload: {
                        ref_type: NOTIFICATION_TYPES.PAYMENT_REFUNDED,
                        ref_id: order.id.toString()
                    }
                });
            }

            console.log(`[PAYRIX WEBHOOK] Refund processed for order: ${transaction.order_id}`);
        }
    }

    async handleTxnVoided(event) {
        const txnId = event.data?.id;
        if (!txnId) return;

        console.log(`[PAYRIX WEBHOOK] Processing void for txn: ${txnId}`);

        const transaction = await PaymentTransaction.instance().findByPayrixTxnId(txnId);
        if (transaction) {
            await PaymentTransaction.instance().updateTransaction(transaction.id, {
                status: 'voided',
                payrix_response: event.data
            });

            await orders.update({
                payment_status: ORDER_PAYMENT_STATUS.PENDING
            }, {where: {id: transaction.order_id}});

            console.log(`[PAYRIX WEBHOOK] Void processed for order: ${transaction.order_id}`);
        }
    }

    async handleChargeback(event) {
        const txnId = event.data?.id;
        if (!txnId) return;

        console.log(`[PAYRIX WEBHOOK] Processing chargeback for txn: ${txnId}`);

        const transaction = await PaymentTransaction.instance().findByPayrixTxnId(txnId);
        if (transaction) {
            await PaymentTransaction.instance().updateTransaction(transaction.id, {
                status: 'chargeback',
                error_message: event.data?.reason || 'Chargeback received',
                payrix_response: event.data
            });

            await orders.update({
                payment_status: ORDER_PAYMENT_STATUS.CHARGEBACK
            }, {where: {id: transaction.order_id}});

            // Notify admin about chargeback
            const order = await orders.findOne({where: {id: transaction.order_id}, raw: true});
            console.log(`[PAYRIX WEBHOOK] CHARGEBACK ALERT - Order: ${order?.order_number}, Amount: ${transaction.amount}`);

            console.log(`[PAYRIX WEBHOOK] Chargeback processed for order: ${transaction.order_id}`);
        }
    }
}

module.exports = PaymentController;
