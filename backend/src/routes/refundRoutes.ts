import { Router } from 'express';
import { getRefund } from '../controllers/RefundController';
import { authenticate } from '../middleware/auth';

const router = Router();

// GET /api/v1/refunds/:id
router.get('/:id', authenticate, getRefund);

export default router;