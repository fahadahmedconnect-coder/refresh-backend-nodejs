const PharmetikaService = require('../../Services/PharmetikaService');
const { orders, order_items, users, medications, shipping_methods, locations, pharmetika_webhooks, notifications } = require('../../Database');
const { Op } = require('sequelize');
const { NOTIFICATION_TYPES } = require('../../config/enum');
const Notification = require('../../Models/Notification');
const WorkflowEngine = require('../../Services/WorkflowEngine');

class PharmetikaController {
    constructor() {
        this.request = null;
        this.response = null;
    }

    /**
     * Map Pharmetika workflow status to frontend display status
     */
    getDisplayStatus(workflowStatus) {
        const statusMap = {
            'submitted': 'Submitted',
            'prescription_entered': 'Received',
            'filled': 'Filled',
            'dispensed': 'Processing',
            'dispense_checked': 'Processing',
            'dispense_verified': 'Processing',
            'shipping': 'Shipping',
            'shipped': 'Shipped',
            'delivered': 'Delivered'
        };
        return statusMap[workflowStatus] || workflowStatus;
    }

    /**
     * Get notification type based on workflow status
     */
    getNotificationType(workflowStatus) {
        const typeMap = {
            'submitted': NOTIFICATION_TYPES.ORDER_SUBMITTED,
            'prescription_entered': NOTIFICATION_TYPES.ORDER_PROCESSING,
            'filled': NOTIFICATION_TYPES.ORDER_PROCESSING,
            'dispensed': NOTIFICATION_TYPES.ORDER_PROCESSING,
            'dispense_checked': NOTIFICATION_TYPES.ORDER_PROCESSING,
            'dispense_verified': NOTIFICATION_TYPES.ORDER_PROCESSING,
            'shipping': NOTIFICATION_TYPES.ORDER_SHIPPING,
            'shipped': NOTIFICATION_TYPES.ORDER_SHIPPING,
            'delivered': NOTIFICATION_TYPES.ORDER_DELIVERED
        };
        return typeMap[workflowStatus] || null;
    }

    /**
     * Send notification to patient about order status change
     */
    async sendOrderStatusNotification(orderId, workflowStatus) {
        try {
            // Only send notifications for specific statuses
            const notifiableStatuses = ['submitted', 'dispensed', 'shipping', 'delivered'];
            if (!notifiableStatuses.includes(workflowStatus)) {
                return;
            }

            // Get order with related data
            const order = await orders.findByPk(orderId, {
                include: [
                    { model: order_items, as: 'order_items' }
                ]
            });

            if (!order || !order.patient_id) {
                console.log(`[PHARMETIKA] Cannot send notification: Order ${orderId} not found or no patient`);
                return;
            }

            const displayStatus = this.getDisplayStatus(workflowStatus);
            const notificationType = this.getNotificationType(workflowStatus);

            // Build notification message based on status
            let title, message;
            switch (workflowStatus) {
                case 'submitted':
                    title = 'Order Submitted';
                    message = 'Your prescription order has been received by the pharmacy.';
                    break;
                case 'dispensed':
                    title = 'Order Processing';
                    message = 'Your prescription is being prepared by our pharmacy team.';
                    break;
                case 'shipping':
                    title = 'Order Shipped';
                    message = 'Your prescription has been shipped and is on its way!';
                    break;
                case 'delivered':
                    title = 'Order Delivered';
                    message = 'Your prescription has been delivered successfully.';
                    break;
                default:
                    return;
            }

            // Build order data for payload
            const orderData = {
                id: order.id,
                total_amount: order.total_amount,
                status: order.status,
                pharmetika_workflow_status: workflowStatus,
                display_status: displayStatus,
                created_at: order.createdAt
            };

            // Create notification record (this will also send push notification via afterCreateHook)
            await Notification.instance().createRecord({}, {
                user_id: order.patient_id,
                type: notificationType,
                title: title,
                message: message,
                payload: {
                    title: title,
                    message: message,
                    ref_type: notificationType,
                    ref_id: orderId,
                    order: orderData
                },
                is_read: false
            });

            console.log(`[PHARMETIKA] Sent ${workflowStatus} notification to patient ${order.patient_id} for order ${orderId}`);

        } catch (error) {
            console.error(`[PHARMETIKA] Error sending notification for order ${orderId}:`, error.message);
        }
    }

    /**
     * Handle Pharmetika webhook
     * POST /webhook/pharmetika
     */
    async webhook({ request, response }) {
        try {
            const payload = request.body;
            const eventData = payload.event_data || {};

            console.log('[PHARMETIKA WEBHOOK] Received:', JSON.stringify(payload, null, 2));

            // Save webhook to database
            const webhookRecord = await pharmetika_webhooks.create({
                event_hook_identifier: payload._event_hook_identifier,
                event_request_id: payload._event_request_id,
                event_timestamp: payload._event_timestamp ? new Date(payload._event_timestamp) : null,
                event_type: eventData.event,
                workflow_status: eventData.medication_order_status?.workflow_status,
                status_description: eventData.medication_order_status?.description,
                rx_number: eventData.rx_number,
                tracking_id: eventData.tracking_id,
                raw_payload: payload,
                processed: false
            });

            // Try to match and update order
            const electronicPrescriptionMessageId = eventData.electronic_prescription_message_id;

            if (electronicPrescriptionMessageId) {
                // Find order item by medication_order_entry_identifier
                const orderItem = await order_items.findOne({
                    where: { medication_order_entry_identifier: electronicPrescriptionMessageId }
                });

                if (orderItem) {
                    // Update order item
                    const updateData = {
                        pharmetika_workflow_status: eventData.medication_order_status?.workflow_status
                    };

                    if (eventData.rx_number) {
                        updateData.rx_number = String(eventData.rx_number);
                    }
                    if (eventData.tracking_id) {
                        updateData.tracking_id = eventData.tracking_id;
                    }
                    if (eventData.prescription_entry_identifier) {
                        updateData.prescription_entry_identifier = eventData.prescription_entry_identifier;
                    }
                    if (eventData.transaction_id) {
                        updateData.pharmetika_transaction_id = eventData.transaction_id;
                    }

                    await order_items.update(updateData, {
                        where: { id: orderItem.id }
                    });

                    // Update webhook record with order references
                    await pharmetika_webhooks.update({
                        order_item_id: orderItem.id,
                        order_id: orderItem.order_id,
                        processed: true
                    }, {
                        where: { id: webhookRecord.id }
                    });

                    // Update order status based on all items
                    await this.updateOrderStatus(orderItem.order_id);

                    // Send notification to patient
                    const workflowStatus = eventData.medication_order_status?.workflow_status;
                    await this.sendOrderStatusNotification(orderItem.order_id, workflowStatus);

                    // Fire workflow triggers for shipped/delivered statuses
                    await this.fireWorkflowTrigger(orderItem.order_id, workflowStatus);

                    // Update patient/prescriber IDs if present
                    if (eventData.patient_id) {
                        const order = await orders.findByPk(orderItem.order_id);
                        if (order) {
                            await users.update({
                                pharmetika_patient_id: eventData.patient_id
                            }, {
                                where: { id: order.patient_id }
                            });
                        }
                    }

                    console.log(`[PHARMETIKA WEBHOOK] Updated order_item ${orderItem.id} with status: ${eventData.medication_order_status?.workflow_status}`);
                } else {
                    console.log(`[PHARMETIKA WEBHOOK] No matching order_item found for: ${electronicPrescriptionMessageId}`);
                }
            }

            // Always return 200 to Pharmetika
            return response.status(200).json({
                success: true,
                message: 'Webhook received',
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            console.error('[PHARMETIKA WEBHOOK] Error:', error);
            // Still return 200 to prevent Pharmetika from retrying
            return response.status(200).json({
                success: true,
                message: 'Webhook received with errors',
                error: error.message
            });
        }
    }

    /**
     * Update order status based on all order items
     */
    async updateOrderStatus(orderId) {
        try {
            const items = await order_items.findAll({
                where: { order_id: orderId },
                raw: true
            });

            if (items.length === 0) return;

            // Get all non-cancelled items
            const activeItems = items.filter(i => i.pharmetika_workflow_status !== 'cancelled');

            let orderStatus;

            if (activeItems.length === 0) {
                // All items cancelled
                orderStatus = 'cancelled';
            } else if (activeItems.every(i => i.pharmetika_workflow_status === 'completed')) {
                // All active items completed
                orderStatus = 'completed';
            } else if (activeItems.some(i => i.pharmetika_workflow_status === 'shipped')) {
                orderStatus = 'shipped';
            } else if (activeItems.some(i => i.pharmetika_workflow_status === 'shipping')) {
                orderStatus = 'shipping';
            } else if (activeItems.some(i => i.pharmetika_workflow_status === 'dispensed')) {
                orderStatus = 'dispensed';
            } else if (activeItems.some(i => i.pharmetika_workflow_status === 'filled')) {
                orderStatus = 'filled';
            } else {
                // Use the most common status or first item's status
                orderStatus = activeItems[0]?.pharmetika_workflow_status || 'processing';
            }

            await orders.update({
                pharmetika_workflow_status: orderStatus
            }, {
                where: { id: orderId }
            });

            console.log(`[PHARMETIKA] Updated order ${orderId} status to: ${orderStatus}`);

        } catch (error) {
            console.error('[PHARMETIKA] Error updating order status:', error);
        }
    }

    /**
     * Reprocess unprocessed webhooks
     * POST /api/admin/pharmetika/reprocess-webhooks
     */
    async reprocessWebhooks({ request, response }) {
        try {
            const { order_id } = request.body; // Optional: reprocess for specific order

            // Find unprocessed webhooks
            const whereClause = { processed: false };

            const unprocessedWebhooks = await pharmetika_webhooks.findAll({
                where: whereClause,
                order: [['createdAt', 'ASC']]
            });

            console.log(`[PHARMETIKA] Found ${unprocessedWebhooks.length} unprocessed webhooks`);

            let processed = 0;
            let failed = 0;

            for (const webhook of unprocessedWebhooks) {
                try {
                    const payload = webhook.raw_payload;
                    const eventData = payload?.event_data || {};

                    // Try to find medication_order_entry_identifier
                    const entryId = eventData.electronic_prescription_message_id
                        || eventData.platform_order?.medication_order_entry_identifier;

                    if (!entryId) {
                        console.log(`[PHARMETIKA] Webhook ${webhook.id}: No entry identifier found`);
                        continue;
                    }

                    // Find order item
                    let orderItem = await order_items.findOne({
                        where: { medication_order_entry_identifier: entryId }
                    });

                    // Fallback: try to find by external_order_id (parse order ID from "MY-REFRESH-{id}-{timestamp}")
                    if (!orderItem && eventData.external_order_id) {
                        const match = eventData.external_order_id.match(/MY-REFRESH-(\d+)-/);
                        if (match) {
                            const orderId = parseInt(match[1]);
                            orderItem = await order_items.findOne({
                                where: { order_id: orderId }
                            });

                            // If found, update the entry identifier
                            if (orderItem && !orderItem.medication_order_entry_identifier) {
                                await order_items.update({
                                    medication_order_entry_identifier: entryId
                                }, {
                                    where: { id: orderItem.id }
                                });
                                console.log(`[PHARMETIKA] Webhook ${webhook.id}: Set entry identifier for order_item ${orderItem.id}`);
                            }
                        }
                    }

                    if (orderItem) {
                        // Update order item
                        const updateData = {
                            pharmetika_workflow_status: eventData.medication_order_status?.workflow_status
                        };

                        if (eventData.rx_number) {
                            updateData.rx_number = String(eventData.rx_number);
                        }
                        if (eventData.tracking_id) {
                            updateData.tracking_id = eventData.tracking_id;
                        }
                        if (eventData.prescription_entry_identifier) {
                            updateData.prescription_entry_identifier = eventData.prescription_entry_identifier;
                        }
                        if (eventData.transaction_id) {
                            updateData.pharmetika_transaction_id = eventData.transaction_id;
                        }

                        await order_items.update(updateData, {
                            where: { id: orderItem.id }
                        });

                        // Update webhook record
                        await pharmetika_webhooks.update({
                            order_item_id: orderItem.id,
                            order_id: orderItem.order_id,
                            processed: true
                        }, {
                            where: { id: webhook.id }
                        });

                        // Update order status
                        await this.updateOrderStatus(orderItem.order_id);

                        // Send notification to patient
                        await this.sendOrderStatusNotification(orderItem.order_id, updateData.pharmetika_workflow_status);

                        // Fire workflow triggers for shipped/delivered statuses
                        await this.fireWorkflowTrigger(orderItem.order_id, updateData.pharmetika_workflow_status);

                        console.log(`[PHARMETIKA] Webhook ${webhook.id}: Processed for order_item ${orderItem.id}, status: ${updateData.pharmetika_workflow_status}`);
                        processed++;
                    } else {
                        console.log(`[PHARMETIKA] Webhook ${webhook.id}: No matching order_item found for ${entryId}`);
                        failed++;
                    }

                } catch (err) {
                    console.error(`[PHARMETIKA] Webhook ${webhook.id} processing error:`, err.message);
                    failed++;
                }
            }

            return response.status(200).json({
                status: true,
                message: 'Webhooks reprocessed',
                data: {
                    total: unprocessedWebhooks.length,
                    processed,
                    failed
                }
            });

        } catch (error) {
            console.error('[PHARMETIKA] Reprocess webhooks error:', error);
            return response.status(500).json({
                status: false,
                message: 'Failed to reprocess webhooks',
                error: error.message
            });
        }
    }

    /**
     * Sync formulary (medications) from Pharmetika
     * POST /api/admin/pharmetika/sync-formulary
     */
    async syncFormulary({ request, response }) {
        try {
            const { location_id } = request.body;

            // Get location with Pharmetika config
            const location = await locations.findByPk(location_id);

            if (!location || !location.pharmetika_pharmacy_id) {
                return response.status(400).json({
                    status: false,
                    message: 'Location not configured for Pharmetika'
                });
            }

            console.log(`[PHARMETIKA] Syncing formulary for pharmacy ${location.pharmetika_pharmacy_id}...`);

            // Fetch formulary from Pharmetika
            const formulary = await PharmetikaService.getFormulary(location.pharmetika_pharmacy_id);

            if (!Array.isArray(formulary)) {
                return response.status(400).json({
                    status: false,
                    message: 'Invalid formulary response from Pharmetika'
                });
            }

            let created = 0;
            let updated = 0;

            for (const product of formulary) {
                const [medication, wasCreated] = await medications.findOrCreate({
                    where: { pharmacy_product_identifier: product.identifier },
                    defaults: {
                        location_id: location_id,
                        name: product.name || product.description,
                        description: product.description,
                        pharmacy_product_identifier: product.identifier,
                        unit_of_measure: product.unit_of_measure,
                        unit_of_measure_code: product.unit_of_measure_code,
                        requires_cold_pack: product.requires_cold_pack_for_shipping || false,
                        require_reason_for_compounding: product.require_reason_for_compounding || false,
                        is_synced_from_pharmetika: true,
                        price: product.price || 0,
                        status: 1
                    }
                });

                if (wasCreated) {
                    created++;
                } else {
                    // Update existing
                    await medications.update({
                        name: product.name || product.description,
                        description: product.description,
                        unit_of_measure: product.unit_of_measure,
                        unit_of_measure_code: product.unit_of_measure_code,
                        requires_cold_pack: product.requires_cold_pack_for_shipping || false,
                        require_reason_for_compounding: product.require_reason_for_compounding || false,
                        is_synced_from_pharmetika: true
                    }, {
                        where: { id: medication.id }
                    });
                    updated++;
                }
            }

            console.log(`[PHARMETIKA] Formulary sync complete: ${created} created, ${updated} updated`);

            return response.status(200).json({
                status: true,
                message: 'Formulary synced successfully',
                data: {
                    total: formulary.length,
                    created,
                    updated
                }
            });

        } catch (error) {
            console.error('[PHARMETIKA] Formulary sync error:', error);
            return response.status(500).json({
                status: false,
                message: 'Failed to sync formulary',
                error: error.message
            });
        }
    }

    /**
     * Sync shipping methods from Pharmetika
     * POST /api/admin/pharmetika/sync-shipping
     */
    async syncShippingMethods({ request, response }) {
        try {
            const { location_id } = request.body;

            // Get location with Pharmetika config
            const location = await locations.findByPk(location_id);

            if (!location || !location.pharmetika_pharmacy_id) {
                return response.status(400).json({
                    status: false,
                    message: 'Location not configured for Pharmetika'
                });
            }

            console.log(`[PHARMETIKA] Syncing shipping methods for pharmacy ${location.pharmetika_pharmacy_id}...`);

            // Fetch shipping methods from Pharmetika
            const methods = await PharmetikaService.getShippingMethods(location.pharmetika_pharmacy_id);

            if (!Array.isArray(methods)) {
                return response.status(400).json({
                    status: false,
                    message: 'Invalid shipping methods response from Pharmetika'
                });
            }

            let created = 0;
            let updated = 0;

            for (const method of methods) {
                const [shippingMethod, wasCreated] = await shipping_methods.findOrCreate({
                    where: {
                        identifier: method.identifier,
                        location_id: location_id
                    },
                    defaults: {
                        location_id: location_id,
                        identifier: method.identifier,
                        customer_description: method.customer_description,
                        allow_cold_pack_items: method.allow_cold_pack_items || false,
                        price: method.price || 0,
                        is_active: true
                    }
                });

                if (wasCreated) {
                    created++;
                } else {
                    // Update existing
                    await shipping_methods.update({
                        customer_description: method.customer_description,
                        allow_cold_pack_items: method.allow_cold_pack_items || false,
                        price: method.price || 0
                    }, {
                        where: { id: shippingMethod.id }
                    });
                    updated++;
                }
            }

            console.log(`[PHARMETIKA] Shipping methods sync complete: ${created} created, ${updated} updated`);

            return response.status(200).json({
                status: true,
                message: 'Shipping methods synced successfully',
                data: {
                    total: methods.length,
                    created,
                    updated
                }
            });

        } catch (error) {
            console.error('[PHARMETIKA] Shipping methods sync error:', error);
            return response.status(500).json({
                status: false,
                message: 'Failed to sync shipping methods',
                error: error.message
            });
        }
    }

    /**
     * Get shipping methods filtered by medications (cold pack check)
     * GET /api/user/shipping-methods
     */
    async getShippingMethods({ request, response }) {
        try {
            const { medication_ids } = request.query;

            // Check if any medication requires cold pack
            let requiresColdPack = false;

            if (medication_ids) {
                const medIds = medication_ids.split(',').map(id => parseInt(id));
                const meds = await medications.findAll({
                    where: { id: { [Op.in]: medIds } },
                    raw: true
                });
                requiresColdPack = meds.some(m => m.requires_cold_pack);
            }

            // Build query - get all active shipping methods
            const whereClause = {
                is_active: true
            };

            // If cold pack required, only show methods that support it
            if (requiresColdPack) {
                whereClause.allow_cold_pack_items = true;
            }

            const methods = await shipping_methods.findAll({
                where: whereClause,
                order: [['price', 'ASC']],
                raw: true
            });

            return response.status(200).json({
                status: true,
                data: methods,
                requires_cold_pack: requiresColdPack
            });

        } catch (error) {
            console.error('[PHARMETIKA] Get shipping methods error:', error);
            return response.status(500).json({
                status: false,
                message: 'Failed to get shipping methods',
                error: error.message
            });
        }
    }

    /**
     * Submit order to Pharmetika (called after payment or when approved)
     */
    async submitOrderToPharmetika(orderId) {
        try {
            // Check if already submitted
            const existingOrder = await orders.findByPk(orderId, { raw: true });
            if (existingOrder?.pharmetika_order_identifier) {
                console.log(`[PHARMETIKA] Order ${orderId} already submitted, skipping`);
                return { success: true, message: 'Already submitted' };
            }

            console.log(`[PHARMETIKA] Submitting order ${orderId} to Pharmetika...`);

            // Get order with all related data
            const order = await orders.findByPk(orderId, {
                include: [
                    { model: order_items, as: 'order_items', include: [{ model: medications, as: 'item_medication' }] },
                    { model: users, as: 'order_patient' },
                    { model: users, as: 'order_provider' },
                    { model: locations, as: 'order_location' },
                    { model: shipping_methods, as: 'order_shipping_method' },
                    { model: locations, as: 'delivery_location', required: false }
                ]
            });

            if (!order) {
                throw new Error('Order not found');
            }

            if (!order.order_location?.pharmetika_pharmacy_id) {
                throw new Error('Location not configured for Pharmetika');
            }

            if (!order.order_shipping_method) {
                throw new Error('Shipping method not selected');
            }

            // Map order items with their medications
            const items = order.order_items.map(item => ({
                ...item.dataValues,
                medication: item.item_medication?.dataValues || item.item_medication
            }));

            // Debug: log medication data
            console.log('[PHARMETIKA] Order items with medications:', JSON.stringify(items.map(i => ({
                id: i.id,
                medication_id: i.medication_id,
                medication_name: i.medication?.name,
                pharmacy_product_identifier: i.medication?.pharmacy_product_identifier
            })), null, 2));

            // Build payload
            const payload = await PharmetikaService.buildOrderPayload(
                { ...order.dataValues, deliveryLocation: order.delivery_location },
                items,
                order.order_patient,
                order.order_provider,
                order.order_location,
                order.order_shipping_method
            );

            // Save medication_order_entry_identifier to order_items BEFORE submitting
            // This is needed so webhooks can match back to order_items
            for (const item of items) {
                if (item.medication_order_entry_identifier) {
                    await order_items.update({
                        medication_order_entry_identifier: item.medication_order_entry_identifier
                    }, {
                        where: { id: item.id }
                    });
                    console.log(`[PHARMETIKA] Saved entry identifier ${item.medication_order_entry_identifier} for order_item ${item.id}`);
                }
            }

            // Submit to Pharmetika
            const result = await PharmetikaService.submitOrder(payload);

            if (result.success) {
                // Update order with Pharmetika response
                await orders.update({
                    pharmetika_order_identifier: result.medication_order_identifier,
                    medication_order_group_identifier: payload.order_details.medication_order_group_identifier,
                    external_order_id: payload.order_details.external_order_id,
                    pharmetika_workflow_status: 'submitted'
                }, {
                    where: { id: orderId }
                });

                // Update order items with prescription_entry_identifier from response
                if (result.data?.medication_order) {
                    for (const entry of result.data.medication_order) {
                        await order_items.update({
                            prescription_entry_identifier: entry.prescription_entry_identifier
                        }, {
                            where: {
                                order_id: orderId,
                                medication_order_entry_identifier: entry.medication_order_entry_identifier
                            }
                        });
                    }
                }

                // Update patient/provider IDs
                if (result.data?.patient_id) {
                    await users.update({
                        pharmetika_patient_id: result.data.patient_id,
                        pharmetika_patient_link_id: result.data.patient_link_id
                    }, {
                        where: { id: order.dataValues.patient_id }
                    });
                }

                if (result.data?.prescriber_id) {
                    await users.update({
                        pharmetika_prescriber_id: result.data.prescriber_id,
                        pharmetika_prescriber_link_id: result.data.prescriber_link_id
                    }, {
                        where: { id: order.dataValues.provider_id }
                    });
                }

                // Send notification to patient that order is submitted
                await this.sendOrderStatusNotification(orderId, 'submitted');

                console.log(`[PHARMETIKA] Order ${orderId} submitted successfully`);
                return { success: true, data: result };
            } else {
                throw new Error(result.message || 'Pharmetika submission failed');
            }

        } catch (error) {
            console.error(`[PHARMETIKA] Order ${orderId} submission failed:`, error);

            // Update order with failure status
            await orders.update({
                pharmetika_workflow_status: 'submission_failed'
            }, {
                where: { id: orderId }
            });

            return { success: false, error: error.message };
        }
    }

    /**
     * Fire workflow trigger based on Pharmetika status
     */
    async fireWorkflowTrigger(orderId, workflowStatus) {
        try {
            let triggerType = null;

            // Map Pharmetika status to workflow trigger
            if (workflowStatus === 'shipping' || workflowStatus === 'shipped') {
                triggerType = 'order_shipped';
            } else if (workflowStatus === 'delivered') {
                triggerType = 'order_delivered';
            }

            if (!triggerType) return;

            // Get order with patient data
            const order = await orders.findByPk(orderId, {
                include: [
                    { model: users, as: 'order_patient', attributes: ['id', 'name', 'firstname', 'lastname', 'email', 'mobile_no'] }
                ]
            });

            if (!order) return;

            await WorkflowEngine.instance().fireTrigger(triggerType, {
                reference_type: 'orders',
                reference_id: orderId,
                patient_id: order.patient_id,
                patient: order.order_patient?.toJSON(),
                order: {
                    id: order.id,
                    order_number: order.order_number,
                    total_amount: order.total_amount,
                    status: order.status,
                    pharmetika_workflow_status: workflowStatus
                }
            }, order.location_id);

            console.log(`[PHARMETIKA] Fired workflow trigger: ${triggerType} for order ${orderId}`);

        } catch (err) {
            console.error('[PHARMETIKA] Workflow trigger error:', err.message);
        }
    }

    /**
     * Cancel order in Pharmetika
     * @param {number} orderId - Order ID
     * @param {string} reason - Cancellation reason
     */
    async cancelOrderInPharmetika(orderId, reason = 'Order cancelled by provider') {
        try {
            // Get order with items
            const order = await orders.findByPk(orderId, {
                include: [{ model: order_items, as: 'order_items' }]
            });

            if (!order) {
                return { success: false, error: 'Order not found' };
            }

            // Check if order was submitted to Pharmetika
            if (!order.pharmetika_order_identifier) {
                console.log(`[PHARMETIKA] Order ${orderId} was not submitted to Pharmetika, skipping cancel`);
                return { success: true, message: 'Order was not submitted to Pharmetika' };
            }

            // Check if order can be cancelled based on workflow status
            const cancellableStatuses = ['submitted', 'prescription_entered', 'filled', null];
            if (!cancellableStatuses.includes(order.pharmetika_workflow_status)) {
                return {
                    success: false,
                    error: `Order cannot be cancelled - status is "${order.pharmetika_workflow_status}". Orders that are dispensed, shipped, or delivered cannot be cancelled.`
                };
            }

            console.log(`[PHARMETIKA] Cancelling order ${orderId} in Pharmetika...`);

            let cancelledCount = 0;
            let failedCount = 0;
            const errors = [];

            // Cancel each order item's prescription
            for (const item of order.order_items) {
                if (item.prescription_entry_identifier) {
                    try {
                        const result = await PharmetikaService.cancelPrescription(
                            item.prescription_entry_identifier,
                            reason
                        );

                        if (result.success) {
                            // Update order item status
                            await order_items.update({
                                pharmetika_workflow_status: 'cancelled'
                            }, {
                                where: { id: item.id }
                            });
                            cancelledCount++;
                            console.log(`[PHARMETIKA] Cancelled prescription ${item.prescription_entry_identifier}`);
                        } else {
                            failedCount++;
                            errors.push({
                                item_id: item.id,
                                error: result.error || result.messages?.[0]?.message || 'Unknown error'
                            });
                            console.error(`[PHARMETIKA] Failed to cancel prescription ${item.prescription_entry_identifier}:`, result);
                        }
                    } catch (err) {
                        failedCount++;
                        errors.push({
                            item_id: item.id,
                            error: err.message
                        });
                        console.error(`[PHARMETIKA] Error cancelling prescription ${item.prescription_entry_identifier}:`, err.message);
                    }
                }
            }

            // Update order status
            await orders.update({
                pharmetika_workflow_status: 'cancelled'
            }, {
                where: { id: orderId }
            });

            if (failedCount > 0) {
                return {
                    success: false,
                    error: `Failed to cancel ${failedCount} item(s) in Pharmetika`,
                    details: { cancelled: cancelledCount, failed: failedCount, errors }
                };
            }

            return {
                success: true,
                message: `Order cancelled in Pharmetika (${cancelledCount} item(s))`,
                details: { cancelled: cancelledCount }
            };

        } catch (error) {
            console.error(`[PHARMETIKA] Cancel order error:`, error);
            return { success: false, error: error.message };
        }
    }
}

module.exports = PharmetikaController;
