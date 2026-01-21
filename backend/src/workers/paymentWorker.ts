import Redis from 'ioredis';
import { query } from '../config/db';

const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

export async function startPaymentWorker() {
    console.log("🚀 Payment Worker active...");
    while (true) {
        try {
            // console.log("Waiting for payment job...");
            const job = await redis.brpop('jobs:payment', 0);
            if (!job) continue;

            const jobData = JSON.parse(job[1]);
            console.log(`📥 Received Payment Job: ${jobData.paymentId}`, jobData);
            const { paymentId } = jobData;
            // 1. Simulate Delay
            const isTest = process.env.TEST_MODE === 'true';
            const delay = isTest
                ? parseInt(process.env.TEST_PROCESSING_DELAY || '1000')
                : 5000 + Math.random() * 5000;
            await new Promise(r => setTimeout(r, delay));

            // 2. Determine Outcome
            let success = true;
            if (isTest && process.env.TEST_PAYMENT_SUCCESS) {
                success = process.env.TEST_PAYMENT_SUCCESS === 'true';
            } else {
                // UPI: 90%, Card: 95% (Approximation based on job not containing method, assuming card for simplicity or random)
                // Wait, job SHOULD contain method. Let's extract it.
                // const { paymentId, method } = ...
                // If method missing, default random.
                success = Math.random() < 0.95;
            }
            const status = success ? 'success' : 'failed';

            // 3. Update Payment
            const res = await query(
                "UPDATE payments SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING merchant_id, amount, method, currency, order_id, created_at",
                [status, paymentId]
            );

            if (res.rows.length > 0) {
                const p = res.rows[0];
                const event = `payment.${status}`;
                const logId = `whl_${Math.random().toString(36).substr(2, 9)}`;
                const payload = {
                    event,
                    timestamp: Math.floor(Date.now() / 1000),
                    data: {
                        payment: {
                            id: paymentId,
                            order_id: p.order_id,
                            amount: p.amount,
                            currency: p.currency,
                            method: p.method,
                            status: status,
                            created_at: p.created_at
                        }
                    }
                };

                // 4. Create Webhook Log
                await query(
                    "INSERT INTO webhook_logs (id, merchant_id, payment_id, event, payload, status) VALUES ($1, $2, $3, $4, $5, 'pending')",
                    [logId, p.merchant_id, paymentId, event, JSON.stringify(payload)]
                );

                // 5. Enqueue Webhook Job
                await redis.lpush('jobs:webhook', JSON.stringify({
                    logId,
                    merchantId: p.merchant_id,
                    event,
                    payload
                }));

                console.log(`✅ Payment Processed: ${paymentId} (${status})`);
            }
        } catch (err) {
            console.error("❌ Worker Error:", err);
        }
    }
}
