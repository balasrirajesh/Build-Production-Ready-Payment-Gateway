// import Redis from 'ioredis';
// import { query } from '../config/db';

// const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

// async function processPayments() {
//     console.log("🚀 Payment Worker listening on 'jobs:payment'...");
//     while (true) {
//         try {
//             // Block until a job is available in the 'jobs:payment' list
//             const job = await redis.brpop('jobs:payment', 0);
//             if (!job) continue;

//             const { paymentId, method } = JSON.parse(job[1]);
            
//             // 1. Simulate Network Delay (0.5s for test, 5s for prod)
//             const delay = process.env.TEST_MODE === 'true' ? 500 : 5000;
//             await new Promise(r => setTimeout(r, delay));

//             // 2. Determine Outcome (90% success for UPI, 95% for cards)
//             let success = true;
//             if (process.env.TEST_PAYMENT_SUCCESS !== 'true') {
//                 const chance = Math.random() * 100;
//                 success = method === 'upi' ? chance < 90 : chance < 95;
//             }

//             const status = success ? 'success' : 'failed';

//             // 3. Update Status in Database
//             const res = await query(
//                 "UPDATE payments SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING merchant_id, amount",
//                 [status, paymentId]
//             );
//             const p = res.rows[0];

//             // 4. Create Webhook Log for Phase 3
//             const event = `payment.${status}`;
//             const payload = { event, timestamp: Math.floor(Date.now()/1000), data: { payment: { id: paymentId, status, amount: p.amount } } };
            
//             const logId = Math.random().toString(36).substr(2, 9);
//             await query(
//                 "INSERT INTO webhook_logs (id, merchant_id, event, payload, status) VALUES (gen_random_uuid(), $1, $2, $3, 'pending')",
//                 [p.merchant_id, event, JSON.stringify(payload)]
//             );

//             // 5. Enqueue Webhook for delivery
//             await redis.lpush('jobs:webhook', JSON.stringify({ logId, paymentId, event }));
//             console.log(`✅ Payment ${paymentId} finished as ${status}`);

//         } catch (err) { 
//             console.error("Worker Error:", err); 
//         }
//     }
// }

// processPayments();

// import Redis from 'ioredis';
// import crypto from 'crypto';
// import axios from 'axios';
// import { query } from '../config/db';

// // Use the REDIS_URL from your docker-compose environment
// const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

// /**
//  * PHASE 3: Webhook Delivery Logic
//  * Signs the payload with HMAC-SHA256 and POSTs to the merchant's URL
//  */
// async function deliverWebhook(logId: string) {
//     try {
//         const log = (await query(`
//             SELECT w.*, m.webhook_url, m.webhook_secret 
//             FROM webhook_logs w 
//             JOIN merchants m ON w.merchant_id = m.id 
//             WHERE w.id = $1`, [logId])).rows[0];

//         if (!log || !log.webhook_url) return;

//         // Create HMAC Signature for security
//         const signature = crypto
//             .createHmac('sha256', log.webhook_secret)
//             .update(JSON.stringify(log.payload))
//             .digest('hex');

//         await axios.post(log.webhook_url, log.payload, {
//             headers: { 
//                 'Content-Type': 'application/json',
//                 'X-Gateway-Signature': signature 
//             },
//             timeout: 5000
//         });

//         await query("UPDATE webhook_logs SET status='success' WHERE id=$1", [logId]);
//         console.log(`📤 Webhook ${logId} delivered successfully.`);
//     } catch (err) {
//         // Increment attempts for potential retry logic
//         await query("UPDATE webhook_logs SET attempts = attempts + 1 WHERE id=$1", [logId]);
//         console.error(`❌ Webhook ${logId} failed.`);
//     }
// }

// /**
//  * MAIN WORKER LOOP
//  * Processes both Payments and Webhooks from Redis queues
//  */
// async function startWorker() {
//     console.log("🚀 Payment & Webhook Worker is active and listening...");

//     while (true) {
//         try {
//             // 1. Check for Payment Jobs
//             // We use brpop with a 1-second timeout so the loop doesn't hang forever
//             const paymentJob = await redis.brpop('jobs:payment', 1);
//             if (paymentJob) {
//                 const { paymentId, method } = JSON.parse(paymentJob[1]);
//                 console.log(`⚙️ Processing Payment: ${paymentId}`);

//                 // Simulate Network/Bank Delay (0.5s test / 5s prod)
//                 const delay = process.env.TEST_MODE === 'true' ? 500 : 5000;
//                 await new Promise(r => setTimeout(r, delay));

//                 // Determine Outcome (90% success rate)
//                 const status = Math.random() < 0.9 ? 'success' : 'failed';

//                 // Update Database
//                 const res = await query(
//                     "UPDATE payments SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING merchant_id, amount",
//                     [status, paymentId]
//                 );
//                 const p = res.rows[0];

//                 // Create Webhook Log
//                 const event = `payment.${status}`;
//                 const payload = { event, timestamp: Math.floor(Date.now()/1000), data: { payment: { id: paymentId, status, amount: p.amount } } };
                
//                 const logId = `whl_${Math.random().toString(36).substr(2, 9)}`;
//                 await query(
//                     "INSERT INTO webhook_logs (id, merchant_id, payment_id, payload, status) VALUES ($1, $2, $3, $4, 'pending')",
//                     [logId, p.merchant_id, paymentId, JSON.stringify(payload)]
//                 );

//                 // Immediately trigger webhook delivery
//                 await deliverWebhook(logId);
//                 console.log(`✅ Payment ${paymentId} marked as ${status}`);
//             }

//             // 2. Check for Manual Webhook Retries
//             const webhookJob = await redis.brpop('jobs:webhook', 1);
//             if (webhookJob) {
//                 const { logId } = JSON.parse(webhookJob[1]);
//                 await deliverWebhook(logId);
//             }

//         } catch (err) {
//             console.error("Worker Loop Error:", err);
//             // Wait a moment before retrying to prevent rapid error looping
//             await new Promise(r => setTimeout(r, 2000));
//         }
//     }
// }

// startWorker();



import Redis from 'ioredis';
import crypto from 'crypto';
import axios from 'axios';
import { query } from '../config/db';

const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

async function deliverWebhook(logId: string) {
    try {
        const log = (await query(`
            SELECT w.*, m.webhook_url, m.webhook_secret 
            FROM webhook_logs w 
            JOIN merchants m ON w.merchant_id = m.id 
            WHERE w.id = $1`, [logId])).rows[0];

        if (!log || !log.webhook_url) return;

        const signature = crypto
            .createHmac('sha256', log.webhook_secret)
            .update(JSON.stringify(log.payload))
            .digest('hex');

        await axios.post(log.webhook_url, log.payload, {
            headers: { 'Content-Type': 'application/json', 'X-Gateway-Signature': signature },
            timeout: 5000
        });

        await query("UPDATE webhook_logs SET status='success' WHERE id=$1", [logId]);
        console.log(`📤 Webhook ${logId} delivered.`);
    } catch (err) {
        await query("UPDATE webhook_logs SET attempts = attempts + 1 WHERE id=$1", [logId]);
        console.error(`❌ Webhook ${logId} failed.`);
    }
}

async function startWorker() {
    console.log("🚀 Payment & Webhook Worker listening...");
    while (true) {
        try {
            const paymentJob = await redis.brpop('jobs:payment', 1);
            if (paymentJob) {
                const { paymentId } = JSON.parse(paymentJob[1]);
                const status = Math.random() < 0.9 ? 'success' : 'failed';

                const res = await query(
                    "UPDATE payments SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING merchant_id, amount",
                    [status, paymentId]
                );
                const p = res.rows[0];

                const payload = { event: `payment.${status}`, data: { payment: { id: paymentId, status, amount: p.amount } } };
                const logId = `whl_${Math.random().toString(36).substr(2, 9)}`;
                
                await query(
                    "INSERT INTO webhook_logs (id, merchant_id, payment_id, payload, status) VALUES ($1, $2, $3, $4, 'pending')",
                    [logId, p.merchant_id, paymentId, JSON.stringify(payload)]
                );

                await deliverWebhook(logId);
            }
        } catch (err) {
            console.error("Worker Loop Error:", err);
            await new Promise(r => setTimeout(r, 2000));
        }
    }
}
startWorker();