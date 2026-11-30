const ENV_BASE = import.meta.env.VITE_API_BASE_URL?.trim();
export const BASE_URL = ENV_BASE ? ENV_BASE.replace(/\/+$/, '') : '/api';

const TOKEN_STORAGE_KEY = 'ms_auth_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function buildHeaders(extraHeaders = {}, includeJsonContentType = true) {
  const headers = { ...extraHeaders };
  if (includeJsonContentType && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAuthToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const config = {
    credentials: 'include',
    ...options,
    headers: buildHeaders(options.headers || {}, true)
  };

  const response = await fetch(url, config);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.error || response.statusText || 'Request failed';
    const err = new Error(errorMsg);
    err.status = response.status;
    if (data.code) err.code = data.code;
    if (data.limitType) err.limitType = data.limitType;
    if (data.planStatus) err.planStatus = data.planStatus;
    throw err;
  }

  return data;
}

export async function fetchAuthorizedBlob(endpoint) {
  const url = `${BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    credentials: 'include',
    headers: buildHeaders({}, false)
  });
  if (!response.ok) {
    throw new Error(response.statusText || 'Download failed');
  }
  return response.blob();
}

export const api = {
  // Authentication & Accounts
  getAuthStatus: () => request('/auth/status'),
  setupAdmin: async (payload) => {
    const res = await request('/auth/setup-admin', { method: 'POST', body: JSON.stringify(payload) });
    if (res.token) setAuthToken(res.token);
    return res;
  },
  register: async (payload) => {
    const res = await request('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    if (res.token) setAuthToken(res.token);
    return res;
  },
  login: async (payload) => {
    const res = await request('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
    if (res.token) setAuthToken(res.token);
    return res;
  },
  logout: async () => {
    try {
      return await request('/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken('');
    }
  },
  getMe: () => request('/auth/me'),
  updateMe: (payload) => request('/auth/me', { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMe: async (password) => {
    const res = await request('/auth/me', { method: 'DELETE', body: JSON.stringify({ password }) });
    setAuthToken('');
    return res;
  },
  getUsers: () => request('/auth/users'),
  createUser: (payload) => request('/auth/users', { method: 'POST', body: JSON.stringify(payload) }),
  updateUser: (id, payload) => request(`/auth/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  resetUserPassword: (id, newPassword) => request(`/auth/users/${id}/password`, { method: 'PUT', body: JSON.stringify({ newPassword }) }),
  updateUserPlan: (id, planId) => request(`/auth/users/${id}/plan`, { method: 'PUT', body: JSON.stringify({ planId }) }),
  deleteUser: (id) => request(`/auth/users/${id}`, { method: 'DELETE' }),

  // Payments & Plans (Razorpay)
  getPaymentStatus: () => request('/payments/status'),
  getRazorpayConfig: () => request('/payments/config'),
  saveRazorpayConfig: (payload) => request('/payments/config', { method: 'PUT', body: JSON.stringify(payload) }),
  createRazorpayOrder: (planId) => request('/payments/create-order', { method: 'POST', body: JSON.stringify({ planId }) }),
  verifyRazorpayPayment: (payload) => request('/payments/verify', { method: 'POST', body: JSON.stringify(payload) }),

  // Members
  getMembers: () => request('/members'),
  createMember: (payload) => request('/members', { method: 'POST', body: JSON.stringify(payload) }),
  updateMember: (id, payload) => request(`/members/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateMemberPin: (id, payload) => request(`/members/${id}/pin`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMember: (id) => request(`/members/${id}`, { method: 'DELETE' }),
  verifyPin: (memberId, pin) => request('/members/verify-pin', { method: 'POST', body: JSON.stringify({ memberId, pin }) }),

  // Expenses
  getExpenses: (params = {}) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        query.append(key, value);
      }
    }
    const qStr = query.toString();
    return request(`/expenses${qStr ? `?${qStr}` : ''}`);
  },
  getExpense: (id) => request(`/expenses/${id}`),
  getReceiptUrl: (id, download = false) => `${BASE_URL}/expenses/${id}/receipt${download ? '?download=1' : ''}`,
  createExpense: (payload) => request('/expenses', { method: 'POST', body: JSON.stringify(payload) }),
  updateExpense: (id, payload) => request(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteExpense: (id, payload) => request(`/expenses/${id}`, { method: 'DELETE', body: JSON.stringify(payload) }),
  deleteAllExpenses: (payload) => request('/expenses/all', { method: 'DELETE', body: JSON.stringify(payload) }),
  importExpenses: (payload) => request('/expenses/import', { method: 'POST', body: JSON.stringify(payload) }),

  // Settlements
  getSettlementSummary: (month) => request(`/settlements/summary?month=${encodeURIComponent(month)}`),
  completeSettlement: (payload) => request('/settlements/complete', { method: 'POST', body: JSON.stringify(payload) }),
  reverseSettlement: (id, payload) => request(`/settlements/${id}/reverse`, { method: 'POST', body: JSON.stringify(payload) }),

  // Reports
  getMonthlyReport: (month) => request(`/reports/monthly?month=${encodeURIComponent(month)}`),
  getYearlyReport: (year) => request(`/reports/yearly?year=${encodeURIComponent(year)}`),
  getParticipationReport: (month) => request(`/reports/participation${month ? `?month=${encodeURIComponent(month)}` : ''}`),

  // System & Backup
  getSystemInfo: () => request('/system/info'),
  exportBackupUrl: `${BASE_URL}/backup/export`,
  restoreBackup: (payload) => request('/backup/restore', { method: 'POST', body: JSON.stringify(payload) })
};
