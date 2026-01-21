import { startPaymentWorker } from './paymentWorker';
import { startRefundWorker } from './refundWorker';
import { startWebhookWorker } from './webhookWorker';

console.log("Starting All Workers...");

// Run them in parallel (Promise.all) or just call them (since they are async with while(true))
// We don't await because they are infinite loops.
startPaymentWorker();
startRefundWorker();
startWebhookWorker();

// Keep process alive if loops somehow exit (they shouldn't)
process.on('SIGTERM', () => process.exit(0));
