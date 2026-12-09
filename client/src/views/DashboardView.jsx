import React from 'react';
import {
  CreditCard,
  Receipt,
  Scale,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  PieChart as PieIcon,
  Plus,
  UserPlus,
  Users,
  Crown
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { formatCurrency, getMonthName } from '../utils/formatters';

const PIE_COLORS = [
  '#6366f1', '#3b82f6', '#10b981', '#f59e0b',
  '#ec4899', '#8b5cf6', '#14b8a6', '#f97316', '#64748b'
];

export function DashboardView({
  settlementSummary,
  monthlyReport,
  selectedMonth,
  onNavigateTab,
  onOpenAddMember,
  planStatus,
  onOpenUpgrade
}) {
  const summary = settlementSummary || {};
  const memberSummary = summary.memberSummary || [];
  const categories = monthlyReport?.categories || [];

  // Bar chart data: Member Contributions vs Actual Share
  const barData = memberSummary.map((m) => ({
    name: m.name,
    'Total Paid': m.totalPaid,
    'Fair Share': m.actualShare
  }));

  // Pie chart data
  const pieData = categories.map((c) => ({
    name: c.category,
    value: c.total
  }));

  return (
    <div className="space-y-6">
      {/* Top Welcome / Month Hero Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 text-white p-5 sm:p-6 rounded-3xl shadow-xl shadow-indigo-200/70 relative overflow-hidden">
        <div className="pointer-events-none absolute -right-10 -top-12 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -left-8 -bottom-14 w-36 h-36 rounded-full bg-violet-400/20 blur-2xl" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/15 px-3 py-0.5 rounded-full mb-2 border border-white/15">
            Monthly Overview
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {getMonthName(selectedMonth)}
          </h2>
          <p className="text-xs sm:text-sm text-indigo-100 mt-0.5">
            Real-time balance breakdown and settlement status for {memberSummary.length} {memberSummary.length === 1 ? 'member' : 'members'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 pt-1 sm:pt-0 relative z-10">
          <button
            onClick={() => onNavigateTab('add-expense')}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white hover:bg-indigo-50 active:scale-95 text-indigo-700 rounded-2xl text-xs sm:text-sm font-bold shadow-sm transition touch-manipulation"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Expense</span>
          </button>
          <button
            onClick={() => onNavigateTab('settlements')}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white/15 hover:bg-white/25 active:scale-95 text-white border border-white/25 rounded-2xl text-xs sm:text-sm font-bold backdrop-blur-xs transition touch-manipulation"
          >
            <Scale className="w-4 h-4" />
            <span>Settle Up</span>
          </button>
        </div>
      </div>

      {/* Onboarding prompt for brand-new accounts with only 1 member */}
      {memberSummary.length <= 1 && onOpenAddMember && (
        <div className="bg-gradient-to-r from-indigo-50 via-violet-50/60 to-white border border-indigo-200/80 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-xs flex-shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-800">Add people to split expenses with</h4>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Your new account starts with 1 member. Add roommates, friends, or family members anytime.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenAddMember}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-xs transition touch-manipulation flex-shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Member</span>
          </button>
        </div>
      )}

      {/* Yearly Plan & Quota Banner (Normal Accounts) */}
      {planStatus && planStatus.plan?.id !== 'unlimited' && onOpenUpgrade && (() => {
        const { plan, usage, isExpired } = planStatus;
        const txPct = plan.transactionLimit ? Math.min(100, Math.round((usage.transactionsUsed / plan.transactionLimit) * 100)) : 0;
        const nearLimit = (plan.transactionLimit && usage.transactionsUsed >= plan.transactionLimit) ||
          (plan.receiptLimit && usage.receiptsUsed >= plan.receiptLimit) || isExpired;
        return (
          <div className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs ${
            nearLimit ? 'bg-amber-50/80 border-amber-300' : 'bg-white border-slate-200/80'
          }`}>
            <div className="flex items-center gap-3 min-w-0">
              <div className={`p-2 rounded-xl flex-shrink-0 ${nearLimit ? 'bg-amber-500 text-white' : 'bg-indigo-50 text-indigo-600'}`}>
                <Crown className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold text-slate-800">{plan.name}</span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {usage.transactionsUsed}/{plan.transactionLimit} Transactions • {usage.receiptsUsed}/{plan.receiptLimit} Receipts
                  </span>
                </div>
                <div className="w-full max-w-xs h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1.5">
                  <div
                    className={`h-full rounded-full ${nearLimit ? 'bg-amber-500' : 'bg-indigo-600'}`}
                    style={{ width: `${txPct}%` }}
                  />
                </div>
              </div>
            </div>
            <button
              onClick={onOpenUpgrade}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex-shrink-0"
            >
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>{plan.id === 'free' ? 'Upgrade (₹199/yr)' : 'Manage Plan'}</span>
            </button>
          </div>
        );
      })()}

      {/* 5 Summary Metric Cards (Mobile 2-col + full width 5th card) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-4">
        {/* 1. Total expenses */}
        <div className="bg-white/95 p-3.5 sm:p-4 rounded-2xl border border-slate-200/70 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-600">Total Spent</span>
            <div className="p-1.5 sm:p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-base sm:text-xl font-bold text-slate-800">
              {formatCurrency(summary.totalExpenses || 0)}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">{getMonthName(selectedMonth)}</p>
          </div>
        </div>

        {/* 2. Total amount paid */}
        <div className="bg-white/95 p-3.5 sm:p-4 rounded-2xl border border-slate-200/70 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-600">Total Paid</span>
            <div className="p-1.5 sm:p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-base sm:text-xl font-bold text-slate-800">
              {formatCurrency(summary.totalAmountPaid || 0)}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">Cash by members</p>
          </div>
        </div>

        {/* 3. Number of expenses */}
        <div className="bg-white/95 p-3.5 sm:p-4 rounded-2xl border border-slate-200/70 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-600">Transactions</span>
            <div className="p-1.5 sm:p-2 bg-blue-50 text-blue-600 rounded-xl">
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-base sm:text-xl font-bold text-slate-800">
              {summary.expenseCount || 0}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">Items logged</p>
          </div>
        </div>

        {/* 4. Number of pending settlements */}
        <div className="bg-white/95 p-3.5 sm:p-4 rounded-2xl border border-slate-200/70 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-600">Pending Transfers</span>
            <div className={`p-1.5 sm:p-2 rounded-xl ${summary.pendingSettlementCount > 0 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-base sm:text-xl font-bold text-slate-800">
              {summary.pendingSettlementCount || 0}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">
              {summary.pendingSettlementCount > 0 ? 'Transfers needed' : 'All balanced'}
            </p>
          </div>
        </div>

        {/* 5. Amount still to be settled (spans 2 columns on mobile for prominence) */}
        <div className="col-span-2 lg:col-span-1 bg-gradient-to-r sm:bg-none from-rose-50/50 to-white bg-white/95 p-3.5 sm:p-4 rounded-2xl border border-slate-200/70 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-1 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-600">To Be Settled</span>
            <div className={`p-1.5 sm:p-2 rounded-xl ${summary.totalOutstandingToSettle > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-600'}`}>
              <Scale className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-bold text-slate-800">
              {formatCurrency(summary.totalOutstandingToSettle || 0)}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5">Net pending cash transfers</p>
          </div>
        </div>
      </div>

      {/* Pending Settlement Recommendation Alert Banner */}
      {summary.pendingRecommendations && summary.pendingRecommendations.length > 0 && (
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300/70 p-3.5 sm:p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2 bg-amber-500 text-white rounded-xl shadow-xs flex-shrink-0 mt-0.5 sm:mt-0">
              <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-amber-900 leading-tight">
                {summary.pendingRecommendations.length} Settlement {summary.pendingRecommendations.length === 1 ? 'Transfer' : 'Transfers'} Required
              </h4>
              <p className="text-[11px] sm:text-xs text-amber-800/80 mt-0.5">
                Minimal transfers calculated to balance all member accounts.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('settlements')}
            className="flex items-center justify-center gap-1.5 w-full sm:w-auto px-4 py-2 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-xs transition touch-manipulation"
          >
            <span>Resolve Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Member-wise summary: Mobile Cards (<sm) + Desktop Table (>=sm) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-800 text-sm sm:text-base">Member Financial Summary</h3>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Positive = Receivable (+), Negative = Payable (-)
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenAddMember && (
              <button
                type="button"
                onClick={onOpenAddMember}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 transition"
              >
                <UserPlus className="w-3 h-3" />
                <span>Add Member</span>
              </button>
            )}
            <span
              className={`px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider ${
                summary.isMonthSettled
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              {summary.settlementStatus}
            </span>
          </div>
        </div>

        {/* MOBILE CARD VIEW (< sm) */}
        <div className="block sm:hidden divide-y divide-slate-100">
          {memberSummary.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No member records found.
            </div>
          ) : (
            memberSummary.map((m) => {
              const isReceivable = m.outstandingBalance > 0.01;
              const isPayable = m.outstandingBalance < -0.01;
              const isSettled = !isReceivable && !isPayable;

              return (
                <div key={m.id} className="p-4 space-y-3">
                  {/* Card Header: Member Name, Role, & Status Badge */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                        m.role === 'occasional' ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-700'
                      }`}>
                        {m.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 text-sm">{m.name}</div>
                        <span className="text-[10px] text-slate-400 capitalize">{m.role} member</span>
                      </div>
                    </div>

                    <div>
                      {isReceivable && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          Receives {formatCurrency(m.outstandingBalance)}
                        </span>
                      )}
                      {isPayable && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                          Owes {formatCurrency(Math.abs(m.outstandingBalance))}
                        </span>
                      )}
                      {isSettled && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                          <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                          Settled
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body: Financial details in a 2-col mini grid */}
                  <div className="grid grid-cols-2 gap-2 bg-slate-50/80 p-2.5 rounded-xl text-xs border border-slate-100">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Total Paid Out</span>
                      <span className="font-semibold text-slate-700">{formatCurrency(m.totalPaid)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Fair Allocated Share</span>
                      <span className="font-semibold text-slate-700">{formatCurrency(m.actualShare)}</span>
                    </div>
                    <div className="pt-1 border-t border-slate-200/60">
                      <span className="text-[10px] text-slate-400 block font-medium">Net Expense Balance</span>
                      <span className={`font-bold ${
                        m.netBalance > 0.01 ? 'text-emerald-600' : m.netBalance < -0.01 ? 'text-rose-600' : 'text-slate-600'
                      }`}>
                        {m.netBalance > 0.01 ? '+' : ''}{formatCurrency(m.netBalance)}
                      </span>
                    </div>
                    <div className="pt-1 border-t border-slate-200/60">
                      <span className="text-[10px] text-slate-400 block font-medium">Settled Transfers</span>
                      <span className="font-medium text-slate-600">
                        {m.settlementPaid > 0 ? `Paid ${formatCurrency(m.settlementPaid)}` : m.settlementReceived > 0 ? `Recv ${formatCurrency(m.settlementReceived)}` : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* DESKTOP TABLE VIEW (>= sm) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50/75 text-slate-500 uppercase text-[11px] font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-4 sm:px-6">Member Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-right">Total Paid</th>
                <th className="py-3 px-4 text-right">Actual Share</th>
                <th className="py-3 px-4 text-right">Net Expense Balance</th>
                <th className="py-3 px-4 text-right">Settlement Transfers</th>
                <th className="py-3 px-4 text-right">Outstanding Balance</th>
                <th className="py-3 px-4 sm:px-6 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {memberSummary.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No member records found.
                  </td>
                </tr>
              ) : (
                memberSummary.map((m) => {
                  const isReceivable = m.outstandingBalance > 0.01;
                  const isPayable = m.outstandingBalance < -0.01;
                  const isSettled = !isReceivable && !isPayable;

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-4 sm:px-6 font-semibold text-slate-800">
                        {m.name}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-md capitalize ${
                            m.role === 'occasional'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          {m.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-slate-700">
                        {formatCurrency(m.totalPaid)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-slate-700">
                        {formatCurrency(m.actualShare)}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-semibold ${
                          m.netBalance > 0.01
                            ? 'text-emerald-600'
                            : m.netBalance < -0.01
                            ? 'text-rose-600'
                            : 'text-slate-600'
                        }`}
                      >
                        {m.netBalance > 0.01 ? '+' : ''}
                        {formatCurrency(m.netBalance)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-500 font-medium text-xs">
                        {m.settlementPaid > 0 && <span className="text-emerald-600">Paid: {formatCurrency(m.settlementPaid)} </span>}
                        {m.settlementReceived > 0 && <span className="text-indigo-600">Recv: {formatCurrency(m.settlementReceived)}</span>}
                        {m.settlementPaid === 0 && m.settlementReceived === 0 && '—'}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-bold text-sm ${
                          isReceivable
                            ? 'text-emerald-700'
                            : isPayable
                            ? 'text-rose-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {isReceivable ? '+' : ''}
                        {formatCurrency(m.outstandingBalance)}
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-center">
                        {isReceivable && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            Receives {formatCurrency(m.outstandingBalance)}
                          </span>
                        )}
                        {isPayable && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                            Owes {formatCurrency(Math.abs(m.outstandingBalance))}
                          </span>
                        )}
                        {isSettled && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                            Settled
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Visual Analytics / Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Chart 1: Member Paid vs Fair Share */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div>
              <h3 className="font-bold text-slate-800 text-xs sm:text-base">
                Member Contributions vs Actual Share
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500">Amount paid vs allocated share</p>
            </div>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>

          <div className="h-56 sm:h-64 w-full">
            {summary.expenseCount > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value)]}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="Total Paid" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Fair Share" fill="#ec4899" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No expense data recorded for this month yet
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: Category Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">
                Category-wise Expense Breakdown
              </h3>
              <p className="text-xs text-slate-500">Distribution across groceries, bills, dining, travel etc.</p>
            </div>
            <div className="p-2 bg-pink-50 text-pink-600 rounded-xl">
              <PieIcon className="w-4 h-4" />
            </div>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [formatCurrency(value)]}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '5px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-slate-400">
                No categories logged for this month
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
