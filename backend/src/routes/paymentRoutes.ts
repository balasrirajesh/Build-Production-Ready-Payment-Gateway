import { Router } from 'express';
import { createPayment, createPaymentPublic, getPayment, getAllPayments, capturePayment } from '../controllers/PaymentController';
import { createRefund } from '../controllers/RefundController'; // Import createRefund
import { authenticate } from '../middleware/auth';

const router = Router();

// Public
router.post('/public', createPaymentPublic);

// Private
router.post('/', authenticate, createPayment);
router.get('/', getAllPayments);
router.get('/:id', authenticate, getPayment);

// New: Capture
router.post('/:id/capture', authenticate, capturePayment);

// New: Refund Creation (POST /payments/:id/refunds)
router.post('/:payment_id/refunds', authenticate, createRefund);

export default router;