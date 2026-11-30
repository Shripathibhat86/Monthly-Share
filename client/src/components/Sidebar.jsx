import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  ReceiptText,
  Scale,
  BarChart3,
  Settings,
  Users,
  UserCog,
  UserPlus,
  Sparkles,
  X,
  LogOut,
  ShieldCheck,
  User
} from 'lucide-react';

export function Sidebar({
  activeTab,
  setActiveTab,
  members = [],
  isOpenMobile,
  onCloseMobile,
  currentUser,
  onLogout,
  onOpenAddMember
}) {
  const isAdmin = currentUser?.role === 'admin';

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'add-expense', label: 'Add Expense', icon: PlusCircle, highlight: true },
    { id: 'history', label: 'Expense History', icon: ReceiptText },
    { id: 'settlements', label: 'Settlement Engine', icon: Scale },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    ...(isAdmin ? [{ id: 'users', label: 'Manage Users', icon: UserCog }] : []),
    { id: 'settings', label: isAdmin ? 'Settings & Admin' : 'Settings & Members', icon: Settings },
  ];

  const occasionalNames = members.filter((m) => m.role === 'occasional').map((m) => m.name);

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden no-print"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-[100dvh] lg:h-[calc(100vh-4.25rem)] lg:top-[4.25rem] w-68 max-w-[82vw] bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-300 ease-in-out no-print shadow-xl lg:shadow-none ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Header inside Sidebar for mobile */}
        <div className="px-4 py-3.5 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] lg:pt-3.5 border-b border-slate-100 flex items-center justify-between lg:hidden shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900 text-base">Menu</span>
            {currentUser && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  isAdmin ? 'bg-indigo-600 text-white' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {isAdmin ? 'Admin' : 'Normal'}
              </span>
            )}
          </div>
          <button
            onClick={onCloseMobile}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition"
            aria-label="Close Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list & Members */}
        <div className="p-4 space-y-1.5 flex-1 overflow-y-auto min-h-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 py-1">
            Navigation
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all text-left ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200/80'
                    : item.highlight
                    ? 'bg-indigo-50/90 text-indigo-700 hover:bg-indigo-100/90'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.highlight ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.highlight && !isActive && (
                  <span className="ml-auto text-[10px] font-bold uppercase tracking-wider bg-indigo-200/70 text-indigo-800 px-1.5 py-0.5 rounded-md">
                    New
                  </span>
                )}
              </button>
            );
          })}

          {/* Members section with + Add Member button */}
          <div className="pt-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 py-1 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>Members ({members.length})</span>
              </div>
              {onOpenAddMember && (
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile();
                    onOpenAddMember();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] normal-case tracking-normal border border-indigo-200/70 transition"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>Add</span>
                </button>
              )}
            </div>

            <div className="mt-2 space-y-1.5 px-1">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between px-2.5 py-2 rounded-xl text-xs bg-slate-50/90 border border-slate-100"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${member.role === 'occasional' ? 'bg-amber-400' : 'bg-indigo-500'}`} />
                    <span className="font-semibold text-slate-700 truncate">{member.name}</span>
                  </div>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium capitalize flex-shrink-0 ${
                      member.role === 'occasional'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                    }`}
                  >
                    {member.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Fair Split Rules (inside scrollable area so bottom logout never clips on mobile) */}
          <div className="pt-4">
            <div className="p-3 bg-gradient-to-br from-indigo-50/80 to-slate-50 rounded-xl border border-indigo-100/70 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-indigo-900 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Fair Split Rules</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {occasionalNames.length > 0
                  ? `Expenses are shared strictly among selected participants. ${occasionalNames.join(', ')} (occasional) included only when selected.`
                  : 'Expenses are strictly shared among the members you select in each entry.'}
              </p>
            </div>
          </div>
        </div>

        {/* Always-Visible Sticky Footer: Signed-In User + Logout Button */}
        {currentUser && (
          <div className="p-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] border-t border-slate-200/80 bg-slate-50/80 space-y-2.5 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 shadow-xs ${isAdmin ? 'bg-gradient-to-tr from-indigo-600 to-violet-600 text-white' : 'bg-emerald-100 text-emerald-700'}`}>
                {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-800 truncate">{currentUser.name}</div>
                <div className="text-[10px] text-slate-500 truncate">{currentUser.email}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onLogout();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-xl transition active:scale-98 touch-manipulation"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
