// import express from 'express';
// import cors from 'cors';
// import dotenv from 'dotenv';
// import Redis from 'ioredis'; //
// import { query } from './config/db'; //

// // Import Routes
// import orderRoutes from './routes/orderRoutes';
// import paymentRoutes from './routes/paymentRoutes';
// import refundRoutes from './routes/refundRoutes';
// import merchantRoutes from './routes/merchantRoutes';
// import webhookRoutes from './routes/webhookRoutes';

// dotenv.config();

// const app = express();
// const PORT = process.env.PORT || 8000;

// // --- 1. Initialize Central Redis Client ---
// // Using the same URL logic as your queue configuration
// export const redis = new Redis(process.env.REDIS_URL || 'redis://redis_gateway:6379');

// app.use(express.json());
// app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:3001'] }));

// // --- 2. Database Init (Standardized Schema) ---
// const initDB = async () => {
//   try {
//     await query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

//     // Ensure all required tables exist for Node Workers
//     await query(`CREATE TABLE IF NOT EXISTS merchants (
//       id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
//       name VARCHAR(255) NOT NULL, 
//       email VARCHAR(255) NOT NULL UNIQUE, 
//       api_key VARCHAR(64) NOT NULL UNIQUE, 
//       api_secret VARCHAR(64) NOT NULL, 
//       webhook_url TEXT, 
//       webhook_secret VARCHAR(64), 
//       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
//     )`);

//     // Seed Test Merchant to align with Dashboard keys
//     await query(`INSERT INTO merchants (id, name, email, api_key, api_secret, webhook_secret) 
//       VALUES ('550e8400-e29b-41d4-a716-446655440000', 'Test Merchant', 'test@example.com', 'key_test_abc123', 'secret_test_xyz789', 'whsec_test_abc123') 
//       ON CONFLICT (id) DO NOTHING`);

//     console.log("✅ Database and Tables Ready!");
//   } catch (e) {
//     console.error("❌ DB Init Failed:", e);
//   }
// };

// // --- 3. Redis-Powered Status Endpoint ---
// // Use this to check if payments or refunds are stuck in the queue
// app.get('/api/v1/test/jobs/status', async (req, res) => {
//   try {
//     const [payments, refunds, webhooks] = await Promise.all([
//       redis.llen('jobs:payment'),
//       redis.llen('jobs:refund'),
//       redis.llen('jobs:webhook')
//     ]);

//     res.json({
//       status: "active",
//       queues: {
//         payments_pending: payments,
//         refunds_pending: refunds,
//         webhooks_pending: webhooks
//       }
//     });
//   } catch (e) {
//     res.status(500).json({ error: "Failed to fetch Redis stats" });
//   }
// });

// // --- 4. Route Mounting ---
// app.use('/api/v1/merchants', merchantRoutes); 
// app.use('/api/v1/orders', orderRoutes);
// app.use('/api/v1/payments', paymentRoutes);
// app.use('/api/v1/refunds', refundRoutes);
// app.use('/api/v1/webhook-logs', webhookRoutes);

// // --- 5. Health Check ---
// app.get('/health', async (req, res) => {
//     res.json({ status: "ok", redis: redis.status });
// });

// initDB().then(() => {
//   app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
// });




import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Redis from 'ioredis'; //
import { query } from './config/db'; //

// Import Routes
import orderRoutes from './routes/orderRoutes';
import paymentRoutes from './routes/paymentRoutes';
import refundRoutes from './routes/refundRoutes';
import merchantRoutes from './routes/merchantRoutes';
import webhookRoutes from './routes/webhookRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

// --- 1. Initialize Central Redis Client ---
// Using the same URL logic as your queue configuration
export const redis = new Redis(process.env.REDIS_URL || 'redis://redis_gateway:6379');

app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:3001'] }));
app.use(express.json());

// --- 2. Database Init (Standardized Schema) ---
// backend/src/index.ts
const initDB = async () => {
  try {
    await query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    // Ensure the merchants table exists with TEXT ID to support prefixes
    await query(`CREATE TABLE IF NOT EXISTS merchants (
      id TEXT PRIMARY KEY, 
      name VARCHAR(255) NOT NULL, 
      email VARCHAR(255) NOT NULL UNIQUE, 
      api_key VARCHAR(64) NOT NULL UNIQUE, 
      api_secret VARCHAR(64) NOT NULL, 
      webhook_url TEXT, 
      webhook_secret TEXT, 
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // ADD THE MISSING REFUNDS TABLE
    await query(`CREATE TABLE IF NOT EXISTS refunds (
      id TEXT PRIMARY KEY,
      payment_id TEXT REFERENCES payments(id),
      merchant_id TEXT REFERENCES merchants(id),
      amount DECIMAL(10,2) NOT NULL,
      reason TEXT,
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      processed_at TIMESTAMP
    )`);

    // ADD THE MISSING IDEMPOTENCY KEYS TABLE
    await query(`CREATE TABLE IF NOT EXISTS idempotency_keys (
      key TEXT,
      merchant_id TEXT REFERENCES merchants(id),
      response JSONB NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expires_at TIMESTAMP NOT NULL,
      PRIMARY KEY (key, merchant_id)
    )`);

    // ADD THE MISSING WEBHOOK_LOGS TABLE HERE
    await query(`CREATE TABLE IF NOT EXISTS webhook_logs (
      id TEXT PRIMARY KEY,
      merchant_id TEXT REFERENCES merchants(id),
      payment_id TEXT,
      event TEXT NOT NULL,
      payload JSONB NOT NULL,
      status TEXT DEFAULT 'pending',
      attempts INTEGER DEFAULT 0,
      last_attempt_at TIMESTAMP,
      next_retry_at TIMESTAMP,
      response_code INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // Seed test merchant with a TEXT ID matching your dashboard
    await query(`INSERT INTO merchants (id, name, email, api_key, api_secret, webhook_secret) 
      VALUES ('550e8400-e29b-41d4-a716-446655440000', 'Test Merchant', 'test@example.com', 'key_test_abc123', 'secret_test_xyz789', 'whsec_test_abc123') 
      ON CONFLICT (id) DO NOTHING`);

    console.log("✅ Database and Webhook Tables Ready!");
  } catch (e) {
    console.error("❌ DB Init Failed:", e);
  }
};

// --- 3. Redis-Powered Status Endpoint ---
// Use this to check if payments or refunds are stuck in the queue
app.get('/api/v1/test/jobs/status', async (req, res) => {
  try {
    const [payments, refunds, webhooks] = await Promise.all([
      redis.llen('jobs:payment'),
      redis.llen('jobs:refund'),
      redis.llen('jobs:webhook')
    ]);

    res.json({
      status: "active",
      queues: {
        payments_pending: payments,
        refunds_pending: refunds,
        webhooks_pending: webhooks
      }
    });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch Redis stats" });
  }
});

app.post('/api/v1/test/webhook-receiver', (req, res) => {
  console.log("🔔 [TEST RECEIVER] Webhook Received!");
  console.log("Headers:", req.headers);
  console.log("Body:", JSON.stringify(req.body, null, 2));
  res.status(200).json({ received: true });
});

// --- 4. Route Mounting ---
console.log("Loading Routes...");
app.get('/ping', (req, res) => res.send('pong')); // Debug route

app.use('/api/v1/merchants', merchantRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/refunds', refundRoutes);
app.use('/api/v1/webhook-logs', webhookRoutes);
app.use('/api/v1/webhooks', webhookRoutes); // Match specification

console.log("Routes Mounted!");

// --- 5. Health Check ---
app.get('/health', async (req, res) => {
  res.json({ status: "ok", redis: redis.status });
});

initDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});