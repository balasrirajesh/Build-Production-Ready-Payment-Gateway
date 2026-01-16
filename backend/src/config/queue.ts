// import Redis from 'ioredis';
// import dotenv from 'dotenv';

// dotenv.config();

// const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

// export const paymentQueue = {
//   add: async (jobName: string, data: any) => {
//     // Push to a simple Redis List named 'jobs:payment'
//     await redis.lpush('jobs:payment', JSON.stringify(data));
//     console.log(`[Node] Enqueued Payment Job: ${data.paymentId}`);
//   }
// };

// export const refundQueue = {
//   add: async (jobName: string, data: any) => {
//     await redis.lpush('jobs:refund', JSON.stringify(data));
//   }
// };

// export const webhookQueue = {
//   add: async (jobName: string, data: any) => {
//     await redis.lpush('jobs:webhook', JSON.stringify(data));
//   }
// };

import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

// Connect to the Redis service defined in docker-compose.yml
const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

export const paymentQueue = {
  add: async (jobName: string, data: any) => {
    // Push the job data to a Redis List named 'jobs:payment'
    await redis.lpush('jobs:payment', JSON.stringify(data));
    console.log(`[Queue] Enqueued Payment Job: ${data.paymentId}`);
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