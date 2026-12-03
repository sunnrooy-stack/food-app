const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getDeviceId() {
  let id = localStorage.getItem('cb_device_id');
  if (!id) {
    id = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `web_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('cb_device_id', id);
  }
  return id;
}

export function getStoredToken() {
  return localStorage.getItem('cb_auth_token') || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('cb_auth_token', token);
  } else {
    localStorage.removeItem('cb_auth_token');
  }
}

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest(path, options = {}) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError('You are offline. Check your internet connection and retry.', 0, { offline: true });
  }

  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    'x-device-id': getDeviceId(),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch (err) {
    throw new ApiError(
      navigator.onLine
        ? 'Unable to reach CrimsonBite server. Please try again.'
        : 'You appear to be offline. Check your internet connection.',
      0,
      { offline: !navigator.onLine }
    );
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 401 && data?.code === 'SESSION_INVALIDATED') {
      setStoredToken('');
      window.dispatchEvent(new CustomEvent('cb:session-invalidated', { detail: { message: data.message } }));
    }
    const message = data?.message || `Request failed (${res.status})`;
    throw new ApiError(message, res.status, data);
  }

  return data;
}

export const api = {
  // Auth
  getAuthCapabilities: () => apiRequest('/auth/capabilities'),
  registerWithPassword: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  loginWithPassword: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  sendOtp: (phone) => apiRequest('/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
  verifyOtp: (phone, otp) => apiRequest('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ phone, otp }) }),
  getMe: () => apiRequest('/customer/profile'),
  updateProfile: (payload) => apiRequest('/customer/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  // Catalog
  getHomeFeed: () => apiRequest('/public/home'),
  getCategories: () => apiRequest('/public/categories'),
  getFoodItems: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const query = qs.toString();
    return apiRequest(`/public/food-items${query ? `?${query}` : ''}`);
  },
  getIntegrations: () => apiRequest('/public/integrations'),
  getRestaurants: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const query = qs.toString();
    return apiRequest(`/catalog/restaurants${query ? `?${query}` : ''}`);
  },
  getRestaurantById: (id) => apiRequest(`/catalog/restaurants/${id}`),
  getFoodItemById: (id) => apiRequest(`/catalog/items/${id}`),
  searchCatalog: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return apiRequest(`/catalog/search?${qs.toString()}`);
  },

  // Cart
  getCart: () => apiRequest('/cart'),
  addToCart: (payload) => apiRequest('/cart/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateCartItem: (id, quantity) => apiRequest(`/cart/items/${id}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
  removeCartItem: (id) => apiRequest(`/cart/items/${id}`, { method: 'DELETE' }),
  clearCart: () => apiRequest('/cart', { method: 'DELETE' }),

  // Addresses
  listAddresses: () => apiRequest('/customer/addresses'),
  createAddress: (payload) => apiRequest('/customer/addresses', { method: 'POST', body: JSON.stringify(payload) }),
  updateAddress: (id, payload) => apiRequest(`/customer/addresses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  setDefaultAddress: (id) => apiRequest(`/customer/addresses/${id}/default`, { method: 'PATCH' }),
  deleteAddress: (id) => apiRequest(`/customer/addresses/${id}`, { method: 'DELETE' }),

  // Coupons
  listCoupons: () => apiRequest('/coupons'),
  validateCoupon: (code) => apiRequest('/coupons/validate', { method: 'POST', body: JSON.stringify({ code }) }),

  // Payments
  getPaymentConfig: () => apiRequest('/payments/config'),
  createRazorpayOrder: (couponCode) =>
    apiRequest('/payments/create-razorpay-order', { method: 'POST', body: JSON.stringify({ couponCode }) }),
  verifyRazorpayPayment: (payload) =>
    apiRequest('/payments/verify-razorpay', { method: 'POST', body: JSON.stringify(payload) }),
  verifyUpiId: (upiId) => apiRequest('/payments/verify-upi', { method: 'POST', body: JSON.stringify({ upiId }) }),

  // Orders
  placeOrder: (payload) => apiRequest('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  listOrders: () => apiRequest('/orders'),
  getOrderById: (id) => apiRequest(`/orders/${id}`),
  rateOrder: (id, rating) => apiRequest(`/orders/${id}/rate`, { method: 'POST', body: JSON.stringify({ rating }) }),
  reorder: (id) => apiRequest(`/orders/${id}/reorder`, { method: 'POST' }),

  // Notifications
  listNotifications: () => apiRequest('/notifications'),
  markNotificationRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => apiRequest('/notifications/read-all', { method: 'POST' }),

  // Support
  listTickets: () => apiRequest('/support/tickets'),
  createTicket: (payload) => apiRequest('/support/tickets', { method: 'POST', body: JSON.stringify(payload) }),
};

