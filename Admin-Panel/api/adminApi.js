import { adminRequest, getAdminToken } from './client';

export const adminApi = {
  // Auth
  login: (email, password) =>
    adminRequest('/admin/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  verifyOtp: (email, otp) =>
    adminRequest('/admin/auth/verify-otp', { method: 'POST', body: JSON.stringify({ email, otp }) }),
  forgotPassword: (email) =>
    adminRequest('/admin/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (payload) =>
    adminRequest('/admin/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => adminRequest('/admin/me'),
  getIntegrations: () => adminRequest('/admin/integrations'),

  // Dashboard
  getDashboard: () => adminRequest('/admin/dashboard'),

  // Orders
  listOrders: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return adminRequest(`/admin/orders${qs ? `?${qs}` : ''}`);
  },
  getOrderDetails: (id) => adminRequest(`/admin/orders/${id}`),
  updateOrderStatus: (id, status, note) =>
    adminRequest(`/admin/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) }),
  assignDriver: (id, driverId) =>
    adminRequest(`/admin/orders/${id}/assign-driver`, { method: 'POST', body: JSON.stringify({ driverId }) }),
  processRefund: (id, amount, reason) =>
    adminRequest(`/admin/orders/${id}/refund`, { method: 'POST', body: JSON.stringify({ amount, reason }) }),

  // Drivers & KYC
  listDrivers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return adminRequest(`/admin/drivers${qs ? `?${qs}` : ''}`);
  },
  getDriverDetails: (id) => adminRequest(`/admin/drivers/${id}`),
  reviewDriverKyc: (id, payload) =>
    adminRequest(`/admin/drivers/${id}/kyc/review`, { method: 'POST', body: JSON.stringify(payload) }),
  toggleDriverAccount: (id, active) =>
    adminRequest(`/admin/drivers/${id}/account`, { method: 'PATCH', body: JSON.stringify({ active }) }),
  fetchProtectedDocBlobUrl: async (driverId, docType) => {
    const res = await fetch(`/api/admin/drivers/${driverId}/kyc/documents/${docType}/file`, {
      headers: { Authorization: `Bearer ${getAdminToken()}` },
    });
    if (!res.ok) throw new Error('Document image not found.');
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },

  // Restaurants & Menus
  listRestaurants: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return adminRequest(`/admin/restaurants${qs ? `?${qs}` : ''}`);
  },
  createRestaurant: (payload) =>
    adminRequest('/admin/restaurants', { method: 'POST', body: JSON.stringify(payload) }),
  updateRestaurant: (id, payload) =>
    adminRequest(`/admin/restaurants/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateRestaurantApproval: (id, approval_status) =>
    adminRequest(`/admin/restaurants/${id}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ approval_status }),
    }),
  listMenuItems: (restaurantId) =>
    adminRequest(`/admin/food-items${restaurantId ? `?restaurantId=${restaurantId}` : ''}`),
  createMenuItem: (payload) =>
    adminRequest('/admin/food-items', { method: 'POST', body: JSON.stringify(payload) }),
  updateMenuItem: (id, payload) =>
    adminRequest(`/admin/food-items/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  publishMenuItem: (id, payload) =>
    adminRequest(`/admin/food-items/${id}/publish`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteMenuItem: (id) => adminRequest(`/admin/food-items/${id}`, { method: 'DELETE' }),
  uploadFoodImage: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return adminRequest('/admin/upload/food-image', { method: 'POST', body: fd });
  },
  listCategories: () => adminRequest('/admin/categories'),
  createCategory: (payload) =>
    adminRequest('/admin/categories', { method: 'POST', body: JSON.stringify(payload) }),

  // Customers
  listCustomers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return adminRequest(`/admin/customers${qs ? `?${qs}` : ''}`);
  },
  getCustomerDetails: (id) => adminRequest(`/admin/customers/${id}`),
  toggleCustomerBlock: (id, is_blocked, reason) =>
    adminRequest(`/admin/customers/${id}/block`, { method: 'PATCH', body: JSON.stringify({ is_blocked, reason }) }),

  // Finance & Live Map
  getFinance: () => adminRequest('/admin/finance'),
  createRestaurantPayout: (payload) =>
    adminRequest('/admin/finance/restaurant-payout', { method: 'POST', body: JSON.stringify(payload) }),
  getLiveMap: () => adminRequest('/admin/live-map'),

  // Promotions
  listPromotions: () => adminRequest('/admin/promotions'),
  createCoupon: (payload) => adminRequest('/admin/coupons', { method: 'POST', body: JSON.stringify(payload) }),
  toggleCoupon: (id, is_active) =>
    adminRequest(`/admin/coupons/${id}`, { method: 'PATCH', body: JSON.stringify({ is_active }) }),
  deleteCoupon: (id) => adminRequest(`/admin/coupons/${id}`, { method: 'DELETE' }),
  listIncentives: () => adminRequest('/admin/incentives'),
  createIncentive: (payload) => adminRequest('/admin/incentives', { method: 'POST', body: JSON.stringify(payload) }),
  toggleIncentive: (id, is_active) =>
    adminRequest(`/admin/incentives/${id}`, { method: 'PATCH', body: JSON.stringify({ is_active }) }),
  createBanner: (payload) => adminRequest('/admin/banners', { method: 'POST', body: JSON.stringify(payload) }),
  deleteBanner: (id) => adminRequest(`/admin/banners/${id}`, { method: 'DELETE' }),

  // Support & Notifications
  listSupport: () => adminRequest('/admin/support'),
  replySupportTicket: (source, id, reply, status) =>
    adminRequest(`/admin/support/${source}/${id}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply, status }),
    }),
  listBroadcasts: () => adminRequest('/admin/notifications'),
  sendBroadcast: (payload) =>
    adminRequest('/admin/notifications/broadcast', { method: 'POST', body: JSON.stringify(payload) }),

  // Reports & Settings & RBAC
  getReports: () => adminRequest('/admin/reports'),
  getSettings: () => adminRequest('/admin/settings'),
  updateSettings: (payload) => adminRequest('/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  listStaff: () => adminRequest('/admin/staff'),
  createStaff: (payload) => adminRequest('/admin/staff', { method: 'POST', body: JSON.stringify(payload) }),
  toggleStaffActive: (id, is_active) =>
    adminRequest(`/admin/staff/${id}`, { method: 'PATCH', body: JSON.stringify({ is_active }) }),
  listAuditLogs: () => adminRequest('/admin/audit-logs'),
};

