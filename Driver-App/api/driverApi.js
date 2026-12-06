import { driverRequest } from './client';

export const driverApi = {
  // Auth
  getAuthCapabilities: () => driverRequest('/driver/auth/capabilities'),
  registerWithPassword: (payload) =>
    driverRequest('/driver/register', { method: 'POST', body: JSON.stringify(payload) }),
  loginWithPassword: (payload) =>
    driverRequest('/driver/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  sendOtp: (phone) => driverRequest('/driver/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
  verifyOtp: (payload) => driverRequest('/driver/auth/verify-otp', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => driverRequest('/driver/profile'),

  // Profile & Vehicle
  updateProfile: (payload) => driverRequest('/driver/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  updateVehicle: (payload) => driverRequest('/driver/vehicle', { method: 'PUT', body: JSON.stringify(payload) }),

  // KYC
  getKyc: () => driverRequest('/driver/kyc'),
  initDigiLocker: (payload) =>
    driverRequest('/driver/kyc/digilocker/authorize', { method: 'POST', body: JSON.stringify(payload) }),
  completeDigiLocker: (payload) =>
    driverRequest('/driver/kyc/digilocker/callback', { method: 'POST', body: JSON.stringify(payload) }),
  verifyPan: (payload) =>
    driverRequest('/driver/kyc/pan/verify', { method: 'POST', body: JSON.stringify(payload) }),
  uploadDocument: (payload) => driverRequest('/driver/kyc/documents', { method: 'POST', body: JSON.stringify(payload) }),
  saveBankAccount: (payload) => driverRequest('/driver/kyc/bank', { method: 'POST', body: JSON.stringify(payload) }),
  submitKyc: () => driverRequest('/driver/kyc/submit', { method: 'POST' }),
  bypassKyc: () => driverRequest('/driver/kyc/bypass', { method: 'POST' }),

  // Availability & Dashboard
  toggleOnline: (is_online, location = null) =>
    driverRequest('/driver/availability', {
      method: 'POST',
      body: JSON.stringify({
        is_online,
        ...(location ? { lat: location.lat, lng: location.lng, accuracy: location.accuracy, timestamp: location.timestamp } : {}),
      }),
    }),
  getDashboard: () => driverRequest('/driver/dashboard'),
  updateLocation: (payload) =>
    driverRequest('/driver/location', { method: 'POST', body: JSON.stringify(payload) }),

  // Orders & Delivery Lifecycle
  getAvailableOrders: () => driverRequest('/driver/orders'),
  getOrderDetails: (id) => driverRequest(`/driver/orders/${id}`),
  acceptOrder: (id) => driverRequest(`/driver/orders/${id}/accept`, { method: 'POST' }),
  rejectOrder: (id) => driverRequest(`/driver/orders/${id}/reject`, { method: 'POST' }),
  confirmPickup: (id) => driverRequest(`/driver/orders/${id}/pickup`, { method: 'POST' }),
  completeDelivery: (id, otp) =>
    driverRequest(`/driver/orders/${id}/deliver`, { method: 'POST', body: JSON.stringify({ otp }) }),
  getDeliveryHistory: () => driverRequest('/driver/orders/history'),

  // Earnings, Payouts, Incentives
  getEarnings: (period = 'daily') => driverRequest(`/driver/earnings?period=${encodeURIComponent(period)}`),
  getPayouts: () => driverRequest('/driver/payouts'),
  requestWithdrawal: () => driverRequest('/driver/payouts/withdraw', { method: 'POST' }),
  getIncentives: () => driverRequest('/driver/incentives'),

  // Notifications, Support, Settings
  getNotifications: () => driverRequest('/driver/notifications'),
  markNotificationRead: (id) => driverRequest(`/driver/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => driverRequest('/driver/notifications/read-all', { method: 'POST' }),
  getSupportTickets: () => driverRequest('/driver/support/tickets'),
  createSupportTicket: (payload) =>
    driverRequest('/driver/support/tickets', { method: 'POST', body: JSON.stringify(payload) }),
  getSettings: () => driverRequest('/driver/settings'),
  updateSettings: (payload) => driverRequest('/driver/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};
