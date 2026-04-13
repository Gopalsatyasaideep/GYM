import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: Attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gbg_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: Handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && error.response?.data?.code === 'TOKEN_EXPIRED' && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('gbg_refresh_token');
        const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
        localStorage.setItem('gbg_token', data.data.accessToken);
        localStorage.setItem('gbg_refresh_token', data.data.refreshToken);
        originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('gbg_token');
        localStorage.removeItem('gbg_refresh_token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  verifyOtp: (data) => api.post('/auth/verify-otp', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  verifyResetOtp: (data) => api.post('/auth/verify-reset-otp', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/password', data),
  createStaff: (data) => api.post('/auth/create-staff', data),
  getStaff: () => api.get('/auth/staff'),
};

// Member APIs
export const memberAPI = {
  list: (params) => api.get('/members', { params }),
  getStats: () => api.get('/members/stats'),
  getById: (id) => api.get(`/members/${id}`),
  create: (data) => api.post('/members', data),
  update: (id, data) => api.put(`/members/${id}`, data),
  freeze: (id, data) => api.put(`/members/${id}/freeze`, data),
  unfreeze: (id) => api.put(`/members/${id}/unfreeze`),
  delete: (id) => api.delete(`/members/${id}`),
};

// Subscription APIs
export const subscriptionAPI = {
  getPlans: () => api.get('/subscriptions/plans'),
  getPlan: (id) => api.get(`/subscriptions/plans/${id}`),
  createPlan: (data) => api.post('/subscriptions/plans', data),
  updatePlan: (id, data) => api.put(`/subscriptions/plans/${id}`, data),
  deletePlan: (id) => api.delete(`/subscriptions/plans/${id}`),
  assignPlan: (data) => api.post('/subscriptions/assign', data),
  upgrade: (data) => api.post('/subscriptions/upgrade', data),
  downgrade: (data) => api.post('/subscriptions/downgrade', data),
  schedulePlanChange: (data) => api.post('/subscriptions/schedule-change', data),
  cancelScheduledChange: () => api.delete('/subscriptions/cancel-scheduled-change'),
  prorationPreview: (data) => api.post('/subscriptions/proration-preview', data),
  renew: (data) => api.post('/subscriptions/renew', data),
};

// Payment APIs
export const paymentAPI = {
  list: (params) => api.get('/payments', { params }),
  getRevenue: () => api.get('/payments/revenue'),
  create: (data) => api.post('/payments', data),
  simulateFailure: (data) => api.post('/payments/simulate-failure', data),
  getInvoice: (id) => api.get(`/payments/${id}/invoice`),
};

// Class APIs
export const classAPI = {
  list: (params) => api.get('/classes', { params }),
  getById: (id) => api.get(`/classes/${id}`),
  create: (data) => api.post('/classes', data),
  update: (id, data) => api.put(`/classes/${id}`, data),
  delete: (id) => api.delete(`/classes/${id}`),
};

// Booking APIs
export const bookingAPI = {
  list: (params) => api.get('/bookings', { params }),
  create: (data) => api.post('/bookings', data),
  cancel: (id, data) => api.put(`/bookings/${id}/cancel`, data),
};

// Check-in APIs
export const checkinAPI = {
  list: (params) => api.get('/checkins', { params }),
  checkin: (data) => api.post('/checkins', data),
  checkIn: (data) => api.post('/checkins', data),
  checkout: (checkinId) => api.post('/checkins/checkout', { checkinId }),
  checkOut: (data) => api.post('/checkins/checkout', data),
  getActive: () => api.get('/checkins/active'),
};

// Dashboard APIs
export const dashboardAPI = {
  getAdmin: () => api.get('/dashboard/admin'),
  getMember: () => api.get('/dashboard/member'),
  search: (q) => api.get('/dashboard/search', { params: { q } }),
};

// Support APIs
export const supportAPI = {
  create: (data) => api.post('/support', data),
  getMyTickets: () => api.get('/support/my'),
  getAll: (params) => api.get('/support', { params }),
  getById: (id) => api.get(`/support/${id}`),
  update: (id, data) => api.put(`/support/${id}`, data),
  getStats: () => api.get('/support/stats/overview'),
};

export const bannerAPI = {
  getActive: (audience) => api.get('/banners', { params: audience ? { audience } : {} }),
  getAll: () => api.get('/banners/all'),
  getAnalytics: () => api.get('/banners/analytics'),
  create: (data) => api.post('/banners', data),
  update: (id, data) => api.put(`/banners/${id}`, data),
  delete: (id) => api.delete(`/banners/${id}`),
  toggle: (id) => api.put(`/banners/${id}/toggle`),
  pin: (id) => api.put(`/banners/${id}/pin`),
  duplicate: (id) => api.post(`/banners/${id}/duplicate`),
  trackClick: (id) => api.post(`/banners/${id}/click`),
  reorder: (orders) => api.put('/banners/reorder/positions', { orders }),
  uploadImage: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return api.post('/banners/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

export default api;
