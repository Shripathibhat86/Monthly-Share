import { Router } from 'express';
import crypto from 'crypto';
import { query, isPg } from '../db.js';
import { requireAdmin } from '../auth.js';
import { PLANS, getPublicPlansList, getUserPlanAndUsage } from '../plans.js';

const router = Router();

async function upsertSetting(key, value) {
  if (isPg) {
    await query(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [key, value]
    );
  } else {
    await query('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)', [key, value]);
  }
}

export async function getRazorpayCredentials() {
  const settingsRes = await query(
    "SELECT key, value FROM app_settings WHERE key IN ('razorpay_key_id', 'razorpay_key_secret', 'razorpay_mode')"
  );
  const map = {};
  for (const row of settingsRes.rows) {
    map[row.key] = row.value;
  }

  const dbKeyId = map.razorpay_key_id?.trim() || '';
  const dbKeySecret = map.razorpay_key_secret?.trim() || '';
  const envKeyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const envKeySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';

  const keyId = dbKeyId || envKeyId;
  const keySecret = dbKeySecret || envKeySecret;
  const mode = map.razorpay_mode || (keyId.startsWith('rzp_live_') ? 'live' : 'test');

  return {
    keyId,
    keySecret,
    mode,
    source: dbKeyId && dbKeySecret ? 'database' : envKeyId && envKeySecret ? 'env' : 'none',
    configured: Boolean(keyId && keySecret)
  };
}

function maskSecret(secret) {
  if (!secret) return '';
  if (secret.length <= 6) return '••••••';
  return `${secret.slice(0, 3)}${'•'.repeat(Math.max(6, secret.length - 6))}${secret.slice(-3)}`;
}

// GET current user's subscription plan, usage, available plans, and payment history
router.get('/status', async (req, res) => {
  try {
    const [planStatus, creds, ordersRes] = await Promise.all([
      getUserPlanAndUsage(req.user.id, req.user.role),
      getRazorpayCredentials(),
      query(
        `SELECT id, plan_id, amount_inr, currency, razorpay_order_id, razorpay_payment_id, status, created_at, paid_at
         FROM payment_orders
         WHERE user_id = ?
         ORDER BY id DESC
         LIMIT 20`,
        [req.user.id]
      )
    ]);

    res.json({
      ...planStatus,
      plans: getPublicPlansList(),
      razorpayConfigured: creds.configured,
      razorpayKeyId: creds.configured ? creds.keyId : null,
      razorpayMode: creds.mode,
      orders: ordersRes.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Razorpay configuration (Admin only — secret is always masked)
router.get('/config', requireAdmin, async (req, res) => {
  try {
    const creds = await getRazorpayCredentials();
    res.json({
      configured: creds.configured,
      keyId: creds.keyId,
      hasSecret: Boolean(creds.keySecret),
      secretMasked: maskSecret(creds.keySecret),
      mode: creds.mode,
      source: creds.source
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT save Razorpay configuration (Admin only)
router.put('/config', requireAdmin, async (req, res) => {
  try {
    const { keyId, keySecret, mode } = req.body;
    const cleanKeyId = keyId !== undefined ? keyId.toString().trim() : '';
    const cleanSecret = keySecret !== undefined ? keySecret.toString().trim() : '';

    if (!cleanKeyId) {
      return res.status(400).json({ error: 'Razorpay Key ID is required (e.g. rzp_test_... or rzp_live_...)' });
    }
    if (!cleanKeyId.startsWith('rzp_test_') && !cleanKeyId.startsWith('rzp_live_')) {
      return res.status(400).json({ error: 'Invalid Razorpay Key ID format. It must start with rzp_test_ or rzp_live_' });
    }

    const existingCreds = await getRazorpayCredentials();
    const secretToSave = cleanSecret || existingCreds.keySecret;
    if (!secretToSave) {
      return res.status(400).json({ error: 'Razorpay Key Secret is required' });
    }

    const cleanMode = mode === 'live' || cleanKeyId.startsWith('rzp_live_') ? 'live' : 'test';

    await upsertSetting('razorpay_key_id', cleanKeyId);
    if (cleanSecret) {
      await upsertSetting('razorpay_key_secret', cleanSecret);
    }
    await upsertSetting('razorpay_mode', cleanMode);

    res.json({
      success: true,
      message: `Razorpay ${cleanMode.toUpperCase()} settings saved successfully!`,
      config: {
        configured: true,
        keyId: cleanKeyId,
        hasSecret: true,
        secretMasked: maskSecret(secretToSave),
        mode: cleanMode,
        source: 'database'
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create a Razorpay order for yearly_199 or yearly_299
router.post('/create-order', async (req, res) => {
  try {
    const { planId } = req.body;
    if (planId !== 'yearly_199' && planId !== 'yearly_299') {
      return res.status(400).json({ error: 'Invalid subscription plan selected' });
    }

    const plan = PLANS[planId];
    const creds = await getRazorpayCredentials();
    if (!creds.configured) {
      return res.status(503).json({
        error: 'Razorpay payments are not configured yet. Please contact the Admin to add Razorpay keys in Payment Settings.'
      });
    }

    const authHeader = Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64');
    const amountPaise = plan.priceInr * 100;
    const receiptRef = `ms_u${req.user.id}_${Date.now()}`.slice(0, 40);

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: receiptRef,
        notes: {
          userId: String(req.user.id),
          userEmail: req.user.email,
          planId: plan.id
        }
      })
    });

    const rzpData = await rzpRes.json().catch(() => ({}));
    if (!rzpRes.ok || !rzpData.id) {
      const msg = rzpData?.error?.description || rzpData?.error?.reason || 'Failed to create Razorpay order';
      return res.status(502).json({ error: `Razorpay error: ${msg}` });
    }

    await query(
      `INSERT INTO payment_orders (user_id, plan_id, amount_inr, currency, razorpay_order_id, status)
       VALUES (?, ?, ?, 'INR', ?, 'created')`,
      [req.user.id, plan.id, plan.priceInr, rzpData.id]
    );

    res.json({
      orderId: rzpData.id,
      amount: rzpData.amount,
      currency: rzpData.currency,
      keyId: creds.keyId,
      plan,
      user: {
        name: req.user.name,
        email: req.user.email
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST verify Razorpay payment signature and activate yearly plan
router.post('/verify', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay payment verification fields' });
    }

    const orderRes = await query(
      'SELECT * FROM payment_orders WHERE razorpay_order_id = ? AND user_id = ?',
      [razorpay_order_id, req.user.id]
    );
    if (orderRes.rows.length === 0) {
      return res.status(404).json({ error: 'Payment order not found for your account' });
    }
    const order = orderRes.rows[0];
    if (order.status === 'paid') {
      const status = await getUserPlanAndUsage(req.user.id, req.user.role);
      return res.json({ success: true, message: 'Plan already activated', planStatus: status });
    }

    const creds = await getRazorpayCredentials();
    if (!creds.configured) {
      return res.status(503).json({ error: 'Razorpay credentials not configured' });
    }

    const expectedSig = crypto
      .createHmac('sha256', creds.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuf = Buffer.from(String(razorpay_signature));
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      await query(
        "UPDATE payment_orders SET status = 'failed' WHERE id = ?",
        [order.id]
      );
      return res.status(400).json({ error: 'Invalid payment signature verification' });
    }

    await query(
      `UPDATE payment_orders
       SET status = 'paid', razorpay_payment_id = ?, razorpay_signature = ?, paid_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [razorpay_payment_id, razorpay_signature, order.id]
    );

    const plan = PLANS[order.plan_id] || PLANS.yearly_199;
    const now = new Date();
    const expires = new Date(now.getTime() + (plan.durationDays || 365) * 24 * 60 * 60 * 1000);

    await query(
      'UPDATE users SET plan_id = ?, plan_started_at = ?, plan_expires_at = ? WHERE id = ?',
      [plan.id, now.toISOString(), expires.toISOString(), req.user.id]
    );

    const updatedStatus = await getUserPlanAndUsage(req.user.id, req.user.role);
    res.json({
      success: true,
      message: `${plan.name} (₹${plan.priceInr}/year) activated successfully!`,
      planStatus: updatedStatus
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
