/**
 * WorkflowEngine Service
 * Handles step-based workflow execution when triggers fire
 */
const { workflows, workflow_steps, workflow_executions, users, orders, order_items, medications } = require('../Database');
const { Op } = require('sequelize');
const Notification = require('../Models/Notification');
const SmsHandler = require('../Libraries/SmsHandler/index');
const nodemailer = require('nodemailer');
const { NOTIFICATION_TYPES } = require('../config/enum');

class WorkflowEngine {
    constructor() {
        this.transporter = null;
        this.initEmailTransporter();
    }

    static instance() {
        return new WorkflowEngine();
    }

    initEmailTransporter() {
        try {
            this.transporter = nodemailer.createTransport({
                host: process.env.MAIL_HOST,
                port: process.env.MAIL_PORT,
                secure: true,
                requireTLS: true,
                auth: {
                    user: process.env.MAIL_EMAIL,
                    pass: process.env.MAIL_PASSWORD
                },
                tls: {
                    rejectUnauthorized: false
                }
            });
        } catch (err) {
            console.error('[WORKFLOW ENGINE] Email transporter init error:', err.message);
        }
    }

    /**
     * Fire trigger and execute matching workflows
     * @param {string} triggerType - Type of trigger (order_created, order_paid, etc.)
     * @param {object} context - Context data (patient, order, etc.)
     * @param {number} locationId - Location ID (optional)
     */
    async fireTrigger(triggerType, context, locationId = null) {
        try {
            console.log(`[WORKFLOW ENGINE] Firing trigger: ${triggerType}`);

            // Find all active workflows with trigger steps matching this type
            const matchingWorkflows = await this.getWorkflowsByTrigger(triggerType, locationId);

            if (!matchingWorkflows || matchingWorkflows.length === 0) {
                console.log(`[WORKFLOW ENGINE] No workflows found for trigger: ${triggerType}`);
                return { triggered: 0 };
            }

            console.log(`[WORKFLOW ENGINE] Found ${matchingWorkflows.length} workflow(s) for trigger: ${triggerType}`);

            // Enrich context with medication data if order exists
            await this.enrichContextWithMedication(context);

            let triggered = 0;
            for (const workflowData of matchingWorkflows) {
                try {
                    const { workflow, triggerStep } = workflowData;

                    // Check if trigger has conditions
                    if (triggerStep.config?.conditions && !this.evaluateConditions(triggerStep.config.conditions, context)) {
                        console.log(`[WORKFLOW ENGINE] Conditions not met for workflow ${workflow.id}`);
                        continue;
                    }

                    // Create execution record
                    const execution = await this.createExecution(workflow, triggerType, triggerStep, context);

                    // Start executing from trigger's next step
                    await this.executeFromStep(execution, workflow, triggerStep.next_step_order, context);
                    triggered++;
                } catch (err) {
                    console.error(`[WORKFLOW ENGINE] Error executing workflow ${workflowData.workflow.id}:`, err.message);
                }
            }

            return { triggered };
        } catch (err) {
            console.error('[WORKFLOW ENGINE] Fire trigger error:', err);
            return { triggered: 0, error: err.message };
        }
    }

    /**
     * Get active workflows by trigger type
     * Returns workflows that have a trigger step matching the type
     */
    async getWorkflowsByTrigger(triggerType, locationId = null) {
        const whereCondition = {
            is_active: true,
            deletedAt: null
        };

        // Include workflows for specific location OR global workflows
        if (locationId) {
            whereCondition[Op.or] = [
                { location_id: locationId },
                { location_id: null }
            ];
        }

        const allWorkflows = await workflows.findAll({
            where: whereCondition,
            include: [
                {
                    model: workflow_steps,
                    as: 'steps'
                }
            ],
            order: [
                [{ model: workflow_steps, as: 'steps' }, 'step_order', 'ASC']
            ]
        });

        console.log(`[WORKFLOW ENGINE] Found ${allWorkflows.length} active workflow(s)`);

        // Find workflows that have a trigger step matching the type
        const matchingWorkflows = [];
        for (const workflow of allWorkflows) {
            console.log(`[WORKFLOW ENGINE] Checking workflow ${workflow.id}: ${workflow.name}, steps: ${workflow.steps?.length || 0}`);

            const triggerSteps = (workflow.steps || []).filter(step => {
                // Parse config if it's a string
                let config = step.config;
                if (typeof config === 'string') {
                    try {
                        config = JSON.parse(config);
                    } catch (e) {
                        console.error(`[WORKFLOW ENGINE] Failed to parse step config:`, e.message);
                        return false;
                    }
                }

                const isMatch = step.step_type === 'trigger' && config?.type === triggerType;
                console.log(`[WORKFLOW ENGINE] Step ${step.id}: type=${step.step_type}, config.type=${config?.type}, looking for=${triggerType}, match=${isMatch}`);
                return isMatch;
            });

            for (const triggerStep of triggerSteps) {
                matchingWorkflows.push({ workflow, triggerStep });
            }
        }

        return matchingWorkflows;
    }

    /**
     * Evaluate trigger conditions
     */
    evaluateConditions(conditions, context) {
        if (!conditions || Object.keys(conditions).length === 0) {
            return true;
        }

        try {
            for (const [key, condition] of Object.entries(conditions)) {
                const value = this.getNestedValue(context, key);

                if (typeof condition === 'object') {
                    for (const [operator, compareValue] of Object.entries(condition)) {
                        if (!this.compareValues(value, operator, compareValue)) {
                            return false;
                        }
                    }
                } else {
                    if (value !== condition) {
                        return false;
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('[WORKFLOW ENGINE] Condition evaluation error:', err.message);
            return false;
        }
    }

    getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => current?.[key], obj);
    }

    compareValues(value, operator, compareValue) {
        switch (operator) {
            case 'eq': return value === compareValue;
            case 'ne': return value !== compareValue;
            case 'gt': return value > compareValue;
            case 'gte': return value >= compareValue;
            case 'lt': return value < compareValue;
            case 'lte': return value <= compareValue;
            case 'in': return Array.isArray(compareValue) && compareValue.includes(value);
            case 'nin': return Array.isArray(compareValue) && !compareValue.includes(value);
            default: return value === compareValue;
        }
    }

    /**
     * Create workflow execution record
     */
    async createExecution(workflow, triggerType, triggerStep, context) {
        console.log(`[WORKFLOW ENGINE] Creating execution for workflow ${workflow.id}, trigger: ${triggerType}`);
        const execution = await workflow_executions.create({
            workflow_id: workflow.id,
            trigger_type: triggerType,
            reference_type: context.reference_type || null,
            reference_id: context.reference_id || null,
            patient_id: context.patient?.id || context.patient_id || null,
            status: 'running',
            current_step_order: triggerStep.step_order,
            context: context,
            execution_log: [{
                step_order: triggerStep.step_order,
                step_type: 'trigger',
                trigger_type: triggerType,
                success: true,
                executed_at: new Date()
            }],
            started_at: new Date()
        });
        console.log(`[WORKFLOW ENGINE] Created execution ${execution.id}`);
        return execution;
    }

    /**
     * Execute workflow from a specific step order
     */
    async executeFromStep(execution, workflow, stepOrder, context) {
        // If no next step, workflow is complete
        if (stepOrder === null || stepOrder === undefined) {
            await this.completeExecution(execution, 'completed');
            return;
        }

        // Find the step by order
        const steps = workflow.steps || [];
        const step = steps.find(s => s.step_order === stepOrder);

        if (!step) {
            console.error(`[WORKFLOW ENGINE] Step ${stepOrder} not found in workflow ${workflow.id}`);
            await this.completeExecution(execution, 'failed', `Step ${stepOrder} not found`);
            return;
        }

        await this.executeStep(execution, workflow, step, context);
    }

    /**
     * Execute a single step
     */
    async executeStep(execution, workflow, step, context) {
        const stepType = step.step_type;
        const config = step.config || {};

        // Update execution status
        await workflow_executions.update({
            status: 'running',
            current_step_order: step.step_order
        }, {
            where: { id: execution.id }
        });

        console.log(`[WORKFLOW ENGINE] Executing step ${step.step_order} (${stepType}) in workflow ${workflow.id}`);

        try {
            let result = { success: false };

            switch (stepType) {
                case 'trigger':
                    // Triggers are entry points, just move to next step
                    result = { success: true, message: 'Trigger step' };
                    break;

                case 'action':
                    result = await this.executeAction(config, context);
                    break;

                case 'delay':
                    result = await this.scheduleNextStep(execution, workflow, step, config, context);
                    return; // Don't continue to next step immediately

                default:
                    result = { success: false, error: `Unknown step type: ${stepType}` };
            }

            // Log step result
            await this.logStepResult(execution, step, result);

            if (!result.success) {
                await this.completeExecution(execution, 'failed', result.error);
                return;
            }

            // Continue to next step
            await this.executeFromStep(execution, workflow, step.next_step_order, context);

        } catch (err) {
            console.error(`[WORKFLOW ENGINE] Step execution error:`, err.message);
            await this.logStepResult(execution, step, { success: false, error: err.message });
            await this.completeExecution(execution, 'failed', err.message);
        }
    }

    /**
     * Execute an action step
     */
    async executeAction(config, context) {
        const actionType = config.action_type;

        switch (actionType) {
            case 'send_push':
                return await this.sendPushNotification(config, context);
            case 'send_sms':
                return await this.sendSms(config, context);
            case 'send_email':
                return await this.sendEmail(config, context);
            default:
                return { success: false, error: `Unknown action type: ${actionType}` };
        }
    }

    /**
     * Send push notification action
     */
    async sendPushNotification(config, context) {
        try {
            const patientId = context.patient?.id || context.patient_id;
            console.log(`[WORKFLOW ENGINE] Sending push notification to patient ${patientId}`);

            if (!patientId) {
                return { success: false, error: 'No patient ID in context' };
            }

            const title = this.replaceVariables(config.title, context);
            const message = this.replaceVariables(config.message, context);

            console.log(`[WORKFLOW ENGINE] Push notification - Title: ${title}, Message: ${message}`);

            // Build payload with all string values (Firebase requirement)
            // Using existing notification structure
            const payload = {
                title: title,
                message: message,
                ref_type: NOTIFICATION_TYPES.WORKFLOW_NOTIFICATION,
                ref_id: context.reference_id ? String(context.reference_id) : "",
                reference_type: context.reference_type ? String(context.reference_type) : ""
            };

            // Create notification using existing Notification model
            await Notification.instance().createRecord({}, {
                user_id: patientId,
                type: NOTIFICATION_TYPES.WORKFLOW_NOTIFICATION,
                title: title,
                message: message,
                payload: payload,
                is_read: 0
            });

            console.log(`[WORKFLOW ENGINE] Push notification created successfully`);
            return { success: true, message: 'Push notification sent' };
        } catch (err) {
            console.error('[WORKFLOW ENGINE] Push notification error:', err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * Send SMS action
     */
    async sendSms(config, context) {
        try {
            const patient = context.patient;
            if (!patient?.mobile_no) {
                return { success: false, error: 'No patient mobile number' };
            }

            const message = this.replaceVariables(config.message, context);

            // Use existing SMS handler
            const sms = SmsHandler.instance();
            if (!sms || !sms.client) {
                return { success: false, error: 'SMS service not configured' };
            }

            await sms.client.messages.create({
                body: message,
                from: process.env.TWILIO_PHONE_NUMBER,
                to: patient.mobile_no
            });

            return { success: true, message: 'SMS sent' };
        } catch (err) {
            console.error('[WORKFLOW ENGINE] SMS error:', err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * Send email action
     */
    async sendEmail(config, context) {
        try {
            const patient = context.patient;
            if (!patient?.email) {
                return { success: false, error: 'No patient email' };
            }

            if (!this.transporter) {
                return { success: false, error: 'Email transporter not configured' };
            }

            const subject = this.replaceVariables(config.subject, context);
            const body = this.replaceVariables(config.body, context);

            await this.transporter.sendMail({
                from: process.env.MAIL_FROM || process.env.MAIL_EMAIL,
                to: patient.email,
                subject: subject,
                html: body
            });

            return { success: true, message: 'Email sent' };
        } catch (err) {
            console.error('[WORKFLOW ENGINE] Email error:', err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * Schedule next step with delay
     */
    async scheduleNextStep(execution, workflow, currentStep, config, context) {
        const delayMinutes = parseInt(config.delay_minutes) || 0;
        const nextStepAt = new Date(Date.now() + delayMinutes * 60 * 1000);

        // Store the next step order to resume from
        const nextStepOrder = currentStep.next_step_order;

        await workflow_executions.update({
            status: 'pending',
            current_step_order: nextStepOrder,
            next_step_at: nextStepAt,
            context: context
        }, {
            where: { id: execution.id }
        });

        console.log(`[WORKFLOW ENGINE] Scheduled next step (${nextStepOrder}) at: ${nextStepAt}`);

        await this.logStepResult(execution, currentStep, {
            success: true,
            message: `Waiting for ${delayMinutes} minutes`
        });

        return { success: true, message: `Next step scheduled in ${delayMinutes} minutes` };
    }

    /**
     * Replace variables in template strings
     * Variables format: {{variable_name}} or {{object.property}}
     */
    replaceVariables(template, context) {
        if (!template) return '';

        return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (match, path) => {
            const value = this.getNestedValue(context, path);
            return value !== undefined && value !== null ? value : match;
        });
    }

    /**
     * Log step result to execution
     */
    async logStepResult(execution, step, result) {
        try {
            const currentExecution = await workflow_executions.findByPk(execution.id);
            const log = currentExecution?.execution_log || [];

            log.push({
                step_order: step.step_order,
                step_type: step.step_type,
                action_type: step.config?.action_type || null,
                success: result.success,
                message: result.message || result.error || null,
                executed_at: new Date()
            });

            await workflow_executions.update({
                execution_log: log
            }, {
                where: { id: execution.id }
            });
        } catch (err) {
            console.error('[WORKFLOW ENGINE] Log error:', err.message);
        }
    }

    /**
     * Complete workflow execution
     */
    async completeExecution(execution, status, errorMessage = null) {
        await workflow_executions.update({
            status: status,
            completed_at: new Date(),
            error_message: errorMessage
        }, {
            where: { id: execution.id }
        });

        console.log(`[WORKFLOW ENGINE] Execution ${execution.id} completed with status: ${status}`);
    }

    /**
     * Process pending delayed steps (called by cron)
     */
    async processDelayedSteps() {
        try {
            const now = new Date();

            // Find executions that are pending and due
            const pendingExecutions = await workflow_executions.findAll({
                where: {
                    status: 'pending',
                    next_step_at: {
                        [Op.lte]: now
                    }
                },
                include: [
                    {
                        model: workflows,
                        as: 'workflow',
                        include: [
                            {
                                model: workflow_steps,
                                as: 'steps'
                            }
                        ]
                    }
                ]
            });

            if (pendingExecutions.length === 0) {
                return { processed: 0 };
            }

            console.log(`[WORKFLOW ENGINE] Processing ${pendingExecutions.length} delayed step(s)`);

            let processed = 0;
            for (const execution of pendingExecutions) {
                try {
                    const workflow = execution.workflow;

                    // Check if workflow still exists and is active
                    if (!workflow) {
                        console.log(`[WORKFLOW ENGINE] Workflow not found for execution ${execution.id}, marking as failed`);
                        await this.completeExecution(execution, 'failed', 'Workflow no longer exists');
                        continue;
                    }

                    if (!workflow.is_active) {
                        console.log(`[WORKFLOW ENGINE] Workflow ${workflow.id} is inactive, cancelling execution ${execution.id}`);
                        await this.completeExecution(execution, 'cancelled', 'Workflow deactivated');
                        continue;
                    }

                    const context = execution.context || {};
                    const currentStepOrder = execution.current_step_order;

                    // Continue execution from current step
                    await this.executeFromStep(execution, workflow, currentStepOrder, context);
                    processed++;
                } catch (err) {
                    console.error(`[WORKFLOW ENGINE] Error processing delayed step ${execution.id}:`, err.message);
                    await this.completeExecution(execution, 'failed', err.message);
                }
            }

            return { processed };
        } catch (err) {
            console.error('[WORKFLOW ENGINE] Process delayed steps error:', err);
            return { processed: 0, error: err.message };
        }
    }

    /**
     * Get patient data for context
     */
    async getPatientContext(patientId) {
        try {
            const patient = await users.findByPk(patientId, {
                attributes: ['id', 'name', 'firstname', 'lastname', 'email', 'mobile_no']
            });
            return patient ? patient.toJSON() : null;
        } catch (err) {
            console.error('[WORKFLOW ENGINE] Get patient context error:', err.message);
            return null;
        }
    }

    /**
     * Get medication data for context from order
     */
    async getMedicationContext(orderId) {
        try {
            const orderWithItems = await orders.findByPk(orderId, {
                include: [
                    {
                        model: order_items,
                        as: 'order_items',
                        include: [
                            {
                                model: medications,
                                as: 'item_medication',
                                attributes: ['id', 'name', 'price', 'description', 'instruction']
                            }
                        ]
                    }
                ]
            });

            if (!orderWithItems || !orderWithItems.order_items || orderWithItems.order_items.length === 0) {
                return { medication: null, medications_list: '' };
            }

            const items = orderWithItems.order_items;
            const firstItem = items[0];
            const firstMedication = firstItem.item_medication;

            // Create medication context from first item
            const medication = {
                id: firstMedication?.id,
                name: firstMedication?.name,
                price: firstItem.price,
                quantity: firstItem.quantity,
                rx_number: firstItem.rx_number,
                sig: firstItem.sig,
                description: firstMedication?.description,
                instruction: firstMedication?.instruction
            };

            // Create comma-separated list of all medication names
            const medications_list = items
                .map(item => item.item_medication?.name)
                .filter(name => name)
                .join(', ');

            return { medication, medications_list };
        } catch (err) {
            console.error('[WORKFLOW ENGINE] Get medication context error:', err.message);
            return { medication: null, medications_list: '' };
        }
    }

    /**
     * Enrich context with medication data if order exists
     */
    async enrichContextWithMedication(context) {
        if (context.order?.id && !context.medication) {
            const medContext = await this.getMedicationContext(context.order.id);
            context.medication = medContext.medication;
            context.medications_list = medContext.medications_list;
        }
        return context;
    }
}

module.exports = WorkflowEngine;
