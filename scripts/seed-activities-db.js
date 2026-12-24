/**
 * Seed Activities Direct Database Script
 *
 * This script directly inserts activity records into the user_activities table.
 * It doesn't require API tokens - just a database connection.
 *
 * Usage:
 *   node scripts/seed-activities-db.js
 *
 * Prerequisites:
 *   - Database must be accessible
 *   - user_activities table must exist (run server with --alter first)
 */

require('dotenv').config();

const db = require('../app/Database');
const {ACTIVITY_TYPES} = require('../app/config/enum');

// Configuration
const CONFIG = {
    // Number of activities to generate per type
    activitiesPerType: 5,
    // Date range for activities (last N days)
    daysBack: 30
};

// Helper to generate random date within range
function randomDate(daysBack) {
    const now = new Date();
    const past = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);
    return new Date(past.getTime() + Math.random() * (now.getTime() - past.getTime()));
}

// Helper to get random item from array
function randomFrom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

async function seedActivities() {
    console.log('\n========================================');
    console.log('   Direct Database Activity Seeder');
    console.log('========================================\n');

    try {
        // Get existing users and locations
        const users = await db.users.findAll({
            where: {deletedAt: null},
            attributes: ['id', 'location_id'],
            limit: 10,
            raw: true
        });

        const locations = await db.locations.findAll({
            where: {deletedAt: null},
            attributes: ['id'],
            raw: true
        });

        if (users.length === 0) {
            console.log('⚠️  No users found. Please create some users first.');
            process.exit(1);
        }

        console.log(`Found ${users.length} users and ${locations.length} locations\n`);

        const activities = [];
        const activityTypes = Object.values(ACTIVITY_TYPES);

        // Generate activities for each type
        for (const activityType of activityTypes) {
            for (let i = 0; i < CONFIG.activitiesPerType; i++) {
                const user = randomFrom(users);
                const location = locations.length > 0 ? randomFrom(locations) : null;
                const createdAt = randomDate(CONFIG.daysBack);

                activities.push({
                    user_id: user.id,
                    location_id: user.location_id || (location ? location.id : null),
                    activity_type: activityType,
                    reference_type: getRefType(activityType),
                    reference_id: Math.floor(Math.random() * 1000) + 1,
                    metadata: JSON.stringify(getMetadata(activityType)),
                    createdAt: createdAt,
                    updatedAt: createdAt
                });
            }
        }

        console.log(`Inserting ${activities.length} activities...\n`);

        // Bulk insert
        await db.user_activities.bulkCreate(activities);

        console.log('✓ Activities seeded successfully!\n');

        // Show summary
        const summary = await db.user_activities.findAll({
            attributes: [
                'activity_type',
                [db.Sequelize.fn('COUNT', db.Sequelize.col('id')), 'count']
            ],
            group: ['activity_type'],
            raw: true
        });

        console.log('Activity Summary:');
        console.log('─'.repeat(40));
        summary.forEach(item => {
            console.log(`  ${item.activity_type}: ${item.count}`);
        });
        console.log('─'.repeat(40));

        const total = summary.reduce((acc, item) => acc + parseInt(item.count), 0);
        console.log(`  Total: ${total}\n`);

    } catch (error) {
        console.error('Error seeding activities:', error);
        process.exit(1);
    }

    process.exit(0);
}

function getRefType(activityType) {
    const refTypes = {
        [ACTIVITY_TYPES.ORDER_PLACED]: 'orders',
        [ACTIVITY_TYPES.ORDER_PAID]: 'orders',
        [ACTIVITY_TYPES.ORDER_APPROVED]: 'orders',
        [ACTIVITY_TYPES.ORDER_CANCELLED]: 'orders',
        [ACTIVITY_TYPES.MED_PROGRAM_REQUESTED]: 'user_medication_program_details',
        [ACTIVITY_TYPES.MED_PROGRAM_ACCEPTED]: 'user_medication_program_details',
        [ACTIVITY_TYPES.MED_PROGRAM_REJECTED]: 'user_medication_program_details',
        [ACTIVITY_TYPES.REFERRAL_SUBMITTED]: 'referrals',
        [ACTIVITY_TYPES.REFERRAL_FORM_FILLED]: 'referrals',
        [ACTIVITY_TYPES.REFERRAL_BOOKING_CONFIRMED]: 'referrals',
        [ACTIVITY_TYPES.REFERRAL_REWARDS_EARNED]: 'referrals',
        [ACTIVITY_TYPES.REDEEM_REQUESTED]: 'redeem_requests',
        [ACTIVITY_TYPES.REDEEM_COMPLETED]: 'redeem_requests',
        [ACTIVITY_TYPES.USER_REGISTERED]: 'users',
        [ACTIVITY_TYPES.USER_LOGIN]: 'users',
        [ACTIVITY_TYPES.SUPPORT_QUERY_SUBMITTED]: 'support_queries'
    };
    return refTypes[activityType] || null;
}

function getMetadata(activityType) {
    const metadata = {
        [ACTIVITY_TYPES.ORDER_PLACED]: {
            order_number: `ORD-${Math.floor(Math.random() * 1000000)}`,
            total_amount: (Math.random() * 500).toFixed(2)
        },
        [ACTIVITY_TYPES.ORDER_PAID]: {
            payment_method: randomFrom(['card', 'cash', 'insurance']),
            amount: (Math.random() * 500).toFixed(2)
        },
        [ACTIVITY_TYPES.ORDER_APPROVED]: {
            approved_by: 'admin'
        },
        [ACTIVITY_TYPES.ORDER_CANCELLED]: {
            reason: randomFrom(['Customer request', 'Out of stock', 'Payment failed'])
        },
        [ACTIVITY_TYPES.MED_PROGRAM_REQUESTED]: {
            program_type: randomFrom(['GLP-1', 'Weight Management', 'Diabetes Care'])
        },
        [ACTIVITY_TYPES.MED_PROGRAM_ACCEPTED]: {
            approved_by: 'admin'
        },
        [ACTIVITY_TYPES.MED_PROGRAM_REJECTED]: {
            reason: randomFrom(['Incomplete information', 'Not eligible', 'Medical review required'])
        },
        [ACTIVITY_TYPES.REFERRAL_SUBMITTED]: {
            referral_code: `REF${Math.floor(Math.random() * 10000)}`
        },
        [ACTIVITY_TYPES.REFERRAL_FORM_FILLED]: {
            form_completed: true
        },
        [ACTIVITY_TYPES.REFERRAL_BOOKING_CONFIRMED]: {
            booking_date: randomDate(7).toISOString()
        },
        [ACTIVITY_TYPES.REFERRAL_REWARDS_EARNED]: {
            points_earned: Math.floor(Math.random() * 500) + 50
        },
        [ACTIVITY_TYPES.REDEEM_REQUESTED]: {
            points: Math.floor(Math.random() * 1000) + 100,
            value: (Math.random() * 100).toFixed(2)
        },
        [ACTIVITY_TYPES.REDEEM_COMPLETED]: {
            method: randomFrom(['Gift Card', 'Bank Transfer', 'Store Credit'])
        },
        [ACTIVITY_TYPES.USER_REGISTERED]: {
            registration_source: randomFrom(['web', 'mobile', 'referral'])
        },
        [ACTIVITY_TYPES.USER_LOGIN]: {
            device: randomFrom(['iOS', 'Android', 'Web']),
            ip: `192.168.1.${Math.floor(Math.random() * 255)}`
        },
        [ACTIVITY_TYPES.SUPPORT_QUERY_SUBMITTED]: {
            category: randomFrom(['Billing', 'Technical', 'General', 'Medication'])
        }
    };
    return metadata[activityType] || {};
}

// Run seeder
seedActivities();
