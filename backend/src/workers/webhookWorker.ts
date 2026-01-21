import Redis from 'ioredis';
import { query } from '../config/db';
import crypto from 'crypto';
import axios from 'axios';

const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

export async function startWebhookWorker() {
    console.log("🚀 Webhook Worker active...");
    while (true) {
        try {
            // Priority: Process immediate jobs or check for scheduled retries?
            // For simplicity in this architecture, we use the Redis queue for IMMEDIATE attempts
            // and maybe a poller for RETRIES, or just re-enqueue retries with a delay?
            // Requirement says: "Attempt 2: After 1 minute". Redis doesn't support delayed pop easily without ZSET.
            // Alternative: Use BullMQ (req mentions Bull/Celery). The project uses 'bullmq' in package.json but 'ioredis' manually.
            // I should switch to BullMQ or implement a manual poller for retries.
            // Given the manual `lpush` in `queue.ts`, it seems we are doing manual Redis.
            // I will stick to manual Redis for immediate jobs and added a "Retry Poller" for scheduled ones.

            // console.log("Waiting for webhook job...");
            const job = await redis.brpop('jobs:webhook', 1);
            if (job) {
                const data = JSON.parse(job[1]);
                console.log(`📥 Received Webhook Job:`, data);
                await processWebhook(data);
            }

            // Poll for retries every 5 seconds (Basic implementation)
            // Ideally this should be a separate loop/timer
            await processRetries();

        } catch (err) {
            console.error("❌ Webhook Worker Error:", err);
            await new Promise(r => setTimeout(r, 1000));
        }
    }
}

async function processWebhook(data: any) {
    // data should contain { paymentId, event, payload, logId (optional) }
    // If it's a new event, we need to INSERT INTO webhook_logs first?
    // paymentWorker already INSERTs 'pending'. So we expect an existing record or we create one?
    // Deliver 2 requirement: "Log webhook attempt in webhook_logs table"

    // Let's assume the log already exists or we find the relevant info.
    // Actually, `paymentWorker` inserted a log with `id`. pass that `logId` in the job.

    const { logId, merchantId, event, payload } = data;
    console.log(`Processing Webhook: ${logId} for Merchant: ${merchantId}`);

    // 1. Fetch Merchant Secret & Log Details
    const mRes = await query("SELECT webhook_url, webhook_secret FROM merchants WHERE id=$1", [merchantId]);
    if (mRes.rows.length === 0 || !mRes.rows[0].webhook_url) {
        // Merchant has no webhook configured. Mark as ignored/failed
        console.warn(`Internal: Merchant ${merchantId} has no webhook URL`);
        await query("UPDATE webhook_logs SET status='failed', response_body='No Webhook URL configured', processed_at=NOW() WHERE id=$1", [logId]);
        return;
    }
    const { webhook_url, webhook_secret } = mRes.rows[0];

    // 2. Generate Signature
    const signature = crypto
        .createHmac('sha256', webhook_secret || '')
        .update(JSON.stringify(payload))
        .digest('hex');

    // 3. Send Request
    console.log(`Sending Webhook to ${webhook_url}`);
    const startTime = Date.now();
    let status = 'success';
    let responseCode = 200;
    let responseBody = '';

    try {
        const res = await axios.post(webhook_url, payload, {
            headers: {
                'Content-Type': 'application/json',
                'X-Webhook-Signature': signature
            },
            timeout: 5000
        });
        responseCode = res.status;
        responseBody = JSON.stringify(res.data).substring(0, 1000); // Truncate
        console.log(`Webhook Success: ${res.status}`);
    } catch (e: any) {
        status = 'failed';
        responseCode = e.response ? e.response.status : 500;
        responseBody = e.message;
        console.error(`Webhook Failed: ${e.message}`);
    }

    // 4. Update Log
    // If failed, check attempts.
    // Logic: fetch current attempts first
    const logRes = await query("SELECT attempts FROM webhook_logs WHERE id=$1", [logId]);
    const currentAttempts = logRes.rows[0]?.attempts || 0;
    const newAttempts = currentAttempts + 1;

    let nextRetry = null;
    let finalStatus = status;

    if (status === 'failed') {
        if (newAttempts < 5) {
            finalStatus = 'pending';
            // Calculate delay
            const intervals = process.env.WEBHOOK_RETRY_INTERVALS_TEST === 'true'
                ? [0, 5, 10, 15, 20]
                : [0, 60, 300, 1800, 7200];

            const delaySeconds = intervals[newAttempts] || 60;
            nextRetry = new Date(Date.now() + delaySeconds * 1000);
            console.log(`Scheduled Retry #${newAttempts} in ${delaySeconds}s`);
        } else {
            finalStatus = 'failed';
            console.log(`Max retries reached.`);
        }
    }

    await query(
        `UPDATE webhook_logs 
         SET status=$1, attempts=$2, last_attempt_at=NOW(), next_retry_at=$3, response_code=$4
         WHERE id=$5`,
        [finalStatus, newAttempts, nextRetry, responseCode, logId]
    );
}

async function processRetries() {
    // Check DB for pending retries whose next_retry_at < NOW()
    const res = await query(
        "SELECT * FROM webhook_logs WHERE status='pending' AND next_retry_at <= NOW() LIMIT 10"
    );

    if (res.rows.length > 0) {
        console.log(`Found ${res.rows.length} pending retries`);
    }

    for (const row of res.rows) {
        // Re-process
        // We can re-enqueue to Redis or just process directly.
        // Let's process directly to reuse logic, but we need to reconstruct the data.
        await processWebhook({
            logId: row.id,
            merchantId: row.merchant_id,
            event: row.event,
            payload: row.payload
        });
    }
}
