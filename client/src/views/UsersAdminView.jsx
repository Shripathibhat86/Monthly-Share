import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Search,
  KeyRound,
  Edit2,
  Trash2,
  ShieldCheck,
  User,
  RefreshCw,
  Eye,
  EyeOff,
  X,
  AlertTriangle
} from 'lucide-react';
import { api } from '../services/api';

function formatShortDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val).slice(0, 10);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function UsersAdminView({ currentUser, showToast, onCurrentUserUpdated }) {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Create User Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createUsername, setCreateUsername] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createRole, setCreateRole] = useState('user');
  const [createPin, setCreatePin] = useState('1234');
  const [showCreatePw, setShowCreatePw] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editRole, setEditRole] = useState('user');
  const [editPlanId, setEditPlanId] = useState('free');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Reset Password Modal
  const [resetUser, setResetUser] = useState(null);
  const [resetPw, setResetPw] = useState('');
  const [resetConfirmPw, setResetConfirmPw] = useState('');
  const [showResetPw, setShowResetPw] = useState(false);
  const [isResettingPw, setIsResettingPw] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const list = await api.getUsers();
      setUsers(list);
    } catch (err) {
      showToast?.({ type: 'error', message: err.message || 'Failed to load users' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = users.filter((u) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.username?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  const adminCount = users.filter((u) => u.role === 'admin').length;
  const normalCount = users.filter((u) => u.role !== 'admin').length;

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (createPassword.length < 6) {
      showToast?.({ type: 'error', message: 'Password must be at least 6 characters' });
      return;
    }
    setIsCreating(true);
    try {
      const res = await api.createUser({
        name: createName.trim(),
        email: createEmail.trim(),
        username: createUsername.trim() || undefined,
        password: createPassword,
        role: createRole,
        memberPin: createPin.trim() || '1234'
      });
      showToast?.({ type: 'success', message: res.message || 'User created successfully!' });
      setIsCreateOpen(false);
      setCreateName('');
      setCreateEmail('');
      setCreateUsername('');
      setCreatePassword('');
      setCreateRole('user');
      setCreatePin('1234');
      await loadUsers();
    } catch (err) {
      showToast?.({ type: 'error', message: err.message || 'Failed to create user' });
    } finally {
      setIsCreating(false);
    }
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setEditName(u.name || '');
    setEditEmail(u.email || '');
    setEditUsername(u.username || '');
    setEditRole(u.role || 'user');
    setEditPlanId(u.plan_id || 'free');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSavingEdit(true);
    try {
      const res = await api.updateUser(editingUser.id, {
        name: editName.trim(),
        email: editEmail.trim(),
        username: editUsername.trim(),
        role: editRole
      });
      if (editRole !== 'admin' && editPlanId !== (editingUser.plan_id || 'free')) {
        await api.updateUserPlan(editingUser.id, editPlanId);
      }
      showToast?.({ type: 'success', message: res.message || 'User updated successfully!' });
      if (Number(editingUser.id) === Number(currentUser?.id) && res.user && onCurrentUserUpdated) {
        onCurrentUserUpdated(res.user);
      }
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      showToast?.({ type: 'error', message: err.message || 'Failed to update user' });
    } finally {
      setIsSavingEdit(false);
    }
  };

  const openResetModal = (u) => {
    setResetUser(u);
    setResetPw('');
    setResetConfirmPw('');
    setShowResetPw(false);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetUser) return;
    if (resetPw.length < 6) {
      showToast?.({ type: 'error', message: 'New password must be at least 6 characters' });
      return;
    }
    if (resetPw !== resetConfirmPw) {
      showToast?.({ type: 'error', message: 'Passwords do not match' });
      return;
    }
    setIsResettingPw(true);
    try {
      const res = await api.resetUserPassword(resetUser.id, resetPw);
      showToast?.({ type: 'success', message: res.message || 'Password reset successfully!' });
      setResetUser(null);
      setResetPw('');
      setResetConfirmPw('');
    } catch (err) {
      showToast?.({ type: 'error', message: err.message || 'Failed to reset password' });
    } finally {
      setIsResettingPw(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await api.deleteUser(deleteTarget.id);
      showToast?.({ type: 'success', message: res.message || 'User deleted!' });
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      showToast?.({ type: 'error', message: err.message || 'Failed to delete user' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-800">Manage Created Users</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            View registered accounts, create new users, edit profiles, reset passwords, and remove accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadUsers}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            title="Refresh users"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create User</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Total Accounts</span>
          <span className="text-lg sm:text-2xl font-bold text-slate-800 mt-1 block">{users.length}</span>
        </div>
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Normal Users</span>
          <span className="text-lg sm:text-2xl font-bold text-emerald-700 mt-1 block">{normalCount}</span>
        </div>
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block">Admin Accounts</span>
          <span className="text-lg sm:text-2xl font-bold text-indigo-700 mt-1 block">{adminCount}</span>
        </div>
      </div>

      {/* Search + Users List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm sm:text-base">
              All Accounts ({filteredUsers.length})
            </h3>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, email, username..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="p-10 text-center text-xs text-slate-400">Loading accounts...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">No matching user accounts found.</div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="block md:hidden divide-y divide-slate-100">
              {filteredUsers.map((u) => {
                const isSelf = Number(u.id) === Number(currentUser?.id);
                const isAdminRole = u.role === 'admin';
                return (
                  <div key={u.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isAdminRole ? 'bg-indigo-600 text-white' : 'bg-emerald-50 text-emerald-700'}`}>
                          {isAdminRole ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-800 text-sm truncate">
                            {u.name} {isSelf && <span className="text-[10px] text-indigo-600 font-semibold">(You)</span>}
                          </div>
                          <div className="text-xs text-slate-500 truncate">{u.email}</div>
                          {u.username && <div className="text-[10px] text-slate-400">@{u.username}</div>}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase flex-shrink-0 ${
                          isAdminRole ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Members</span>
                        <span className="font-bold text-slate-700">{u.member_count}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Expenses</span>
                        <span className="font-bold text-slate-700">{u.expense_count}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Last Sign-In</span>
                        <span className="font-semibold text-slate-600">{formatShortDate(u.last_login_at)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditModal(u)}
                        className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Manage</span>
                      </button>
                      <button
                        onClick={() => openResetModal(u)}
                        className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-xl transition"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Reset PW</span>
                      </button>
                      {!isAdminRole && (
                        <button
                          onClick={() => setDeleteTarget(u)}
                          className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition"
                          title="Delete User"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Email / Username</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Plan</th>
                    <th className="py-3 px-4 text-center">Members</th>
                    <th className="py-3 px-4 text-center">Expenses</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4">Last Sign-In</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const isSelf = Number(u.id) === Number(currentUser?.id);
                    const isAdminRole = u.role === 'admin';
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {u.name} {isSelf && <span className="text-[10px] text-indigo-600 font-semibold">(You)</span>}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          <div className="font-medium">{u.email}</div>
                          {u.username && <div className="text-[10px] text-slate-400">@{u.username}</div>}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              isAdminRole ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isAdminRole
                                ? 'bg-indigo-50 text-indigo-700'
                                : u.plan_id === 'yearly_299'
                                ? 'bg-violet-100 text-violet-800'
                                : u.plan_id === 'yearly_199'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {isAdminRole
                              ? 'Unlimited'
                              : u.plan_id === 'yearly_299'
                              ? '₹299/yr'
                              : u.plan_id === 'yearly_199'
                              ? '₹199/yr'
                              : 'Free (10)'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-semibold text-slate-700">{u.member_count}</td>
                        <td className="py-3.5 px-4 text-center font-semibold text-slate-700">{u.expense_count}</td>
                        <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">{formatShortDate(u.created_at)}</td>
                        <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">{formatShortDate(u.last_login_at)}</td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => openEditModal(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition"
                              title="Manage User"
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>Manage</span>
                            </button>
                            <button
                              onClick={() => openResetModal(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg transition"
                              title="Reset Password"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>Reset PW</span>
                            </button>
                            {!isAdminRole && (
                              <button
                                onClick={() => setDeleteTarget(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition"
                                title="Delete User"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Create User Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="font-bold text-slate-800 text-base mb-1">Create New User Account</h3>
            <p className="text-xs text-slate-500 mb-4">
              New accounts start with an isolated empty workspace.
            </p>

            <form onSubmit={handleCreateUser} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Rahul"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Username (Opt.)</label>
                  <input
                    type="text"
                    value={createUsername}
                    onChange={(e) => setCreateUsername(e.target.value)}
                    placeholder="rahul"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Account Role</label>
                  <select
                    value={createRole}
                    onChange={(e) => setCreateRole(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                  >
                    <option value="user">Normal User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password * (min 6 chars)</label>
                <div className="relative">
                  <input
                    type={showCreatePw ? 'text' : 'password'}
                    required
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePw(!showCreatePw)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                  >
                    {showCreatePw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Starter Member PIN</label>
                <input
                  type="text"
                  maxLength={16}
                  value={createPin}
                  onChange={(e) => setCreatePin(e.target.value)}
                  placeholder="1234"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex-1 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition disabled:opacity-50"
                >
                  {isCreating ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage / Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="font-bold text-slate-800 text-base mb-1">Manage User</h3>
            <p className="text-xs text-slate-500 mb-4">Editing account #{editingUser.id}</p>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Role</label>
                <select
                  value={editRole}
                  disabled={Number(editingUser.id) === Number(currentUser?.id)}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium disabled:opacity-60"
                >
                  <option value="user">Normal User</option>
                  <option value="admin">Admin</option>
                </select>
                {Number(editingUser.id) === Number(currentUser?.id) && (
                  <p className="text-[10px] text-slate-400 mt-1">You cannot change your own role.</p>
                )}
              </div>

              {editRole !== 'admin' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Yearly Subscription Plan</label>
                  <select
                    value={editPlanId}
                    onChange={(e) => setEditPlanId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                  >
                    <option value="free">Free Starter (10 transactions)</option>
                    <option value="yearly_199">Standard Yearly — ₹199 (200 tx, 50 receipts)</option>
                    <option value="yearly_299">Pro Yearly — ₹299 (400 tx, 100 photos)</option>
                  </select>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="flex-1 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition disabled:opacity-50"
                >
                  {isSavingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="font-bold text-slate-800 text-base mb-1">Reset User Password</h3>
            <p className="text-xs text-slate-500 mb-4">
              Set a new password for <strong>{resetUser.name}</strong> ({resetUser.email})
            </p>

            <form onSubmit={handleResetPassword} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Password * (min 6 chars)</label>
                <div className="relative">
                  <input
                    type={showResetPw ? 'text' : 'password'}
                    required
                    autoFocus
                    value={resetPw}
                    onChange={(e) => setResetPw(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full px-3 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPw(!showResetPw)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                  >
                    {showResetPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password *</label>
                <input
                  type={showResetPw ? 'text' : 'password'}
                  required
                  value={resetConfirmPw}
                  onChange={(e) => setResetConfirmPw(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetUser(null)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResettingPw}
                  className="flex-1 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition disabled:opacity-50"
                >
                  {isResettingPw ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in no-print">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-rose-100">
            <div className="flex items-center gap-2 text-rose-700 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-bold text-base">Delete User Account</h3>
            </div>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Are you sure you want to permanently delete <strong>{deleteTarget.name}</strong> ({deleteTarget.email}) and all of their isolated members, expenses, and settlements? Your Admin data will not be affected.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
