const express = require('express');
const multer = require('multer');
const router = express.Router();
const driverController = require('../controllers/driverController');
const { authenticateDriver } = require('../middleware/driverAuth');
const { authLimiter } = require('../middleware/rateLimiter');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
});

// Auth & Registration
router.get('/auth/capabilities', driverController.getAuthCapabilities);
router.post('/register', authLimiter, driverController.registerDriver);
router.post('/auth/login', authLimiter, driverController.loginDriver);
router.post('/auth/send-otp', authLimiter, driverController.sendOtp);
router.post('/auth/verify-otp', authLimiter, driverController.verifyOtp);

// Protected driver routes
router.use(authenticateDriver);

router.get('/me', driverController.getMe);
router.get('/account/check', driverController.getMe);
router.get('/profile', driverController.getMe);
router.put('/profile', driverController.updateProfile);
router.put('/vehicle', driverController.updateVehicle);

// KYC & Protected Documents
router.get('/kyc', driverController.getKyc);
router.get('/kyc/status', driverController.getKyc);
router.post('/kyc/digilocker/authorize', driverController.initDigiLocker);
router.post('/kyc/digilocker/callback', driverController.completeDigiLocker);
router.post('/kyc/pan/verify', driverController.verifyPan);
router.post('/kyc/documents', upload.single('file'), driverController.uploadKycDocument);
router.get('/kyc/documents/:docType/file', driverController.getProtectedDocumentFile);
router.post('/kyc/bank', driverController.saveBankAccount);
router.get('/bank-details', driverController.getKyc);
router.put('/bank-details', driverController.saveBankAccount);
router.post('/kyc/submit', driverController.submitKyc);
router.patch('/kyc/resubmit', driverController.submitKyc);
router.post('/kyc/bypass', driverController.bypassKyc);

// Availability, Dashboard & Live GPS
router.post('/availability', driverController.toggleOnline);
router.post('/online/enable', (req, res, next) => { req.body.is_online = true; next(); }, driverController.toggleOnline);
router.post('/online/disable', (req, res, next) => { req.body.is_online = false; next(); }, driverController.toggleOnline);
router.get('/dashboard', driverController.getDashboard);
router.post('/location', driverController.updateLocation);
router.get('/location/status', driverController.getMe);

// Orders & Live Delivery
router.get('/orders', driverController.listAvailableOrders);
router.get('/orders/available', driverController.listAvailableOrders);
router.get('/orders/history', driverController.getDeliveryHistory);
router.get('/earnings/today', driverController.getEarnings);
router.get('/earnings/daily', driverController.getEarnings);
router.get('/earnings/weekly', driverController.getEarnings);
router.get('/earnings/monthly', driverController.getEarnings);
router.get('/earnings/history', driverController.getEarnings);
router.get('/orders/:id', driverController.getOrderDetails);
router.post('/orders/:id/accept', driverController.acceptOrder);
router.post('/orders/:id/reject', driverController.rejectOrder);
router.post('/orders/:id/pickup', driverController.confirmPickup);
router.post('/orders/:id/deliver', driverController.completeDelivery);
router.post('/orders/:id/complete', driverController.completeDelivery);

// Earnings, Payouts & Incentives
router.get('/earnings', driverController.getEarnings);
router.get('/payouts', driverController.getPayouts);
router.post('/payouts/withdraw', driverController.requestWithdrawal);
router.get('/incentives', driverController.getIncentives);

// Notifications, Support & Settings
router.get('/notifications', driverController.listNotifications);
router.patch('/notifications/:id/read', driverController.markNotificationRead);
router.post('/notifications/read-all', driverController.markAllNotificationsRead);

router.get('/support/tickets', driverController.listSupportTickets);
router.post('/support/tickets', driverController.createSupportTicket);

router.get('/settings', driverController.getSettings);
router.put('/settings', driverController.updateSettings);

module.exports = router;
