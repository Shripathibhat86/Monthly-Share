import React from 'react';
import { ShieldCheck, X, ArrowLeft } from 'lucide-react';

export function PrivacyPolicyView({ isModal = false, onClose }) {
  const content = (
    <div className="space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
      <div className="p-3.5 bg-indigo-50/60 border border-indigo-100 rounded-xl text-indigo-950 text-xs">
        <strong>Monthly Share (Monthly Expense Manager)</strong> respects your privacy. All accounts are strictly isolated—no other user can view your expenses, members, receipts, or settlements.
      </div>

      <section className="space-y-1">
        <h4 className="font-bold text-slate-800 text-sm">1. Information We Collect</h4>
        <p>
          When you create an account, we collect your display name, email address, optional username, and an encrypted (salted scrypt hash) password. Inside your account, we store the expense records, member names, optional UPI IDs, receipts, and settlement entries you choose to enter.
        </p>
      </section>

      <section className="space-y-1">
        <h4 className="font-bold text-slate-800 text-sm">2. How Your Data Is Used</h4>
        <p>
          Your information is used strictly to authenticate your session, calculate shared expense splits and settlements, and allow you to export or restore backups of your own account. We do not sell, rent, or share your data with third-party advertisers.
        </p>
      </section>

      <section className="space-y-1">
        <h4 className="font-bold text-slate-800 text-sm">3. Data Isolation & Security</h4>
        <p>
          Every API request requires a signed session token. Passwords are stored as irreversible salted cryptographic hashes. Each account's data is scoped strictly to that account's user ID.
        </p>
      </section>

      <section className="space-y-1">
        <h4 className="font-bold text-slate-800 text-sm">4. Account & Data Deletion</h4>
        <p>
          You can permanently delete your account and all associated expenses, members, receipts, and settlements at any time from <strong>Settings → Signed-In Account → Delete Account</strong>.
        </p>
      </section>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in no-print">
        <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-slate-800 text-base">Privacy Policy</h3>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-5 overflow-y-auto">{content}</div>
          <div className="p-4 border-t border-slate-100 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-sm border border-slate-200/80 p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Privacy Policy</h1>
              <p className="text-xs text-slate-500">Monthly Share — Shared Expense Manager</p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to App</span>
            </button>
          )}
        </div>
        {content}
      </div>
    </div>
  );
}
