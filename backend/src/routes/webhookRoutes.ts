import { Router } from 'express';
import { query } from '../config/db';
import { authenticate } from '../middleware/auth';

const router = Router();

// Fetch webhook logs for the dashboard
router.get('/', authenticate, async (req, res) => {
    const merchantId = (req as any).merchantId;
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
        "UPDATE webhook_logs SET status = 'pending', attempts = 0 WHERE id = $1", 
        [logId]
    );
    res.json({ message: "Retry scheduled" });
});

export default router;