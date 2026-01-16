// import { Router } from 'express';
// import { createPayment, getPayment, getAllPayments, capturePayment } from '../controllers/PaymentController';
// import { createRefund } from '../controllers/RefundController';
// import { authenticate } from '../middleware/auth';

// const router = Router();

// // Create payment and initiate async processing
// router.post('/', authenticate, createPayment);

// // Get specific payment status
// router.get('/:id', authenticate, getPayment);

// // List all payments for a merchant
// router.get('/', authenticate, getAllPayments);

// // Capture a payment (Update captured status to true)
// router.post('/:id/capture', authenticate, capturePayment);

// // Initiate a refund for a payment
// router.post('/:payment_id/refunds', authenticate, createRefund);

// export default router;

// import { Router } from 'express';
// import { createPayment } from '../controllers/PaymentController';

// const router = Router();

// router.post('/', createPayment);

// export default router;






import { Router } from 'express';
import { createPayment, createPaymentPublic, getPayment, getAllPayments, capturePayment } from '../controllers/PaymentController';
import { createRefund } from '../controllers/RefundController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/public', createPaymentPublic);
router.post('/', authenticate, createPayment);
router.get('/', authenticate, getAllPayments);
router.get('/:id', authenticate, getPayment);
router.post('/:id/capture', authenticate, capturePayment);
router.post('/:payment_id/refunds', authenticate, createRefund);

export default router;