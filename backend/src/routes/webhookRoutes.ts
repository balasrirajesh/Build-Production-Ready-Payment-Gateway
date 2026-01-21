import { Router } from 'express';
import { query } from '../config/db';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, async (req, res) => {
    // Check the header your auth middleware sets
    const merchantId = (req as any).merchantId || req.headers['x-merchant-id'];

    const result = await query(
        "SELECT * FROM webhook_logs WHERE merchant_id = $1 ORDER BY created_at DESC",
        [merchantId]
    );
    res.json({ data: result.rows });
});

// Manual retry of a specific webhook
router.post('/:id/retry', authenticate, async (req, res) => {
    const logId = req.params.id;
    // Reset attempts and set to pending to trigger the Java Scheduler
    await query(
        "UPDATE webhook_logs SET status = 'pending', attempts = 0, next_retry_at = NOW() WHERE id = $1",
        [logId]
    );
    res.json({ message: "Retry scheduled" });
});

export default router;