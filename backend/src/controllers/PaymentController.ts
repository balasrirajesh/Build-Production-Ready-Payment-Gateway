import { Request, Response } from 'express';
import { query } from '../config/db';
import { validateVPA, validateCardNumber, validateExpiry, getCardNetwork } from '../utils/validators';
import { paymentQueue } from '../config/queue'; // Import Queue

const generateId = (prefix: string) => prefix + Math.random().toString(36).substr(2, 16);

// Shared Logic for both Public and Private Payments
const processPaymentLogic = async (req: Request, res: Response, isPublic: boolean) => {
  try {
    const { order_id, method, vpa, card } = req.body;
    
    // 1. Validate Order
    const oCheck = await query("SELECT * FROM orders WHERE id=$1", [order_id]);
    if (oCheck.rows.length === 0) {
      return res.status(404).json({ error: { code: "NOT_FOUND_ERROR", description: "Order not found" } });
    }
    const realOrder = oCheck.rows[0];

    // 2. Auth Check (If Private)
    if (!isPublic && req.headers['x-merchant-id'] && realOrder.merchant_id !== req.headers['x-merchant-id']) {
      return res.status(400).json({ error: { code: "BAD_REQUEST_ERROR", description: "Order does not belong to this merchant" } });
    }

    // 3. Method Validation
    let cn = null;
    let cl4 = null;
    
    if (method === 'upi') {
      if (!vpa || !validateVPA(vpa)) return res.status(400).json({ error: { code: "INVALID_VPA", description: "Invalid VPA format" } });
    } else if (method === 'card') {
      if (!card || !card.number || !validateCardNumber(card.number)) return res.status(400).json({ error: { code: "INVALID_CARD", description: "Invalid Card Number" } });
      cn = getCardNetwork(card.number);
      cl4 = card.number.slice(-4);
    } else {
      return res.status(400).json({ error: { code: "INVALID_METHOD", description: "Method must be upi or card" } });
    }

    // 4. Create Payment Record (Status: PENDING)
    const pid = generateId('pay_');
    await query(
      `INSERT INTO payments (id, order_id, merchant_id, amount, currency, method, status, vpa, card_network, card_last4)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8, $9)`,
      [pid, order_id, realOrder.merchant_id, realOrder.amount, realOrder.currency, method, vpa || null, cn, cl4]
    );

    // 5. ASYNC: Add to Job Queue
    await paymentQueue.add('process-payment', {
      paymentId: pid,
      amount: realOrder.amount,
      method: method
    });

    // 6. Return Result Immediately (Pending)
    const final = await query("SELECT * FROM payments WHERE id=$1", [pid]);
    res.status(201).json(final.rows[0]);

  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: "Server Error" });
  }
};

export const createPayment = (req: Request, res: Response) => processPaymentLogic(req, res, false);
export const createPaymentPublic = (req: Request, res: Response) => processPaymentLogic(req, res, true);

export const getPayment = async (req: Request, res: Response) => {
  try {
    const result = await query('SELECT * FROM payments WHERE id=$1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: { code: "NOT_FOUND_ERROR", description: "Payment not found" } });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
};

export const getAllPayments = async (req: Request, res: Response) => {
    try {
        // Just return the last 50
        const result = await query('SELECT * FROM payments ORDER BY created_at DESC LIMIT 50');
        res.json(result.rows);
    } catch(err) {
        res.status(500).json({error: "Server Error"});
    }
}