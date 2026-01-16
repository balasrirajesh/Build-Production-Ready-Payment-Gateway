// import { Request, Response } from 'express';
// import { query } from '../config/db';
// import { validateVPA, validateCardNumber, getCardNetwork } from '../utils/validators';
// import { paymentQueue } from '../config/queue';

// const generateId = (prefix: string) => prefix + Math.random().toString(36).substr(2, 16);

// // Shared Logic
// const processPaymentLogic = async (req: Request, res: Response, isPublic: boolean) => {
//   try {
//     const { order_id, method, vpa, card } = req.body;
//     const idempotencyKey = req.headers['idempotency-key'];
//     const merchantIdHeader = req.headers['x-merchant-id'];

//     // --- IDEMPOTENCY CHECK ---
//     if (idempotencyKey && !isPublic && merchantIdHeader) {
//         const cached = await query(
//             "SELECT response FROM idempotency_keys WHERE key=$1 AND merchant_id=$2", 
//             [idempotencyKey, merchantIdHeader]
//         );
//         if (cached.rows.length > 0) {
//             return res.status(201).json(cached.rows[0].response);
//         }
//     }
//     // -------------------------

//     const oCheck = await query("SELECT * FROM orders WHERE id=$1", [order_id]);
//     if (oCheck.rows.length === 0) return res.status(404).json({ error: { code: "NOT_FOUND_ERROR", description: "Order not found" } });
//     const realOrder = oCheck.rows[0];

//     if (!isPublic && merchantIdHeader && realOrder.merchant_id !== merchantIdHeader) {
//       return res.status(400).json({ error: { code: "BAD_REQUEST_ERROR", description: "Order does not belong to this merchant" } });
//     }

//     let cn = null, cl4 = null;
//     if (method === 'upi') {
//       if (!validateVPA(vpa)) return res.status(400).json({ error: { code: "INVALID_VPA", description: "Invalid VPA format" } });
//     } else if (method === 'card') {
//       if (!validateCardNumber(card?.number)) return res.status(400).json({ error: { code: "INVALID_CARD", description: "Invalid Card Number" } });
//       cn = getCardNetwork(card.number);
//       cl4 = card.number.slice(-4);
//     } else {
//       return res.status(400).json({ error: { code: "INVALID_METHOD", description: "Method must be upi or card" } });
//     }

//     const pid = generateId('pay_');
//     await query(
//       `INSERT INTO payments (id, order_id, merchant_id, amount, currency, method, status, vpa, card_network, card_last4)
//        VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8, $9)`,
//       [pid, order_id, realOrder.merchant_id, realOrder.amount, realOrder.currency, method, vpa || null, cn, cl4]
//     );

//     await paymentQueue.add('process-payment', { paymentId: pid, amount: realOrder.amount, method: method });

//     const final = await query("SELECT * FROM payments WHERE id=$1", [pid]);
//     const responseBody = final.rows[0];

//     // --- SAVE IDEMPOTENCY KEY ---
//     if (idempotencyKey && !isPublic && merchantIdHeader) {
//         await query(
//             "INSERT INTO idempotency_keys (key, merchant_id, response, expires_at) VALUES ($1, $2, $3, NOW() + INTERVAL '24 hours')",
//             [idempotencyKey, merchantIdHeader, responseBody]
//         );
//     }

//     res.status(201).json(responseBody);

//   } catch (error) {
//     console.error(error);
//     if (!res.headersSent) res.status(500).json({ error: "Server Error" });
//   }
// };

// export const createPayment = (req: Request, res: Response) => processPaymentLogic(req, res, false);
// export const createPaymentPublic = (req: Request, res: Response) => processPaymentLogic(req, res, true);
// export const getPayment = async (req: Request, res: Response) => {
//   const result = await query('SELECT * FROM payments WHERE id=$1', [req.params.id]);
//   if (result.rows.length === 0) return res.status(404).json({ error: "Not Found" });
//   res.json(result.rows[0]);
// };
// export const getAllPayments = async (req: Request, res: Response) => {
//     const result = await query('SELECT * FROM payments ORDER BY created_at DESC LIMIT 50');
//     res.json(result.rows);
// };
// export const capturePayment = async (req: Request, res: Response) => {
//     try {
//         await query("UPDATE payments SET captured=TRUE, updated_at=NOW() WHERE id=$1", [req.params.id]);
//         const result = await query("SELECT * FROM payments WHERE id=$1", [req.params.id]);
//         res.json(result.rows[0]);
//     } catch(e) { res.status(500).json({error: "Server Error"}); }
// }






import { Request, Response } from 'express';
import { query } from '../config/db';
import { validateVPA, validateCardNumber, getCardNetwork } from '../utils/validators';
import { paymentQueue } from '../config/queue';

const generateId = (prefix: string) => prefix + Math.random().toString(36).substr(2, 16);

// Shared Logic for Async Payment Creation
const processPaymentLogic = async (req: Request, res: Response, isPublic: boolean) => {
  try {
    const { order_id, method, vpa, card } = req.body;
    const idempotencyKey = req.headers['idempotency-key'] as string;
    const merchantIdHeader = req.headers['x-merchant-id'] as string;

    // 1. Idempotency Check (Only for authenticated private routes)
    if (idempotencyKey && !isPublic && merchantIdHeader) {
        const cached = await query(
            "SELECT response FROM idempotency_keys WHERE key=$1 AND merchant_id=$2 AND expires_at > NOW()", 
            [idempotencyKey, merchantIdHeader]
        );
        if (cached.rows.length > 0) {
            return res.status(201).json(cached.rows[0].response);
        }
    }

    // 2. Order Validation
    const oCheck = await query("SELECT * FROM orders WHERE id=$1", [order_id]);
    if (oCheck.rows.length === 0) return res.status(404).json({ error: { code: "NOT_FOUND_ERROR", description: "Order not found" } });
    const realOrder = oCheck.rows[0];

    // 3. Validation Logic
    let cn = null, cl4 = null;
    if (method === 'upi') {
      if (!validateVPA(vpa)) return res.status(400).json({ error: { code: "INVALID_VPA", description: "Invalid VPA format" } });
    } else if (method === 'card') {
      if (!validateCardNumber(card?.number)) return res.status(400).json({ error: { code: "INVALID_CARD", description: "Invalid Card Number" } });
      cn = getCardNetwork(card.number);
      cl4 = card.number.slice(-4);
    } else {
      return res.status(400).json({ error: { code: "INVALID_METHOD", description: "Method must be upi or card" } });
    }

    // 4. Create Payment record with 'pending' status
    const pid = generateId('pay_');
    await query(
      `INSERT INTO payments (id, order_id, merchant_id, amount, currency, method, status, vpa, card_network, card_last4)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8, $9)`,
      [pid, order_id, realOrder.merchant_id, realOrder.amount, realOrder.currency, method, vpa || null, cn, cl4]
    );

    // 5. Enqueue for Background Processing
    await paymentQueue.add('process-payment', { paymentId: pid, amount: realOrder.amount, method: method });

    const responseBody = { id: pid, order_id: order_id, status: 'pending', created_at: new Date() };

    // 6. Save Idempotency Key
    if (idempotencyKey && !isPublic && merchantIdHeader) {
        await query(
            "INSERT INTO idempotency_keys (key, merchant_id, response, expires_at) VALUES ($1, $2, $3, NOW() + INTERVAL '24 hours')",
            [idempotencyKey, merchantIdHeader, responseBody]
        );
    }

    res.status(201).json(responseBody);

  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: "Server Error" });
  }
};

// Exports expected by paymentRoutes.ts
export const createPayment = (req: Request, res: Response) => processPaymentLogic(req, res, false);
export const createPaymentPublic = (req: Request, res: Response) => processPaymentLogic(req, res, true);

export const getPayment = async (req: Request, res: Response) => {
  const result = await query('SELECT * FROM payments WHERE id=$1', [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: "Not Found" });
  res.json(result.rows[0]);
};

export const getAllPayments = async (req: Request, res: Response) => {
    const result = await query('SELECT * FROM payments ORDER BY created_at DESC LIMIT 50');
    res.json(result.rows);
};

export const capturePayment = async (req: Request, res: Response) => {
    try {
        await query("UPDATE payments SET captured=TRUE, updated_at=NOW() WHERE id=$1", [req.params.id]);
        const result = await query("SELECT * FROM payments WHERE id=$1", [req.params.id]);
        res.json(result.rows[0]);
    } catch(e) { 
        res.status(500).json({error: "Server Error"}); 
    }
};