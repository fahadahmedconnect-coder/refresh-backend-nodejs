const { validateAll } = require("../../Helper");
const RestController = require("../RestController");
const { workflows, workflow_steps, workflow_executions } = require("../../Database");
const { sequelize } = require("../../Database");

class WorkflowController extends RestController {
    constructor() {
        super('Workflow');
        this.resource = "Workflow";
        this.request;
        this.response;
        this.params = {};

        // Valid types for validation
        this.validTriggerTypes = [
            'order_created', 'order_paid', 'order_approved', 'order_cancelled',
            'order_shipped', 'order_delivered', 'refill_due', 'patient_created', 'payment_failed'
        ];
        this.validActionTypes = ['send_push', 'send_sms', 'send_email'];
        this.validStepTypes = ['trigger', 'action', 'delay'];
    }

    /**
     * Validate workflow steps
     */
    validateSteps(steps) {
        const errors = [];

        if (!Array.isArray(steps) || steps.length === 0) {
            errors.push('Steps array is required and must not be empty');
            return errors;
        }

        // Check for at least one trigger
        const triggerSteps = steps.filter(s => s.step_type === 'trigger');
        if (triggerSteps.length === 0) {
            errors.push('Workflow must have at least one trigger step');
        }

        // Validate each step
        const stepOrders = new Set();
        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const prefix = `Step ${i + 1}`;

            // Check step_order
            if (!step.step_order || typeof step.step_order !== 'number') {
                errors.push(`${prefix}: step_order is required and must be a number`);
            } else if (stepOrders.has(step.step_order)) {
                errors.push(`${prefix}: Duplicate step_order ${step.step_order}`);
            } else {
                stepOrders.add(step.step_order);
            }

            // Check step_type
            if (!step.step_type || !this.validStepTypes.includes(step.step_type)) {
                errors.push(`${prefix}: step_type must be one of: ${this.validStepTypes.join(', ')}`);
                continue;
            }

            // Validate config based on step_type
            if (!step.config || typeof step.config !== 'object') {
                errors.push(`${prefix}: config is required and must be an object`);
                continue;
            }

            switch (step.step_type) {
                case 'trigger':
                    if (!step.config.type || !this.validTriggerTypes.includes(step.config.type)) {
                        errors.push(`${prefix}: trigger config.type must be one of: ${this.validTriggerTypes.join(', ')}`);
                    }
                    break;

                case 'action':
                    if (!step.config.action_type || !this.validActionTypes.includes(step.config.action_type)) {
                        errors.push(`${prefix}: action config.action_type must be one of: ${this.validActionTypes.join(', ')}`);
                    }
                    // Validate action-specific config
                    if (step.config.action_type === 'send_push') {
                        if (!step.config.title) errors.push(`${prefix}: send_push requires config.title`);
                        if (!step.config.message) errors.push(`${prefix}: send_push requires config.message`);
                    }
                    if (step.config.action_type === 'send_sms') {
                        if (!step.config.message) errors.push(`${prefix}: send_sms requires config.message`);
                    }
                    if (step.config.action_type === 'send_email') {
                        if (!step.config.subject) errors.push(`${prefix}: send_email requires config.subject`);
                        if (!step.config.body) errors.push(`${prefix}: send_email requires config.body`);
                    }
                    break;

                case 'delay':
                    if (!step.config.delay_minutes || typeof step.config.delay_minutes !== 'number' || step.config.delay_minutes <= 0) {
                        errors.push(`${prefix}: delay requires config.delay_minutes as a positive number`);
                    }
                    break;
            }

            // Validate next_step_order references
            if (step.next_step_order !== null && step.next_step_order !== undefined) {
                if (typeof step.next_step_order !== 'number') {
                    errors.push(`${prefix}: next_step_order must be a number or null`);
                }
            }
        }

        // Validate next_step_order references exist
        for (const step of steps) {
            if (step.next_step_order !== null && step.next_step_order !== undefined) {
                if (!stepOrders.has(step.next_step_order)) {
                    errors.push(`Step ${step.step_order}: next_step_order ${step.next_step_order} references non-existent step`);
                }
                // Ensure no backward references (no loops)
                if (step.next_step_order <= step.step_order) {
                    errors.push(`Step ${step.step_order}: next_step_order cannot reference same or earlier step (no loops allowed)`);
                }
            }
        }

        return errors;
    }

    /**
     * Create workflow with steps
     */
    async store({ request, response }) {
        this.request = request;
        this.response = response;

        const transaction = await sequelize.transaction();

        try {
            const { name, description, location_id, is_active, steps } = request.body;

            // Basic validation
            if (!name || typeof name !== 'string') {
                await transaction.rollback();
                return this.sendError("Name is required", {}, 400);
            }

            // Validate steps
            const stepErrors = this.validateSteps(steps);
            if (stepErrors.length > 0) {
                await transaction.rollback();
                return this.sendError("Validation failed", { errors: stepErrors }, 400);
            }

            // Create workflow
            const workflow = await workflows.create({
                name,
                description: description || null,
                location_id: location_id || null,
                is_active: is_active !== undefined ? is_active : true
            }, { transaction });

            // Create steps
            for (const step of steps) {
                await workflow_steps.create({
                    workflow_id: workflow.id,
                    step_order: step.step_order,
                    step_type: step.step_type,
                    config: step.config,
                    next_step_order: step.next_step_order !== undefined ? step.next_step_order : null
                }, { transaction });
            }

            await transaction.commit();

            // Fetch complete workflow with steps
            const completeWorkflow = await workflows.findByPk(workflow.id, {
                include: [
                    { model: workflow_steps, as: 'steps' }
                ],
                order: [
                    [{ model: workflow_steps, as: 'steps' }, 'step_order', 'ASC']
                ]
            });

            return this.sendResponse(201, "Workflow created successfully", completeWorkflow);

        } catch (error) {
            await transaction.rollback();
            console.error('[WORKFLOW] Create error:', error);
            return this.sendError(error.message, {}, 500);
        }
    }

    /**
     * Update workflow with steps
     */
    async update({ request, response }) {
        this.request = request;
        this.response = response;
        this.params = request.params;

        const transaction = await sequelize.transaction();

        try {
            const workflowId = this.params.id;

            // Check if workflow exists
            const existingWorkflow = await workflows.findByPk(workflowId);
            if (!existingWorkflow) {
                await transaction.rollback();
                return this.sendError("Workflow not found", {}, 404);
            }

            const { name, description, location_id, is_active, steps } = request.body;

            // Update workflow fields
            const updateData = {};
            if (name !== undefined) updateData.name = name;
            if (description !== undefined) updateData.description = description;
            if (location_id !== undefined) updateData.location_id = location_id;
            if (is_active !== undefined) updateData.is_active = is_active;

            if (Object.keys(updateData).length > 0) {
                await workflows.update(updateData, {
                    where: { id: workflowId },
                    transaction
                });
            }

            // Update steps if provided
            if (steps && Array.isArray(steps)) {
                // Validate steps
                const stepErrors = this.validateSteps(steps);
                if (stepErrors.length > 0) {
                    await transaction.rollback();
                    return this.sendError("Validation failed", { errors: stepErrors }, 400);
                }

                // Delete existing steps
                await workflow_steps.destroy({
                    where: { workflow_id: workflowId },
                    transaction
                });

                // Create new steps
                for (const step of steps) {
                    await workflow_steps.create({
                        workflow_id: workflowId,
                        step_order: step.step_order,
                        step_type: step.step_type,
                        config: step.config,
                        next_step_order: step.next_step_order !== undefined ? step.next_step_order : null
                    }, { transaction });
                }
            }

            await transaction.commit();

            // Fetch complete workflow with steps
            const completeWorkflow = await workflows.findByPk(workflowId, {
                include: [
                    { model: workflow_steps, as: 'steps' }
                ],
                order: [
                    [{ model: workflow_steps, as: 'steps' }, 'step_order', 'ASC']
                ]
            });

            return this.sendResponse(200, "Workflow updated successfully", completeWorkflow);

        } catch (error) {
            await transaction.rollback();
            console.error('[WORKFLOW] Update error:', error);
            return this.sendError(error.message, {}, 500);
        }
    }

    /**
     * Toggle workflow active status
     */
    async toggleStatus({ request, response }) {
        this.request = request;
        this.response = response;

        try {
            const workflowId = request.params.id;

            const workflow = await workflows.findByPk(workflowId);
            if (!workflow) {
                return this.sendError("Workflow not found", {}, 404);
            }

            await workflows.update({
                is_active: !workflow.is_active
            }, {
                where: { id: workflowId }
            });

            return this.sendResponse(200, `Workflow ${workflow.is_active ? 'deactivated' : 'activated'} successfully`, {
                id: workflowId,
                is_active: !workflow.is_active
            });

        } catch (error) {
            console.error('[WORKFLOW] Toggle error:', error);
            return this.sendError(error.message, {}, 500);
        }
    }

    /**
     * Get workflow executions/history
     */
    async getExecutions({ request, response }) {
        this.request = request;
        this.response = response;

        try {
            const workflowId = request.params.id;

            // Verify workflow exists
            const workflow = await workflows.findByPk(workflowId);
            if (!workflow) {
                return this.sendError("Workflow not found", {}, 404);
            }

            const page = parseInt(request.query.page) || 1;
            const limit = parseInt(request.query.limit) || 20;
            const offset = (page - 1) * limit;

            const { count, rows } = await workflow_executions.findAndCountAll({
                where: { workflow_id: workflowId },
                order: [['createdAt', 'DESC']],
                limit,
                offset
            });

            // Return directly without going through Workflow Resource transformer
            return response.status(200).json({
                status: true,
                code: 200,
                message: "Executions retrieved successfully",
                data: {
                    total: count,
                    page,
                    limit,
                    executions: rows
                }
            });

        } catch (error) {
            console.error('[WORKFLOW] Get executions error:', error);
            return this.sendError(error.message, {}, 500);
        }
    }

    /**
     * Get all available step types with their configurations
     */
    async getStepTypes({ request, response }) {
        const stepTypes = {
            triggers: [
                { value: 'order_created', label: 'Order Created', description: 'When a new order is created' },
                { value: 'order_paid', label: 'Order Paid', description: 'When an order payment is completed' },
                { value: 'order_approved', label: 'Order Approved', description: 'When an order is approved by provider' },
                { value: 'order_cancelled', label: 'Order Cancelled', description: 'When an order is cancelled' },
                { value: 'order_shipped', label: 'Order Shipped', description: 'When an order is shipped' },
                { value: 'order_delivered', label: 'Order Delivered', description: 'When an order is delivered' },
                { value: 'refill_due', label: 'Refill Due', description: 'When a refill is due (3 days before)' },
                { value: 'patient_created', label: 'Patient Created', description: 'When a new patient is registered' },
                { value: 'payment_failed', label: 'Payment Failed', description: 'When a payment fails' }
            ],
            actions: [
                {
                    value: 'send_push',
                    label: 'Send Push Notification',
                    description: 'Send a push notification to the patient',
                    config_fields: [
                        { name: 'title', type: 'string', required: true, label: 'Title' },
                        { name: 'message', type: 'text', required: true, label: 'Message' }
                    ]
                },
                {
                    value: 'send_sms',
                    label: 'Send SMS',
                    description: 'Send an SMS to the patient',
                    config_fields: [
                        { name: 'message', type: 'text', required: true, label: 'Message', max_length: 160 }
                    ]
                },
                {
                    value: 'send_email',
                    label: 'Send Email',
                    description: 'Send an email to the patient',
                    config_fields: [
                        { name: 'subject', type: 'string', required: true, label: 'Subject' },
                        { name: 'body', type: 'html', required: true, label: 'Body' }
                    ]
                }
            ],
            delay: {
                label: 'Delay/Wait',
                description: 'Wait for a specified duration before next step',
                config_fields: [
                    { name: 'delay_minutes', type: 'number', required: true, label: 'Delay (minutes)' }
                ]
            },
            variables: {
                patient: [
                    { name: '{{patient.id}}', description: 'Patient ID' },
                    { name: '{{patient.name}}', description: 'Patient full name' },
                    { name: '{{patient.firstname}}', description: 'Patient first name' },
                    { name: '{{patient.lastname}}', description: 'Patient last name' },
                    { name: '{{patient.email}}', description: 'Patient email' },
                    { name: '{{patient.mobile_no}}', description: 'Patient phone number' }
                ],
                order: [
                    { name: '{{order.id}}', description: 'Order ID' },
                    { name: '{{order.order_number}}', description: 'Order number' },
                    { name: '{{order.total_amount}}', description: 'Order total amount' },
                    { name: '{{order.status}}', description: 'Order status' },
                    { name: '{{order.shipping_address}}', description: 'Shipping address' }
                ],
                medication: [
                    { name: '{{medication.name}}', description: 'Medication name (first item)' },
                    { name: '{{medication.price}}', description: 'Medication price' },
                    { name: '{{medication.quantity}}', description: 'Medication quantity' },
                    { name: '{{medication.rx_number}}', description: 'Prescription number' },
                    { name: '{{medication.sig}}', description: 'Medication instructions (SIG)' },
                    { name: '{{medications_list}}', description: 'Comma-separated list of all medication names' }
                ]
            }
        };

        return response.status(200).json({
            status: true,
            message: "Step types retrieved",
            data: stepTypes
        });
    }

    /**
     * Get available trigger types
     */
    async getTriggerTypes({ request, response }) {
        const triggerTypes = [
            { value: 'order_created', label: 'Order Created', description: 'When a new order is created' },
            { value: 'order_paid', label: 'Order Paid', description: 'When an order payment is completed' },
            { value: 'order_approved', label: 'Order Approved', description: 'When an order is approved by provider' },
            { value: 'order_cancelled', label: 'Order Cancelled', description: 'When an order is cancelled' },
            { value: 'order_shipped', label: 'Order Shipped', description: 'When an order is shipped' },
            { value: 'order_delivered', label: 'Order Delivered', description: 'When an order is delivered' },
            { value: 'refill_due', label: 'Refill Due', description: 'When a refill is due (3 days before)' },
            { value: 'patient_created', label: 'Patient Created', description: 'When a new patient is registered' },
            { value: 'payment_failed', label: 'Payment Failed', description: 'When a payment fails' }
        ];

        return response.status(200).json({
            status: true,
            message: "Trigger types retrieved",
            data: triggerTypes
        });
    }

    /**
     * Get available action types
     */
    async getActionTypes({ request, response }) {
        const actionTypes = [
            {
                value: 'send_push',
                label: 'Send Push Notification',
                description: 'Send a push notification to the patient',
                config_fields: [
                    { name: 'title', type: 'string', required: true, label: 'Title' },
                    { name: 'message', type: 'text', required: true, label: 'Message' }
                ]
            },
            {
                value: 'send_sms',
                label: 'Send SMS',
                description: 'Send an SMS to the patient',
                config_fields: [
                    { name: 'message', type: 'text', required: true, label: 'Message', max_length: 160 }
                ]
            },
            {
                value: 'send_email',
                label: 'Send Email',
                description: 'Send an email to the patient',
                config_fields: [
                    { name: 'subject', type: 'string', required: true, label: 'Subject' },
                    { name: 'body', type: 'html', required: true, label: 'Body' }
                ]
            }
        ];

        return response.status(200).json({
            status: true,
            message: "Action types retrieved",
            data: actionTypes
        });
    }
}

module.exports = WorkflowController;
