import { Request, Response } from 'express';
import { query } from '../config/db';
import { refundQueue } from '../config/queue';

const generateId = (prefix: string) => prefix + Math.random().toString(36).substr(2, 16);

export const createRefund = async (req: Request, res: Response) => {
  try {
    const { payment_id } = req.params;
    const { amount, reason } = req.body;
    const merchantId = req.headers['x-merchant-id'];

    // 1. Verify Payment & Merchant
    const pCheck = await query("SELECT * FROM payments WHERE id=$1 AND merchant_id=$2", [payment_id, merchantId]);
    if (pCheck.rows.length === 0) {
      return res.status(404).json({ error: { code: "NOT_FOUND_ERROR", description: "Payment not found" } });
    }
    const payment = pCheck.rows[0];

    // 2. Verify Refundable Status
    if (payment.status !== 'success') {
      return res.status(400).json({ error: { code: "BAD_REQUEST_ERROR", description: "Payment not in refundable state" } });
    }

    // 3. Verify Amount Limit
    const rCheck = await query("SELECT SUM(amount) as total FROM refunds WHERE payment_id=$1", [payment_id]);
    const currentRefunded = parseInt(rCheck.rows[0].total || '0');
    
    if (amount + currentRefunded > payment.amount) {
      return res.status(400).json({ error: { code: "BAD_REQUEST_ERROR", description: "Refund amount exceeds available amount" } });
    }

    // 4. Create Refund Record (Pending)
    const refundId = generateId('rfnd_');
    await query(
      "INSERT INTO refunds (id, payment_id, merchant_id, amount, reason, status) VALUES ($1, $2, $3, $4, $5, 'pending')",
      [refundId, payment_id, merchantId, amount, reason]
    );

    // 5. Enqueue Job
    await refundQueue.add('process-refund', {
      refundId,
      paymentId: payment_id,
      amount
    });

    // 6. Return Response
    res.status(201).json({
      id: refundId,
      payment_id,
      amount,
      reason,
      status: 'pending',
      created_at: new Date()
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server Error" });
  }
};

export const getRefund = async (req: Request, res: Response) => {
  try {
    // Note: We use req.params.id (the refund_id) as per the requirement
    const result = await query("SELECT * FROM refunds WHERE id=$1", [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Refund not found" });
    
    // Security check: ensure merchant owns the refund
    if (req.headers['x-merchant-id'] && result.rows[0].merchant_id !== req.headers['x-merchant-id']) {
        return res.status(404).json({ error: "Refund not found" });
    }
    
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: "Server Error" });
  }
};