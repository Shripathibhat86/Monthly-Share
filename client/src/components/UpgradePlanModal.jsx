import React, { useState } from 'react';
import {
  Crown,
  Check,
  X,
  CreditCard,
  Receipt,
  Image,
  AlertCircle,
  Sparkles,
  Loader2,
  ShieldCheck
} from 'lucide-react';
import { api } from '../services/api';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function UpgradePlanModal({
  isOpen,
  onClose,
  planStatus,
  limitMessage,
  onUpgradeSuccess,
  showToast
}) {
  const [payingPlanId, setPayingPlanId] = useState(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const currentPlan = planStatus?.plan || { id: 'free', name: 'Free Starter', transactionLimit: 10, receiptLimit: 10 };
  const usage = planStatus?.usage || { transactionsUsed: 0, transactionsLimit: 10, receiptsUsed: 0, receiptsLimit: 10 };
  const razorpayConfigured = Boolean(planStatus?.razorpayConfigured);

  const plans = [
    {
      id: 'yearly_199',
      name: 'Standard Yearly',
      price: 199,
      transactions: 200,
      receipts: 50,
      badge: null,
      features: [
        '200 Transactions per year',
        '50 Receipt / Photo uploads',
        'Excel & CSV Import/Export',
        'Full Settlement & Reports access'
      ]
    },
    {
      id: 'yearly_299',
      name: 'Pro Yearly',
      price: 299,
      transactions: 400,
      receipts: 100,
      badge: 'Best Value',
      features: [
        '400 Transactions per year',
        '100 Receipt / Photo uploads',
        'Excel & CSV Import/Export',
        'Priority Backup & Settlement Engine'
      ]
    }
  ];

  const handlePay = async (planId) => {
    setError('');
    setPayingPlanId(planId);

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Could not load Razorpay Checkout. Please check your internet connection.');
      }

      const orderData = await api.createRazorpayOrder(planId);

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'Monthly Share',
        description: `${orderData.plan.name} (1 Year Subscription)`,
        order_id: orderData.orderId,
        prefill: {
          name: orderData.user?.name || '',
          email: orderData.user?.email || ''
        },
        theme: {
          color: '#4f46e5'
        },
        handler: async (response) => {
          try {
            const verifyRes = await api.verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            showToast?.({ type: 'success', message: verifyRes.message || 'Subscription activated!' });
            onUpgradeSuccess?.(verifyRes.planStatus);
            onClose();
          } catch (verifyErr) {
            setError(verifyErr.message || 'Payment verification failed');
          } finally {
            setPayingPlanId(null);
          }
        },
        modal: {
          ondismiss: () => {
            setPayingPlanId(null);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setPayingPlanId(null);
      });
      rzp.open();
    } catch (err) {
      setError(err.message || 'Unable to start Razorpay checkout');
      setPayingPlanId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in no-print">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 text-white flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider bg-white/15 px-2.5 py-0.5 rounded-full mb-2">
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              <span>Yearly Subscription Plans</span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold">Upgrade Your Workspace</h3>
            <p className="text-xs text-indigo-100 mt-0.5">
              Unlock higher yearly transaction & receipt photo limits via Razorpay.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/15 rounded-xl transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {limitMessage && (
            <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 font-medium">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <span>{limitMessage}</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 font-semibold">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Current Usage Summary */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-100">
              <div className="flex items-center gap-2 text-slate-600">
                <Receipt className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold">Transactions Used</span>
              </div>
              <span className="font-extrabold text-slate-900">
                {usage.transactionsUsed} / {usage.transactionsLimit ?? '∞'}
              </span>
            </div>
            <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-100">
              <div className="flex items-center gap-2 text-slate-600">
                <Image className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold">Receipt Photos Used</span>
              </div>
              <span className="font-extrabold text-slate-900">
                {usage.receiptsUsed} / {usage.receiptsLimit ?? '∞'}
              </span>
            </div>
          </div>

          {!razorpayConfigured && (
            <div className="p-3.5 bg-slate-100 border border-slate-200 rounded-2xl text-xs text-slate-600">
              <strong>Note:</strong> Razorpay keys are not configured yet. Ask the Admin to add Razorpay Key ID & Secret in <strong>Settings → Razorpay Payment Settings</strong>.
            </div>
          )}

          {/* Plan Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {plans.map((p) => {
              const isCurrent = currentPlan.id === p.id && !planStatus?.isExpired;
              const isPaying = payingPlanId === p.id;
              return (
                <div
                  key={p.id}
                  className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 relative transition ${
                    p.badge
                      ? 'border-indigo-400 bg-gradient-to-b from-indigo-50/50 to-white shadow-md shadow-indigo-100/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  {p.badge && (
                    <span className="absolute -top-2.5 right-4 inline-flex items-center gap-1 px-2.5 py-0.5 bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider rounded-full shadow-xs">
                      <Sparkles className="w-3 h-3" />
                      {p.badge}
                    </span>
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-800 text-base">{p.name}</h4>
                      {isCurrent && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
                          Active
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-3xl font-black text-slate-900">₹{p.price}</span>
                      <span className="text-xs font-semibold text-slate-400">/ year</span>
                    </div>

                    <ul className="mt-4 space-y-2 text-xs text-slate-600">
                      {p.features.map((feat) => (
                        <li key={feat} className="flex items-center gap-2">
                          <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                          <span className="font-medium">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(payingPlanId) || !razorpayConfigured}
                    onClick={() => handlePay(p.id)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition active:scale-98 disabled:opacity-50 ${
                      p.badge
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {isPaying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Opening Razorpay...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4" />
                        <span>{isCurrent ? `Renew ₹${p.price}/yr` : `Pay ₹${p.price} with Razorpay`}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Secured by Razorpay • Supports UPI, Cards, Netbanking & Wallets</span>
          </div>
        </div>
      </div>
    </div>
  );
}
