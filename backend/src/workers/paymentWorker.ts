import Redis from 'ioredis';
import { query } from '../config/db';

const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

async function processPayments() {
    console.log("🚀 Payment Worker listening on 'jobs:payment'...");
    while (true) {
        try {
            // Block until a job is available in the 'jobs:payment' list
            const job = await redis.brpop('jobs:payment', 0);
            if (!job) continue;

            const { paymentId, method } = JSON.parse(job[1]);
            
            // 1. Simulate Network Delay (0.5s for test, 5s for prod)
            const delay = process.env.TEST_MODE === 'true' ? 500 : 5000;
            await new Promise(r => setTimeout(r, delay));

            // 2. Determine Outcome (90% success for UPI, 95% for cards)
            let success = true;
            if (process.env.TEST_PAYMENT_SUCCESS !== 'true') {
                const chance = Math.random() * 100;
                success = method === 'upi' ? chance < 90 : chance < 95;
            }

            const status = success ? 'success' : 'failed';

            // 3. Update Status in Database
            const res = await query(
                "UPDATE payments SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING merchant_id, amount",
                [status, paymentId]
            );
            const p = res.rows[0];

            // 4. Create Webhook Log for Phase 3
            const event = `payment.${status}`;
            const payload = { event, timestamp: Math.floor(Date.now()/1000), data: { payment: { id: paymentId, status, amount: p.amount } } };
            
            const logId = Math.random().toString(36).substr(2, 9);
            await query(
                "INSERT INTO webhook_logs (id, merchant_id, event, payload, status) VALUES (gen_random_uuid(), $1, $2, $3, 'pending')",
                [p.merchant_id, event, JSON.stringify(payload)]
            );

            // 5. Enqueue Webhook for delivery
            await redis.lpush('jobs:webhook', JSON.stringify({ logId, paymentId, event }));
            console.log(`✅ Payment ${paymentId} finished as ${status}`);

        } catch (err) { 
            console.error("Worker Error:", err); 
        }
    }
}

processPayments();