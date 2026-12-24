/**
 * Seed Activities Script
 *
 * This script performs various API calls to generate activity logs in the user_activities table.
 *
 * Usage:
 *   node scripts/seed-activities.js
 *
 * Prerequisites:
 *   - Server must be running
 *   - Valid admin_token and client_id must be set in .env or passed as arguments
 *   - At least one user, provider, and location must exist in the database
 */

const axios = require('axios');

// Configuration - Update these values
const CONFIG = {
    baseUrl: process.env.BASE_URL || 'http://localhost:3000',
    adminToken: process.env.ADMIN_TOKEN || '',
    clientId: process.env.CLIENT_ID || '',
    userToken: process.env.USER_TOKEN || '',
    // IDs - Update based on your database
    patientId: process.env.PATIENT_ID || 1,
    providerId: process.env.PROVIDER_ID || 2,
    locationId: process.env.LOCATION_ID || 1
};

// Axios instance for admin requests
const adminApi = axios.create({
    baseURL: CONFIG.baseUrl,
    headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.adminToken}`,
        'client_id': CONFIG.clientId
    }
});

// Axios instance for user requests
const userApi = axios.create({
    baseURL: CONFIG.baseUrl,
    headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.userToken}`,
        'client_id': CONFIG.clientId
    }
});

// Helper function to log results
function log(action, success, data = null) {
    const status = success ? '✓' : '✗';
    console.log(`${status} ${action}`);
    if (data && !success) {
        console.log(`  Error: ${JSON.stringify(data)}`);
    }
}

// Helper function to wait
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Activity generators
const activities = {
    /**
     * Create an order (logs ORDER_PLACED activity)
     */
    async createOrder() {
        try {
            const response = await adminApi.post('/api/admin/order', {
                patient_id: CONFIG.patientId,
                due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                items: [
                    {
                        medication_id: 1,
                        quantity: 2,
                        price: 50.00
                    }
                ]
            });
            log('Create Order (ORDER_PLACED)', response.data.code === 200, response.data);
            return response.data.data?.id;
        } catch (error) {
            log('Create Order (ORDER_PLACED)', false, error.response?.data || error.message);
            return null;
        }
    },

    /**
     * Update order to PAID status (logs ORDER_PAID activity)
     */
    async payOrder(orderId) {
        if (!orderId) return;
        try {
            const response = await adminApi.patch(`/api/admin/order/${orderId}`, {
                status: 20, // ORDER_STATUS.PAID
                payment_status: 20
            });
            log('Pay Order (ORDER_PAID)', response.data.code === 200, response.data);
        } catch (error) {
            log('Pay Order (ORDER_PAID)', false, error.response?.data || error.message);
        }
    },

    /**
     * Update order to APPROVED status (logs ORDER_APPROVED activity)
     */
    async approveOrder(orderId) {
        if (!orderId) return;
        try {
            const response = await adminApi.patch(`/api/admin/order/${orderId}`, {
                status: 40 // ORDER_STATUS.APPROVED
            });
            log('Approve Order (ORDER_APPROVED)', response.data.code === 200, response.data);
        } catch (error) {
            log('Approve Order (ORDER_APPROVED)', false, error.response?.data || error.message);
        }
    },

    /**
     * Create and cancel an order (logs ORDER_CANCELLED activity)
     */
    async createAndCancelOrder() {
        try {
            // Create order first
            const createResponse = await adminApi.post('/api/admin/order', {
                patient_id: CONFIG.patientId,
                due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                items: [
                    {
                        medication_id: 1,
                        quantity: 1,
                        price: 25.00
                    }
                ]
            });

            if (createResponse.data.code === 200 && createResponse.data.data?.id) {
                const orderId = createResponse.data.data.id;
                // Cancel it
                const cancelResponse = await adminApi.patch(`/api/admin/order/${orderId}`, {
                    status: 60 // ORDER_STATUS.CANCELLED
                });
                log('Cancel Order (ORDER_CANCELLED)', cancelResponse.data.code === 200, cancelResponse.data);
            }
        } catch (error) {
            log('Cancel Order (ORDER_CANCELLED)', false, error.response?.data || error.message);
        }
    },

    /**
     * Create medication program request (logs MED_PROGRAM_REQUESTED activity)
     */
    async createMedicationProgramRequest() {
        try {
            const response = await userApi.post('/api/user/user-medication-program-detail', {
                questionnaire: JSON.stringify({
                    q1: "Answer 1",
                    q2: "Answer 2",
                    q3: "Answer 3"
                })
            });
            log('Create Medication Program Request (MED_PROGRAM_REQUESTED)', response.data.code === 200, response.data);
            return response.data.data?.id;
        } catch (error) {
            log('Create Medication Program Request (MED_PROGRAM_REQUESTED)', false, error.response?.data || error.message);
            return null;
        }
    },

    /**
     * Accept medication program (logs MED_PROGRAM_ACCEPTED activity)
     */
    async acceptMedicationProgram(programId) {
        if (!programId) return;
        try {
            const response = await adminApi.patch(`/api/admin/user-medication-program-detail/${programId}`, {
                status: 20 // MEDICATION_PROGRAM_STATUS.ACCEPTED
            });
            log('Accept Medication Program (MED_PROGRAM_ACCEPTED)', response.data.code === 200, response.data);
        } catch (error) {
            log('Accept Medication Program (MED_PROGRAM_ACCEPTED)', false, error.response?.data || error.message);
        }
    },

    /**
     * Reject medication program (logs MED_PROGRAM_REJECTED activity)
     */
    async rejectMedicationProgram(programId) {
        if (!programId) return;
        try {
            const response = await adminApi.patch(`/api/admin/user-medication-program-detail/${programId}`, {
                status: 30 // MEDICATION_PROGRAM_STATUS.REJECTED
            });
            log('Reject Medication Program (MED_PROGRAM_REJECTED)', response.data.code === 200, response.data);
        } catch (error) {
            log('Reject Medication Program (MED_PROGRAM_REJECTED)', false, error.response?.data || error.message);
        }
    },

    /**
     * Create support query (logs SUPPORT_QUERY_SUBMITTED activity)
     */
    async createSupportQuery() {
        try {
            const response = await userApi.post('/api/user/support-query', {
                name: "Test User",
                email: "test@example.com",
                message: "This is a test support query for activity logging."
            });
            log('Create Support Query (SUPPORT_QUERY_SUBMITTED)', response.data.code === 200, response.data);
            return response.data.data?.id;
        } catch (error) {
            log('Create Support Query (SUPPORT_QUERY_SUBMITTED)', false, error.response?.data || error.message);
            return null;
        }
    },

    /**
     * Create redeem request (logs REDEEM_REQUESTED activity)
     */
    async createRedeemRequest() {
        try {
            const response = await userApi.post('/api/user/redeem-request', {
                points: 100
            });
            log('Create Redeem Request (REDEEM_REQUESTED)', response.data.code === 200, response.data);
            return response.data.data?.id;
        } catch (error) {
            log('Create Redeem Request (REDEEM_REQUESTED)', false, error.response?.data || error.message);
            return null;
        }
    },

    /**
     * Complete redeem request (logs REDEEM_COMPLETED activity)
     */
    async completeRedeemRequest(redeemId) {
        if (!redeemId) return;
        try {
            const response = await adminApi.patch(`/api/admin/redeem-request/${redeemId}`, {
                status: 20 // REDEEM_REQUEST_STATUS.COMPLETED
            });
            log('Complete Redeem Request (REDEEM_COMPLETED)', response.data.code === 200, response.data);
        } catch (error) {
            log('Complete Redeem Request (REDEEM_COMPLETED)', false, error.response?.data || error.message);
        }
    },

    /**
     * Register a new user (logs USER_REGISTERED activity)
     */
    async registerUser() {
        const timestamp = Date.now();
        try {
            const response = await axios.post(`${CONFIG.baseUrl}/api/user/register`, {
                firstname: "Test",
                lastname: `User${timestamp}`,
                email: `testuser${timestamp}@example.com`,
                mobile_no: `+1${timestamp.toString().slice(-10)}`,
                password: "Test@1234",
                confirm_password: "Test@1234",
                location_id: CONFIG.locationId
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'client_id': CONFIG.clientId
                }
            });
            log('Register User (USER_REGISTERED)', response.data.code === 200, response.data);
        } catch (error) {
            log('Register User (USER_REGISTERED)', false, error.response?.data || error.message);
        }
    }
};

// Main execution
async function main() {
    console.log('\n========================================');
    console.log('   Activity Seeding Script');
    console.log('========================================\n');

    console.log('Configuration:');
    console.log(`  Base URL: ${CONFIG.baseUrl}`);
    console.log(`  Patient ID: ${CONFIG.patientId}`);
    console.log(`  Provider ID: ${CONFIG.providerId}`);
    console.log(`  Location ID: ${CONFIG.locationId}`);
    console.log(`  Admin Token: ${CONFIG.adminToken ? '****' + CONFIG.adminToken.slice(-4) : 'NOT SET'}`);
    console.log(`  User Token: ${CONFIG.userToken ? '****' + CONFIG.userToken.slice(-4) : 'NOT SET'}`);
    console.log(`  Client ID: ${CONFIG.clientId || 'NOT SET'}`);
    console.log('\n');

    if (!CONFIG.adminToken || !CONFIG.clientId) {
        console.log('⚠️  Warning: ADMIN_TOKEN or CLIENT_ID not set. Some activities may fail.\n');
    }

    console.log('Starting activity generation...\n');
    console.log('--- Order Activities ---');

    // Order activities
    const orderId = await activities.createOrder();
    await sleep(500);
    await activities.payOrder(orderId);
    await sleep(500);
    await activities.approveOrder(orderId);
    await sleep(500);
    await activities.createAndCancelOrder();
    await sleep(500);

    console.log('\n--- Medication Program Activities ---');

    // Medication program activities (requires user token)
    if (CONFIG.userToken) {
        const programId1 = await activities.createMedicationProgramRequest();
        await sleep(500);
        await activities.acceptMedicationProgram(programId1);
        await sleep(500);

        const programId2 = await activities.createMedicationProgramRequest();
        await sleep(500);
        await activities.rejectMedicationProgram(programId2);
        await sleep(500);
    } else {
        console.log('⚠️  Skipping medication program activities (USER_TOKEN not set)');
    }

    console.log('\n--- Support Query Activities ---');

    // Support query
    if (CONFIG.userToken) {
        await activities.createSupportQuery();
        await sleep(500);
    } else {
        console.log('⚠️  Skipping support query activities (USER_TOKEN not set)');
    }

    console.log('\n--- Redeem Activities ---');

    // Redeem activities
    if (CONFIG.userToken) {
        const redeemId = await activities.createRedeemRequest();
        await sleep(500);
        await activities.completeRedeemRequest(redeemId);
        await sleep(500);
    } else {
        console.log('⚠️  Skipping redeem activities (USER_TOKEN not set)');
    }

    console.log('\n--- User Registration ---');

    // User registration
    await activities.registerUser();
    await sleep(500);
    await activities.registerUser();
    await sleep(500);

    console.log('\n========================================');
    console.log('   Activity Seeding Complete!');
    console.log('========================================\n');
    console.log('You can now check the activities using:');
    console.log('  GET /api/admin/report/activities');
    console.log('  GET /api/admin/report/activities/list');
    console.log('\n');
}

// Run the script
main().catch(console.error);
