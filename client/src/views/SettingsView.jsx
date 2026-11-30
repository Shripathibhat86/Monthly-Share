import React, { useState, useEffect } from 'react';
import {
  Users,
  Wifi,
  Database,
  Download,
  Upload,
  Copy,
  Check,
  ShieldAlert,
  Terminal,
  Edit2,
  KeyRound,
  UserPlus,
  Trash2,
  ShieldCheck,
  User,
  LogOut,
  Lock,
  CreditCard,
  Crown,
  Eye,
  EyeOff
} from 'lucide-react';
import { api, fetchAuthorizedBlob } from '../services/api';
import { saveAndShareBlob } from '../utils/fileExport';
import { PrivacyPolicyView } from '../components/PrivacyPolicyModal';

export function SettingsView({
  members = [],
  systemInfo,
  currentUser,
  planStatus,
  onOpenUpgrade,
  onUserUpdated,
  onNavigateTab,
  onLogout,
  onRefreshMembers,
  onOpenAddMember,
  showToast,
  onRequestPin
}) {
  const isAdmin = currentUser?.role === 'admin';

  const [copiedIp, setCopiedIp] = useState('');
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Account Password Change state
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountName, setAccountName] = useState(currentUser?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isUpdatingAccount, setIsUpdatingAccount] = useState(false);

  // Edit Member Name, Role & UPI ID state
  const [editingMember, setEditingMember] = useState(null);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('regular');
  const [newUpi, setNewUpi] = useState('');

  // Change PIN state
  const [pinMember, setPinMember] = useState(null);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');

  // Admin: Registered Users list
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  // Admin: Razorpay Payment Settings
  const [rzpKeyId, setRzpKeyId] = useState('');
  const [rzpKeySecret, setRzpKeySecret] = useState('');
  const [rzpMode, setRzpMode] = useState('test');
  const [rzpMeta, setRzpMeta] = useState({ configured: false, hasSecret: false, secretMasked: '', source: 'none' });
  const [showRzpSecret, setShowRzpSecret] = useState(false);
  const [isSavingRzp, setIsSavingRzp] = useState(false);

  // Self-delete account (for normal users) & Privacy Policy modal
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      loadUsers();
      loadRazorpayConfig();
    }
  }, [isAdmin]);

  const loadRazorpayConfig = async () => {
    try {
      const cfg = await api.getRazorpayConfig();
      setRzpKeyId(cfg.keyId || '');
      setRzpMode(cfg.mode || 'test');
      setRzpMeta({
        configured: Boolean(cfg.configured),
        hasSecret: Boolean(cfg.hasSecret),
        secretMasked: cfg.secretMasked || '',
        source: cfg.source || 'none'
      });
    } catch (err) {
      console.error('Failed to load Razorpay config:', err);
    }
  };

  const handleSaveRazorpayConfig = async (e) => {
    e.preventDefault();
    setIsSavingRzp(true);
    try {
      const res = await api.saveRazorpayConfig({
        keyId: rzpKeyId.trim(),
        keySecret: rzpKeySecret.trim(),
        mode: rzpMode
      });
      showToast({ type: 'success', message: res.message || 'Razorpay settings saved!' });
      setRzpKeySecret('');
      if (res.config) {
        setRzpMeta({
          configured: Boolean(res.config.configured),
          hasSecret: Boolean(res.config.hasSecret),
          secretMasked: res.config.secretMasked || '',
          source: res.config.source || 'database'
        });
      }
      onRefreshMembers?.();
    } catch (err) {
      showToast({ type: 'error', message: err.message || 'Failed to save Razorpay settings' });
    } finally {
      setIsSavingRzp(false);
    }
  };

  const loadUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const list = await api.getUsers();
      setRegisteredUsers(list);
    } catch (err) {
      console.error('Failed to load users list:', err);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  // Copy helper
  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text);
    if (label === 'cmd') {
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } else {
      setCopiedIp(label);
      setTimeout(() => setCopiedIp(''), 2000);
    }
    showToast({ type: 'success', message: 'Copied to clipboard!' });
  };

  // Update Account Name / Password
  const handleUpdateAccount = async (e) => {
    e.preventDefault();
    if (!accountName.trim()) {
      showToast({ type: 'error', message: 'Account name cannot be empty' });
      return;
    }
    if (newPassword && newPassword.length < 6) {
      showToast({ type: 'error', message: 'New password must be at least 6 characters' });
      return;
    }
    setIsUpdatingAccount(true);
    try {
      const res = await api.updateMe({
        name: accountName.trim(),
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined
      });
      showToast({ type: 'success', message: res.message || 'Account updated!' });
      if (onUserUpdated && res.user) {
        onUserUpdated(res.user);
      }
      setIsAccountModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      showToast({ type: 'error', message: err.message || 'Failed to update account' });
    } finally {
      setIsUpdatingAccount(false);
    }
  };

  // Delete Member
  const handleDeleteMember = async (member) => {
    try {
      await api.deleteMember(member.id);
      showToast({ type: 'success', message: `Member "${member.name}" removed.` });
      onRefreshMembers();
    } catch (err) {
      showToast({ type: 'error', message: err.message || 'Cannot delete member' });
    }
  };

  // Save Member Name, Role and UPI ID
  const handleSaveMemberName = async (e) => {
    e.preventDefault();
    if (!editingMember || !newName.trim()) return;

    onRequestPin({
      title: 'Authorize Profile Update',
      message: `Enter PIN or account password to authorize updating profile for ${editingMember.name}`,
      onConfirm: async ({ pin }) => {
        try {
          await api.updateMember(editingMember.id, {
            name: newName.trim(),
            role: newRole,
            upi_id: newUpi.trim() || null,
            pin
          });
          showToast({ type: 'success', message: 'Member profile updated successfully!' });
          setEditingMember(null);
          onRefreshMembers();
        } catch (err) {
          showToast({ type: 'error', message: err.message || 'Failed to update member' });
        }
      }
    });
  };

  // Change PIN
  const handleChangePin = async (e) => {
    e.preventDefault();
    if (!pinMember) return;
    if (newPin.length < 4) {
      showToast({ type: 'error', message: 'PIN must be at least 4 characters' });
      return;
    }

    try {
      await api.updateMemberPin(pinMember.id, { oldPin, newPin });
      showToast({ type: 'success', message: `PIN updated for ${pinMember.name}!` });
      setPinMember(null);
      setOldPin('');
      setNewPin('');
    } catch (err) {
      showToast({ type: 'error', message: err.message || 'Failed to update PIN' });
    }
  };

  // Admin: Delete normal user account
  const handleDeleteUserAccount = async (targetUser) => {
    if (!window.confirm(`Delete account "${targetUser.name}" (${targetUser.email}) and all of its private expenses? This will NOT affect your Admin data.`)) {
      return;
    }
    try {
      await api.deleteUser(targetUser.id);
      showToast({ type: 'success', message: `Deleted account ${targetUser.email}` });
      loadUsers();
    } catch (err) {
      showToast({ type: 'error', message: err.message || 'Failed to delete user account' });
    }
  };

  // Database Backup Download (cross-platform Web + Capacitor Android)
  const handleDownloadBackup = async () => {
    try {
      const blob = await fetchAuthorizedBlob('/backup/export');
      const filename = `expense_backup_${new Date().toISOString().slice(0, 10)}.json`;
      await saveAndShareBlob(blob, filename, 'Account Backup');
      showToast({ type: 'success', message: 'Backup exported successfully!' });
    } catch (err) {
      showToast({ type: 'error', message: err.message || 'Failed to export backup' });
    }
  };

  // Self-delete normal user account (Google Play compliance)
  const handleDeleteOwnAccount = async (e) => {
    e.preventDefault();
    if (!deletePassword) {
      showToast({ type: 'error', message: 'Please enter your password to confirm' });
      return;
    }
    setIsDeletingAccount(true);
    try {
      await api.deleteMe(deletePassword);
      setIsDeleteAccountOpen(false);
      setDeletePassword('');
      if (onLogout) onLogout();
    } catch (err) {
      showToast({ type: 'error', message: err.message || 'Failed to delete account' });
    } finally {
      setIsDeletingAccount(false);
    }
  };

  // Database Restore File Upload
  const handleRestoreFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const backupJson = JSON.parse(reader.result);
        onRequestPin({
          title: 'Authorize Backup Restore',
          message: 'Restoring will replace your own account data with this backup snapshot. Other accounts are unaffected.',
          onConfirm: async ({ memberId, pin }) => {
            try {
              const res = await api.restoreBackup({
                backupData: backupJson,
                authorizing_member_id: memberId,
                pin
              });
              showToast({
                type: 'success',
                message: `Backup restored! (${res.restoredRecords?.expenses || 0} expenses loaded)`
              });
              onRefreshMembers();
            } catch (err) {
              showToast({ type: 'error', message: err.message || 'Restore failed' });
            }
          }
        });
      } catch (err) {
        showToast({ type: 'error', message: 'Invalid backup file format' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Title */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <h2 className="text-xl font-bold text-slate-800">
          {isAdmin ? 'Settings, Accounts & System Configuration' : 'Account, Members & Backup Settings'}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {isAdmin
            ? 'Manage your Admin account, members, user accounts, LAN access, and database backups.'
            : 'Manage your private account, group members, PINs, and personal data backups.'}
        </p>
      </div>

      {/* Section 0: Signed-in Account & Security */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg ${isAdmin ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'}`}>
              {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">Signed-In Account</h3>
              <p className="text-xs text-slate-500">Your data is strictly isolated to this account</p>
            </div>
          </div>

          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase ${
              isAdmin ? 'bg-indigo-600 text-white' : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {isAdmin ? 'Admin Account' : 'Normal Account'}
          </span>
        </div>

        <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 text-xs">
            <div className="text-base font-bold text-slate-800">{currentUser?.name}</div>
            <div className="text-slate-500">
              Email: <span className="font-semibold text-slate-700">{currentUser?.email}</span>
              {currentUser?.username && (
                <> • Username: <span className="font-semibold text-slate-700">{currentUser.username}</span></>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setAccountName(currentUser?.name || '');
                setCurrentPassword('');
                setNewPassword('');
                setIsAccountModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 rounded-xl transition"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Edit / Change Password</span>
            </button>
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200/80 rounded-xl transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
            {!isAdmin && (
              <button
                onClick={() => {
                  setDeletePassword('');
                  setIsDeleteAccountOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-xl transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Account</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Section 1: Member Settings */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">Member Profiles & PIN Management</h3>
              <p className="text-xs text-slate-500">Add roommates/members, edit names or UPI IDs, and manage PINs</p>
            </div>
          </div>

          {onOpenAddMember && (
            <button
              onClick={onOpenAddMember}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition flex-shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Member</span>
            </button>
          )}
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {members.map((m) => (
            <div
              key={m.id}
              className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-800 text-sm truncate">{m.name}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md capitalize ${
                      m.role === 'occasional'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-indigo-50 text-indigo-700'
                    }`}
                  >
                    {m.role}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1 truncate">
                  {m.upi_id ? (
                    <span className="font-mono text-indigo-600 font-semibold">UPI: {m.upi_id}</span>
                  ) : (
                    <span className="text-slate-400">No UPI set (click edit to add)</span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">PIN protected (or use account password)</span>
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={() => {
                    setEditingMember(m);
                    setNewName(m.name);
                    setNewRole(m.role || 'regular');
                    setNewUpi(m.upi_id || '');
                  }}
                  className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-white rounded-lg transition border border-transparent hover:border-slate-200"
                  title="Edit Name, Role & UPI"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setPinMember(m);
                    setOldPin('');
                    setNewPin('');
                  }}
                  className="p-2 text-slate-500 hover:text-amber-600 hover:bg-white rounded-lg transition border border-transparent hover:border-slate-200"
                  title="Change PIN"
                >
                  <KeyRound className="w-4 h-4" />
                </button>
                {members.length > 1 && (
                  <button
                    onClick={() => handleDeleteMember(m)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-white rounded-lg transition border border-transparent hover:border-slate-200"
                    title="Delete Member"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: Backup & Restore (Scoped to signed-in user) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">Account Backup & Restore</h3>
              <p className="text-xs text-slate-500">Export or restore only your own account's financial records</p>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-3">
            <div>
              <h4 className="font-bold text-slate-800 text-xs">Download Backup Snapshot</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Export all of your expenses, member allocations, receipts, and settlement history.
              </p>
            </div>
            <button
              onClick={handleDownloadBackup}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Download Backup (.json)</span>
            </button>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-3">
            <div>
              <h4 className="font-bold text-slate-800 text-xs">Restore from Backup</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Upload a valid JSON backup. Replaces only your account data with the snapshot.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Upload Backup File</span>
              <input
                type="file"
                accept=".json"
                onChange={handleRestoreFile}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Section: Yearly Subscription Plan & Usage */}
      {planStatus && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
                <Crown className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm sm:text-base">
                  Plan & Yearly Limits
                </h3>
                <p className="text-xs text-slate-500">
                  {isAdmin
                    ? 'Admin accounts have unlimited transactions and receipt uploads'
                    : 'Free: 10 transactions • ₹199/yr: 200 tx & 50 receipts • ₹299/yr: 400 tx & 100 photos'}
                </p>
              </div>
            </div>

            {!isAdmin && onOpenUpgrade && (
              <button
                onClick={onOpenUpgrade}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition"
              >
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>{planStatus.plan?.id === 'free' ? 'Upgrade Plan' : 'Renew / Upgrade'}</span>
              </button>
            )}
          </div>

          <div className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-slate-400 block font-medium">Current Plan</span>
                <span className="font-bold text-slate-800 text-sm">{planStatus.plan?.name}</span>
                {planStatus.expiresAt && !isAdmin && (
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Expires: {new Date(planStatus.expiresAt).toLocaleDateString('en-IN')}
                  </span>
                )}
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-slate-400 block font-medium">Transactions Used</span>
                <span className="font-bold text-slate-800 text-sm">
                  {planStatus.usage?.transactionsUsed || 0} / {planStatus.usage?.transactionsLimit ?? 'Unlimited'}
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-slate-400 block font-medium">Receipt Photos Used</span>
                <span className="font-bold text-slate-800 text-sm">
                  {planStatus.usage?.receiptsUsed || 0} / {planStatus.usage?.receiptsLimit ?? 'Unlimited'}
                </span>
              </div>
            </div>

            {Array.isArray(planStatus.orders) && planStatus.orders.length > 0 && (
              <div className="pt-2">
                <h4 className="text-xs font-bold text-slate-700 mb-2">Recent Razorpay Payments</h4>
                <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                      <tr>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Plan</th>
                        <th className="py-2 px-3 text-right">Amount</th>
                        <th className="py-2 px-3">Payment ID</th>
                        <th className="py-2 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {planStatus.orders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                            {new Date(o.paid_at || o.created_at).toLocaleDateString('en-IN')}
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-700">
                            {o.plan_id === 'yearly_299' ? 'Pro Yearly (₹299)' : 'Standard Yearly (₹199)'}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-slate-800">₹{o.amount_inr}</td>
                          <td className="py-2 px-3 font-mono text-[11px] text-slate-500">
                            {o.razorpay_payment_id || o.razorpay_order_id}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                o.status === 'paid'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : o.status === 'failed'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {o.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADMIN-ONLY SECTIONS */}
      {isAdmin && (
        <>
          {/* Admin: Razorpay Payment Settings */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm sm:text-base">
                    Admin: Payment Settings (Razorpay)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Accept ₹199/year and ₹299/year subscription payments via UPI, Cards & Netbanking
                  </p>
                </div>
              </div>

              <span
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                  rzpMeta.configured
                    ? rzpMode === 'live'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {rzpMeta.configured
                  ? `Connected (${rzpMode.toUpperCase()} Mode)`
                  : 'Not Configured'}
              </span>
            </div>

            <form onSubmit={handleSaveRazorpayConfig} className="p-4 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Razorpay Key ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={rzpKeyId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRzpKeyId(val);
                      if (val.startsWith('rzp_live_')) setRzpMode('live');
                      else if (val.startsWith('rzp_test_')) setRzpMode('test');
                    }}
                    placeholder="rzp_test_xxxxxxxxxxxx or rzp_live_xxxxxxxxxxxx"
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Gateway Mode
                  </label>
                  <select
                    value={rzpMode}
                    onChange={(e) => setRzpMode(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-semibold"
                  >
                    <option value="test">Test Mode</option>
                    <option value="live">Live Mode</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Razorpay Key Secret {rzpMeta.hasSecret ? '(Saved — leave blank to keep existing)' : '*'}
                </label>
                <div className="relative">
                  <input
                    type={showRzpSecret ? 'text' : 'password'}
                    required={!rzpMeta.hasSecret}
                    value={rzpKeySecret}
                    onChange={(e) => setRzpKeySecret(e.target.value)}
                    placeholder={rzpMeta.hasSecret ? `Current: ${rzpMeta.secretMasked}` : 'Enter your Razorpay Key Secret'}
                    className="w-full px-3 pr-9 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRzpSecret(!showRzpSecret)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                  >
                    {showRzpSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="p-3.5 bg-indigo-50/60 border border-indigo-100 rounded-xl text-[11px] text-indigo-950 space-y-1">
                <div className="font-bold">How to set up Razorpay:</div>
                <p className="text-indigo-900/80 leading-relaxed">
                  1. Log in to <strong>dashboard.razorpay.com</strong> → go to <strong>Account &amp; Settings → API Keys</strong>.<br />
                  2. Click <strong>Generate Key</strong> (use <strong>Test Mode</strong> first for sandbox testing, then switch to <strong>Live Mode</strong> after KYC approval).<br />
                  3. Paste the <strong>Key ID</strong> and <strong>Key Secret</strong> above and click <strong>Save Razorpay Settings</strong> (they are stored securely on the server).
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingRzp}
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition disabled:opacity-50"
                >
                  {isSavingRzp ? 'Saving...' : 'Save Razorpay Settings'}
                </button>
              </div>
            </form>
          </div>

          {/* Admin: Registered Accounts Management */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm sm:text-base">Admin: Registered Accounts</h3>
                  <p className="text-xs text-slate-500">
                    Each normal account is completely isolated and cannot view your Admin data
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">
                  {registeredUsers.length} account{registeredUsers.length === 1 ? '' : 's'}
                </span>
                {onNavigateTab && (
                  <button
                    onClick={() => onNavigateTab('users')}
                    className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition shadow-xs"
                  >
                    Manage Users & Passwords
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              {isLoadingUsers ? (
                <div className="p-6 text-center text-xs text-slate-400">Loading accounts...</div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Email / Username</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4 text-center">Members</th>
                      <th className="py-3 px-4 text-center">Expenses</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {registeredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-bold text-slate-800">{u.name}</td>
                        <td className="py-3 px-4 text-slate-600">
                          <div>{u.email}</div>
                          {u.username && <div className="text-[10px] text-slate-400">@{u.username}</div>}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              u.role === 'admin'
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-semibold text-slate-700">{u.member_count}</td>
                        <td className="py-3 px-4 text-center font-semibold text-slate-700">{u.expense_count}</td>
                        <td className="py-3 px-4 text-right">
                          {u.role !== 'admin' ? (
                            <button
                              onClick={() => handleDeleteUserAccount(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">Primary Admin</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Admin: Local Network (LAN) & Windows Firewall Guide */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                  <Wifi className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm sm:text-base">Local Network (LAN) Access</h3>
                  <p className="text-xs text-slate-500">
                    Access the website on your phone, tablet, or another computer on the same Wi-Fi
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-full">
                Port {systemInfo?.port || 3002}
              </span>
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-2">Available LAN Access URLs:</h4>
                <div className="space-y-2">
                  {!systemInfo?.lanAddresses || systemInfo.lanAddresses.length === 0 ? (
                    <div className="text-xs text-slate-400 p-3 bg-slate-50 rounded-xl">
                      No Wi-Fi/Ethernet IP found. Accessible locally via <code>http://localhost:{systemInfo?.port || 3002}</code>.
                    </div>
                  ) : (
                    systemInfo.lanAddresses.map((lan, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 bg-emerald-50/50 rounded-xl border border-emerald-100"
                      >
                        <div>
                          <span className="font-bold text-slate-800 text-xs sm:text-sm font-mono block">
                            {lan.url}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            Network Interface: {lan.interface} ({lan.ip})
                          </span>
                        </div>

                        <button
                          onClick={() => handleCopy(lan.url, lan.ip)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-emerald-100/60 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-200 transition"
                        >
                          {copiedIp === lan.ip ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedIp === lan.ip ? 'Copied' : 'Copy URL'}</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Terminal className="w-4 h-4 text-indigo-600" />
                  <span>Windows Firewall Inbound Rule</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  If devices on the same Wi-Fi cannot open the URL, run this command in <strong>PowerShell as Administrator</strong>:
                </p>
                <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-900 text-emerald-400 font-mono text-[11px] rounded-lg overflow-x-auto">
                  <span>{systemInfo?.firewallCommand}</span>
                  <button
                    onClick={() => handleCopy(systemInfo?.firewallCommand, 'cmd')}
                    className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded transition flex-shrink-0"
                    title="Copy Command"
                  >
                    {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Admin: Database & Cloud Readiness */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-violet-50 text-violet-600 rounded-lg">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm sm:text-base">Database & Vercel Readiness</h3>
                  <p className="text-xs text-slate-500">Local SQLite & Neon DB PostgreSQL backend</p>
                </div>
              </div>
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                {systemInfo?.database?.type || 'Local SQLite'}
              </span>
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-slate-400 block font-medium">Storage Location</span>
                  <span className="font-bold text-slate-800">{systemInfo?.database?.storageLocation}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-slate-400 block font-medium">Neon DB Configured</span>
                  <span className="font-bold text-slate-800">
                    {systemInfo?.database?.databaseUrlConfigured ? 'Yes (Connected)' : 'No (Using Local SQLite)'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Account Edit / Change Password Modal */}
      {isAccountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="font-bold text-slate-800 text-base mb-1">Update Account & Password</h3>
            <p className="text-xs text-slate-500 mb-4">{currentUser?.email}</p>

            <form onSubmit={handleUpdateAccount} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Display Name *</label>
                <input
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold"
                />
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password (only if changing password)</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Password (Optional, min 6 chars)</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Leave blank to keep existing password"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingAccount}
                  className="flex-1 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition disabled:opacity-50"
                >
                  {isUpdatingAccount ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Member Name, Role & UPI Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="font-bold text-slate-800 text-base mb-1">Edit Member Profile</h3>
            <p className="text-xs text-slate-500 mb-4">
              Updating details for {editingMember.name} ({editingMember.role})
            </p>

            <form onSubmit={handleSaveMemberName} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Member Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Participation Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                >
                  <option value="regular">Regular</option>
                  <option value="occasional">Occasional</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  UPI ID (Optional, for Receiving Settlements)
                </label>
                <input
                  type="text"
                  value={newUpi}
                  onChange={(e) => setNewUpi(e.target.value)}
                  placeholder="e.g. name@okhdfcbank or 9876543210@paytm"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change PIN Modal */}
      {pinMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="font-bold text-slate-800 text-base mb-1">Change Security PIN</h3>
            <p className="text-xs text-slate-500 mb-4">
              Updating PIN for {pinMember.name}
            </p>

            <form onSubmit={handleChangePin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current PIN (or Account Password)</label>
                <input
                  type="password"
                  value={oldPin}
                  onChange={(e) => setOldPin(e.target.value)}
                  placeholder="••••"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-center tracking-widest font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New PIN (min 4 chars)</label>
                <input
                  type="password"
                  maxLength={16}
                  required
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="••••"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-center tracking-widest font-bold"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPinMember(null)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition"
                >
                  Update PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Privacy Policy Footer */}
      <div className="text-center pb-2">
        <button
          type="button"
          onClick={() => setShowPrivacy(true)}
          className="text-xs font-semibold text-slate-400 hover:text-indigo-600 underline transition"
        >
          View Privacy Policy
        </button>
      </div>

      {showPrivacy && <PrivacyPolicyView isModal onClose={() => setShowPrivacy(false)} />}

      {/* Delete Own Account Modal (Google Play Store Compliance) */}
      {isDeleteAccountOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-rose-100">
            <h3 className="font-bold text-rose-700 text-base mb-1">Delete Account Permanently</h3>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              This permanently deletes your account (<strong>{currentUser?.email}</strong>) and all your members, expenses, receipts, and settlements. This action cannot be undone.
            </p>

            <form onSubmit={handleDeleteOwnAccount} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password *</label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your account password"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsDeleteAccountOpen(false)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDeletingAccount}
                  className="flex-1 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition disabled:opacity-50"
                >
                  {isDeletingAccount ? 'Deleting...' : 'Delete Permanently'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
