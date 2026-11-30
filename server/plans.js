import { query } from './db.js';

export const PLANS = {
  free: {
    id: 'free',
    name: 'Free Starter',
    priceInr: 0,
    transactionLimit: 10,
    receiptLimit: 10,
    durationDays: null,
    description: 'Includes up to 10 free transactions'
  },
  yearly_199: {
    id: 'yearly_199',
    name: 'Standard Yearly',
    priceInr: 199,
    transactionLimit: 200,
    receiptLimit: 50,
    durationDays: 365,
    description: '200 transactions & 50 receipt uploads for 1 year'
  },
  yearly_299: {
    id: 'yearly_299',
    name: 'Pro Yearly',
    priceInr: 299,
    transactionLimit: 400,
    receiptLimit: 100,
    durationDays: 365,
    description: '400 transactions & 100 receipt photos for 1 year'
  },
  unlimited: {
    id: 'unlimited',
    name: 'Admin Unlimited',
    priceInr: 0,
    transactionLimit: null,
    receiptLimit: null,
    durationDays: null,
    description: 'Unlimited transactions and receipt uploads'
  }
};

export function getPublicPlansList() {
  return [PLANS.yearly_199, PLANS.yearly_299];
}

/**
 * Resolves the effective plan and current usage for a user.
 * Admin users always have unlimited access.
 */
export async function getUserPlanAndUsage(userId, userRole = 'user') {
  if (userRole === 'admin') {
    const expCountRes = await query('SELECT COUNT(*) as count FROM expenses WHERE user_id = ?', [Number(userId)]);
    const recCountRes = await query(
      "SELECT COUNT(*) as count FROM expenses WHERE user_id = ? AND receipt_data IS NOT NULL AND receipt_data != ''",
      [Number(userId)]
    );
    return {
      plan: PLANS.unlimited,
      isExpired: false,
      expiresAt: null,
      startedAt: null,
      usage: {
        transactionsUsed: Number(expCountRes.rows[0]?.count || 0),
        transactionsLimit: null,
        receiptsUsed: Number(recCountRes.rows[0]?.count || 0),
        receiptsLimit: null
      }
    };
  }

  const userRes = await query(
    'SELECT plan_id, plan_started_at, plan_expires_at FROM users WHERE id = ?',
    [Number(userId)]
  );
  const row = userRes.rows[0] || {};
  let planId = row.plan_id || 'free';
  let startedAt = row.plan_started_at || null;
  let expiresAt = row.plan_expires_at || null;
  let isExpired = false;

  if (planId !== 'free' && expiresAt) {
    const expTime = new Date(expiresAt).getTime();
    if (!isNaN(expTime) && expTime < Date.now()) {
      isExpired = true;
      planId = 'free';
    }
  }

  const plan = PLANS[planId] || PLANS.free;

  // Count transactions & receipts in the active billing period
  // For paid plans: since plan_started_at; for free tier: total/current year expenses
  let txCountSql = 'SELECT COUNT(*) as count FROM expenses WHERE user_id = ?';
  let recCountSql = "SELECT COUNT(*) as count FROM expenses WHERE user_id = ? AND receipt_data IS NOT NULL AND receipt_data != ''";
  const params = [Number(userId)];

  if (plan.id !== 'free' && startedAt) {
    const startIso = new Date(startedAt).toISOString();
    txCountSql += ' AND created_at >= ?';
    recCountSql += ' AND created_at >= ?';
    params.push(startIso);
  }

  const [expCountRes, recCountRes] = await Promise.all([
    query(txCountSql, params),
    query(recCountSql, params)
  ]);

  const transactionsUsed = Number(expCountRes.rows[0]?.count || 0);
  const receiptsUsed = Number(recCountRes.rows[0]?.count || 0);

  return {
    plan,
    isExpired,
    expiresAt,
    startedAt,
    usage: {
      transactionsUsed,
      transactionsLimit: plan.transactionLimit,
      receiptsUsed,
      receiptsLimit: plan.receiptLimit
    }
  };
}

/**
 * Checks whether the user can add `addingTransactions` new expenses and `addingReceipts` new receipts.
 * Returns { allowed: true, status } or { allowed: false, limitType, message, status }.
 */
export async function checkUserQuota(userId, userRole, { addingTransactions = 0, addingReceipts = 0 } = {}) {
  const status = await getUserPlanAndUsage(userId, userRole);
  const { plan, usage } = status;

  if (plan.transactionLimit !== null && addingTransactions > 0) {
    if (usage.transactionsUsed + addingTransactions > plan.transactionLimit) {
      return {
        allowed: false,
        limitType: 'transactions',
        status,
        message:
          plan.id === 'free'
            ? `You have reached the free limit of ${plan.transactionLimit} transactions. Please upgrade to ₹199/year (200 transactions & 50 receipts) or ₹299/year (400 transactions & 100 photos).`
            : `Your ${plan.name} limit of ${plan.transactionLimit} transactions has been reached. Upgrade to a higher plan to add more.`
      };
    }
  }

  if (plan.receiptLimit !== null && addingReceipts > 0) {
    if (usage.receiptsUsed + addingReceipts > plan.receiptLimit) {
      return {
        allowed: false,
        limitType: 'receipts',
        status,
        message:
          plan.id === 'free'
            ? `You have reached the free limit of ${plan.receiptLimit} receipt uploads. Please upgrade to ₹199/year (50 receipts) or ₹299/year (100 photos).`
            : `Your ${plan.name} limit of ${plan.receiptLimit} receipt uploads has been reached. Upgrade to ₹299/year for 100 photo uploads.`
      };
    }
  }

  return { allowed: true, status };
}
