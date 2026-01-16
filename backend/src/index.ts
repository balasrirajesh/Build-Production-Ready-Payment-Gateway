
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { query } from './config/db';
import Redis from 'ioredis';

// Import Routes
import orderRoutes from './routes/orderRoutes';
import paymentRoutes from './routes/paymentRoutes';
import refundRoutes from './routes/refundRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

app.use(express.json());
app.use(cors());

// --- Database Init (Standardized Types) ---
const initDB = async () => {
  try {
    await query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

    // 1. Merchants
    await query(`CREATE TABLE IF NOT EXISTS merchants (
      id TEXT PRIMARY KEY, 
      name VARCHAR(255) NOT NULL, 
      email VARCHAR(255) NOT NULL UNIQUE, 
      api_key VARCHAR(64) NOT NULL UNIQUE, 
      api_secret VARCHAR(64) NOT NULL, 
      webhook_url TEXT, 
      webhook_secret VARCHAR(64), 
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // 2. Orders
    await query(`CREATE TABLE IF NOT EXISTS orders (
      id VARCHAR(64) PRIMARY KEY, 
      merchant_id TEXT NOT NULL REFERENCES merchants(id), 
      amount INTEGER NOT NULL CHECK (amount >= 100), 
      currency VARCHAR(3) DEFAULT 'INR', 
      receipt VARCHAR(255), 
      notes JSONB, 
      status VARCHAR(20) DEFAULT 'created', 
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // 3. Payments
    await query(`CREATE TABLE IF NOT EXISTS payments (
      id VARCHAR(64) PRIMARY KEY, 
      order_id VARCHAR(64) NOT NULL REFERENCES orders(id), 
      merchant_id TEXT NOT NULL REFERENCES merchants(id), 
      amount INTEGER NOT NULL, 
      currency VARCHAR(3) DEFAULT 'INR', 
      method VARCHAR(20) NOT NULL, 
      status VARCHAR(20) DEFAULT 'pending', 
      vpa VARCHAR(255),
      card_network VARCHAR(20),
      card_last4 VARCHAR(4),
      captured BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, 
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // 4. Webhook Logs (FIX: Added this missing table)
    await query(`CREATE TABLE IF NOT EXISTS webhook_logs (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL REFERENCES merchants(id),
      payment_id VARCHAR(64) REFERENCES payments(id),
      payload JSONB NOT NULL,
      status VARCHAR(20) DEFAULT 'pending',
      attempts INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // 5. Seed Merchant
    await query(`INSERT INTO merchants (id, name, email, api_key, api_secret, webhook_secret) 
      VALUES ('m_123', 'Test Merchant', 'test@example.com', 'key_test_abc123', 'secret_test_xyz789', 'whsec_test_abc123') 
      ON CONFLICT (email) DO UPDATE SET id = 'm_123'`);
      
    console.log("✅ All Tables (including Webhooks) are Ready!");
  } catch (e) {
    console.error("❌ DB Init Failed:", e);
  }
};

// --- ROUTES MOUNTING (Order is Critical) ---

// 1. Health Endpoint (Restored)
app.get('/health', async (req, res) => {
  try {
    await query('SELECT 1');
    res.status(200).json({ status: "healthy", database: "connected" });
  } catch (e) {
    res.status(503).json({ status: "unhealthy", database: "disconnected" });
  }
});

// 2. Test Merchant Route
app.get('/api/v1/test/merchant', (req, res) => {
  res.json({ id: "m_123", email: "test@example.com", api_key: "key_test_abc123", seeded: true });
});

// 3. Job Queue Status Endpoint (Restored)
app.get('/api/v1/test/jobs/status', async (req, res) => {
  try {
    const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');
    const queueName = 'payment_queue';
    
    const [waiting, active] = await Promise.all([
      redis.llen(`bull:${queueName}:wait`),
      redis.llen(`bull:${queueName}:active`)
    ]);
    
    res.json({ pending: waiting, processing: active, worker_status: "running" });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch job stats" });
  }
});

// 4. Main API Routers
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/refunds', refundRoutes);

// Start Server
initDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});

