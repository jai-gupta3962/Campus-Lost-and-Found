import axios from 'axios';

const AUTH_BASE = import.meta.env.VITE_AUTH_API_URL || '';
const ITEM_BASE = import.meta.env.VITE_ITEM_API_URL || '';
const CLAIM_BASE = import.meta.env.VITE_CLAIM_API_URL || '';

const TOKEN_KEY = 'campusfind_token';
const USER_KEY = 'campusfind_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('data:')) {
    return imageUrl;
  }
  return ITEM_BASE ? `${ITEM_BASE}${imageUrl}` : imageUrl;
}

function createServiceClient(baseURL) {
  const instance = axios.create({
    baseURL,
    timeout: 12000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  instance.interceptors.request.use((config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error.response?.status;
      const serverMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        'Something went wrong. Please try again.';

      if (status === 401) {
        const hadToken = Boolean(getStoredToken());
        if (hadToken && !error.config?.url?.includes('/auth/login')) {
          clearStoredSession();
          window.dispatchEvent(new CustomEvent('campusfind:unauthorized'));
        }
      }

      error.userMessage = serverMessage;
      return Promise.reject(error);
    }
  );

  return instance;
}

export const authClient = createServiceClient(AUTH_BASE);
export const itemClient = createServiceClient(ITEM_BASE);
export const claimClient = createServiceClient(CLAIM_BASE);

export const authApi = {
  register: (payload) => authClient.post('/api/auth/register', payload).then((r) => r.data),
  login: (payload) => authClient.post('/api/auth/login', payload).then((r) => r.data),
  me: () => authClient.get('/api/auth/me').then((r) => r.data),
};

export const itemsApi = {
  search: (params) => itemClient.get('/api/items', { params }).then((r) => r.data),
  stats: () => itemClient.get('/api/items/stats').then((r) => r.data),
  mine: (params) => itemClient.get('/api/items/mine', { params }).then((r) => r.data),
  getById: (id) => itemClient.get(`/api/items/${id}`).then((r) => r.data),
  create: (payload) => itemClient.post('/api/items', payload).then((r) => r.data),
  update: (id, payload) => itemClient.put(`/api/items/${id}`, payload).then((r) => r.data),
  remove: (id) => itemClient.delete(`/api/items/${id}`).then((r) => r.data),
  updateStatus: (id, status) => itemClient.patch(`/api/items/${id}/status`, { status }).then((r) => r.data),
};

export const claimsApi = {
  submit: (itemId, message) => claimClient.post('/api/claims', { itemId, message }).then((r) => r.data),
  mine: () => claimClient.get('/api/claims/mine').then((r) => r.data),
  forItem: (itemId) => claimClient.get(`/api/claims/item/${itemId}`).then((r) => r.data),
  review: (id, status) => claimClient.patch(`/api/claims/${id}`, { status }).then((r) => r.data),
};

export const reportsApi = {
  create: (itemId, reason) => claimClient.post('/api/reports', { itemId, reason }).then((r) => r.data),
  list: (params) => claimClient.get('/api/reports', { params }).then((r) => r.data),
  resolve: (id, status = 'RESOLVED') => claimClient.patch(`/api/reports/${id}`, { status }).then((r) => r.data),
};

export const adminApi = {
  overview: () => claimClient.get('/api/admin/overview').then((r) => r.data),
  items: (params) => claimClient.get('/api/admin/items', { params }).then((r) => r.data),
  updateItemStatus: (id, status) =>
    claimClient.patch(`/api/admin/items/${id}/status`, { status }).then((r) => r.data),
  deleteItem: (id) => claimClient.delete(`/api/admin/items/${id}`).then((r) => r.data),
  claims: (params) => claimClient.get('/api/admin/claims', { params }).then((r) => r.data),
  reviewClaim: (id, status) => claimClient.patch(`/api/admin/claims/${id}`, { status }).then((r) => r.data),
  reports: (params) => claimClient.get('/api/admin/reports', { params }).then((r) => r.data),
  resolveReport: (id, status) => claimClient.patch(`/api/admin/reports/${id}`, { status }).then((r) => r.data),
  users: () => claimClient.get('/api/admin/users').then((r) => r.data),
  updateUserRole: (id, role) => claimClient.patch(`/api/admin/users/${id}/role`, { role }).then((r) => r.data),
};

