// import Redis from 'ioredis';
// import { query } from './config/db';

// const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

// async function processPayments() {
//     console.log("🚀 Payment Worker listening on 'jobs:payment'...");
//     while (true) {
//         try {
//             const job = await redis.brpop('jobs:payment', 0);
//             if (!job) continue;

//             const { paymentId, method } = JSON.parse(job[1]);
            
//             // 1. Simulate Delay
//             const delay = process.env.TEST_MODE === 'true' ? 500 : 5000;
//             await new Promise(r => setTimeout(r, delay));

//             // 2. Outcome Logic
//             let success = true;
//             if (process.env.TEST_PAYMENT_SUCCESS !== 'true') {
//                 const chance = Math.random() * 100;
//                 success = method === 'upi' ? chance < 90 : chance < 95;
//             }

//             const status = success ? 'success' : 'failed';

//             // 3. Update Payment and Create Webhook Log
//             const res = await query(
//                 "UPDATE payments SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING merchant_id, amount",
//                 [status, paymentId]
//             );
//             const p = res.rows[0];

//             const event = `payment.${status}`;
//             const payload = { event, timestamp: Math.floor(Date.now()/1000), data: { payment: { id: paymentId, status, amount: p.amount } } };
            
//             const logId = Math.random().toString(36).substr(2, 9);
//             await query(
//                 "INSERT INTO webhook_logs (id, merchant_id, event, payload, status) VALUES (gen_random_uuid(), $1, $2, $3, 'pending')",
//                 [p.merchant_id, event, JSON.stringify(payload)]
//             );

//             // 4. Enqueue Webhook for delivery
//             await redis.lpush('jobs:webhook', JSON.stringify({ paymentId, event, payload }));
//             console.log(`✅ Payment ${paymentId} finished as ${status}`);

//         } catch (err) { console.error("Worker Error:", err); }
//     }
// }
// processPayments();

// backend/src/worker.ts



import Redis from 'ioredis';
import { query } from './config/db';

const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

async function startNodeWorker() {
    console.log("🚀 Node Worker listening for Payments and Refunds...");
    while (true) {
        try {
            // Listen to multiple queues: payments and refunds
            const job = await redis.brpop('jobs:payment', 'jobs:refund', 0);
            if (!job) continue;

            const queueName = job[0];
            const data = JSON.parse(job[1]);

            if (queueName === 'jobs:payment') {
                await handlePayment(data);
            } else if (queueName === 'jobs:refund') {
                await handleRefund(data);
            }
        } catch (err) { console.error("Worker Error:", err); }
    }
}

async function handlePayment(data: any) {
    const { paymentId, method } = data;
    const status = (Math.random() > 0.1) ? 'success' : 'failed'; // 90% success
    
    const res = await query(
        "UPDATE payments SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING merchant_id, amount",
        [status, paymentId]
    );
    
    // Create the record in webhook_logs (Fixes "Zero Rows")
    const payload = { event: `payment.${status}`, data: { id: paymentId, status } };
    await query(
        "INSERT INTO webhook_logs (merchant_id, event, payload, status) VALUES ($1, $2, $3, 'pending')",
        [res.rows[0].merchant_id, `payment.${status}`, JSON.stringify(payload)]
    );
}

async function handleRefund(data: any) {
    const { refundId, amount } = data;
    const res = await query(
        "UPDATE refunds SET status='processed', processed_at=NOW() WHERE id=$1 RETURNING merchant_id",
        [refundId]
    );
    
    // Log refund webhook
    const payload = { event: 'refund.processed', data: { id: refundId, amount } };
    await query(
        "INSERT INTO webhook_logs (merchant_id, event, payload, status) VALUES ($1, $2, $3, 'pending')",
        [res.rows[0].merchant_id, 'refund.processed', JSON.stringify(payload)]
    );
}

startNodeWorker();