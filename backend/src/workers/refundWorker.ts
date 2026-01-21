import Redis from 'ioredis';
import { query } from '../config/db';

const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

export async function startRefundWorker() {
    console.log("🚀 Refund Worker active...");
    while (true) {
        try {
            // console.log("Waiting for refund job...");
            const job = await redis.brpop('jobs:refund', 0);
            if (!job) continue;

            const jobData = JSON.parse(job[1]);
            console.log(`📥 Received Refund Job:`, jobData);
            const { refundId, paymentId, amount } = jobData;

            // 1. Simulate Delay (Start small for better UX)
            const delay = 1000;
            await new Promise(r => setTimeout(r, delay));

            // 2. Update Refund Status
            const res = await query(
                "UPDATE refunds SET status='processed', processed_at=NOW() WHERE id=$1 RETURNING merchant_id, amount, reason",
                [refundId]
            );

            // Update Payment Status to 'refunded'
            await query("UPDATE payments SET status='refunded' WHERE id=$1", [paymentId]);

            console.log(`Run Update. Rows affected: ${res.rowCount}`);

            if (res.rows.length > 0) {
                const r = res.rows[0];
                const event = 'refund.processed';
                const payload = {
                    event,
                    timestamp: Math.floor(Date.now() / 1000),
                    data: {
                        refund: { id: refundId, payment_id: paymentId, amount: r.amount, status: 'processed' }
                    }
                };

                // 3. Create Webhook Log
                const logId = `whl_${Math.random().toString(36).substr(2, 9)}`;
                await query(
                    "INSERT INTO webhook_logs (id, merchant_id, payment_id, event, payload, status) VALUES ($1, $2, $3, $4, $5, 'pending')",
                    [logId, r.merchant_id, paymentId, event, JSON.stringify(payload)]
                );

                // 4. Enqueue Webhook Job
                await redis.lpush('jobs:webhook', JSON.stringify({
                    logId,
                    merchantId: r.merchant_id,
                    event,
                    payload
                }));

                console.log(`✅ Refund Processed & Webhook Enqueued: ${refundId}`);
            } else {
                console.warn(`⚠️ Refund ID not found or already processed: ${refundId}`);
            }

        } catch (err) {
            console.error("❌ Refund Worker Error:", err);
        }
    }
}
