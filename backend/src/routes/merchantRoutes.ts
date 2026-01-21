
// import { Router } from 'express';
// import { query } from '../config/db';
// import { authenticate } from '../middleware/auth';

// const router = Router();

// // GET /api/v1/merchants/me (Used to load the Webhook page)
// router.get('/me', authenticate, async (req, res) => {
//     const merchantId = req.headers['x-merchant-id']; // Attached by auth.ts
//     const result = await query(
//         "SELECT id, name, email, webhook_url, webhook_secret FROM merchants WHERE id = $1", 
//         [merchantId]
//     );
//     res.json(result.rows[0]);
// });

// // PATCH /api/v1/merchants/webhook (Used by the "Save Endpoint" button)
// router.patch('/webhook', authenticate, async (req, res) => {
//     const { webhook_url } = req.body;
//     const merchantId = req.headers['x-merchant-id'];
//     await query(
//         "UPDATE merchants SET webhook_url = $1 WHERE id = $2", 
//         [webhook_url, merchantId]
//     );
//     res.json({ success: true, message: "Webhook URL saved" });
// });

// export default router;


import { Router } from 'express';
import { query } from '../config/db';
import { authenticate } from '../middleware/auth';

const router = Router();

// GET /api/v1/merchants/me (Fetch profile for the Webhook page)
router.get('/', authenticate, async (req, res) => {
    // Check both req object (from types.d.ts) and the header
    const merchantId = (req as any).merchantId || req.headers['x-merchant-id']; 
    
    const result = await query(
        "SELECT * FROM webhook_logs WHERE merchant_id = $1 ORDER BY created_at DESC", 
        [merchantId]
    );
    res.json({ data: result.rows });
});

// PATCH /api/v1/merchants/webhook (Save the Endpoint URL)
router.patch('/webhook', authenticate, async (req, res) => {
    const { webhook_url } = req.body;
    const merchantId = req.headers['x-merchant-id'];
    await query("UPDATE merchants SET webhook_url = $1 WHERE id = $2", [webhook_url, merchantId]);
    res.json({ success: true, message: "Webhook endpoint saved" });
});

export default router;