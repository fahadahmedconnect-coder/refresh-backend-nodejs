const cron = require('node-cron');
const Order = require("./app/Models/Order");
const ScheduledNotification = require("./app/Models/ScheduledNotification");
const WorkflowEngine = require("./app/Services/WorkflowEngine");

console.log("[CRON] Cron jobs initialized at:", new Date().toISOString());

/* run daily at 12 AM  0 0 * * * */
cron.schedule('0 0 * * *', async () => {
    console.log("[CRON] Running daily midnight job: checkOverDueOrders");
    /* check over due orders and update status to cancelled */
    await Order.instance().checkOverDueOrders();
});

// Runs every day at 9 AM.
cron.schedule('0 9 * * *', async () => {
    console.log("[CRON] Running daily 9 AM job: orderPaymentReminder");
    /* order payment reminder */
    await Order.instance().orderPaymentReminder();
});

// Runs every minute - Process auto refills (FOR TESTING - change to '0 8 * * *' for production)
/* run daily at 12 AM  0 0 * * * */
cron.schedule('0 0 * * *', async () => {
    try {
        console.log("[CRON] Running every minute job: processRefillOrders");
        await Order.instance().processRefillOrders();
    } catch (err) {
        console.log("[CRON] Error in processRefillOrders:", err.message);
    }
});

// Runs every day at 10 AM - Send refill reminders (3 days before)
cron.schedule('0 10 * * *', async () => {
    console.log("[CRON] Running daily 10 AM job: sendRefillReminders");
    await Order.instance().sendRefillReminders();
});

// Runs every minute to check scheduled notifications
cron.schedule('* * * * *', async () => {
    try {
        await ScheduledNotification.instance().processScheduledNotifications();
    } catch (err) {
        console.log("[CRON] Error in scheduled notifications:", err.message);
    }
});

// Runs every minute to process delayed workflow steps
cron.schedule('* * * * *', async () => {
    try {
        await WorkflowEngine.instance().processDelayedSteps();
    } catch (err) {
        console.log("[CRON] Error in workflow delayed steps:", err.message);
    }
});