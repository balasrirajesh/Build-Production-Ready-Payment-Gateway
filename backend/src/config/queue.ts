// import { Queue } from 'bullmq';
// import dotenv from 'dotenv';

// dotenv.config();

// const connection = {
//   host: process.env.REDIS_HOST || 'redis', // 'redis' is the docker service name
//   port: parseInt(process.env.REDIS_PORT || '6379'),
// };

// // Define Queues
// export const paymentQueue = new Queue('payment_queue', { connection });
// export const refundQueue = new Queue('refund_queue', { connection });
// export const webhookQueue = new Queue('webhook_queue', { connection });

// console.log("🚀 Queues Initialized");


// backend/src/config/queue.ts
import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

export const paymentQueue = {
  add: async (jobName: string, data: any) => {
    // Push to a simple Redis List named 'jobs:payment'
    await redis.lpush('jobs:payment', JSON.stringify(data));
    console.log(`[Node] Enqueued Payment Job: ${data.paymentId}`);
  }
};

export const refundQueue = {
  add: async (jobName: string, data: any) => {
    await redis.lpush('jobs:refund', JSON.stringify(data));
  }
};

export const webhookQueue = {
  add: async (jobName: string, data: any) => {
    await redis.lpush('jobs:webhook', JSON.stringify(data));
  }
};