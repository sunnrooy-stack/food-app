const express = require('express');
const multer = require('multer');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateAdmin, requireSuperAdmin } = require('../middleware/adminAuth');
const { authLimiter, adminLimiter } = require('../middleware/rateLimiter');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
});

// Public Admin Auth
router.post('/auth/login', authLimiter, adminController.login);
router.post('/auth/verify-otp', authLimiter, adminController.verifyOtp);
router.post('/auth/forgot-password', authLimiter, adminController.forgotPassword);
router.post('/auth/reset-password', authLimiter, adminController.resetPassword);

// Protected Admin Routes
router.use(authenticateAdmin);
router.use(adminLimiter);

router.get('/me', adminController.getMe);
router.get('/integrations', adminController.getIntegrations);
router.get('/dashboard', adminController.getDashboard);
router.get('/analytics', adminController.getReports);

// Orders
router.get('/orders', adminController.listOrders);
router.get('/orders/:id', adminController.getOrderDetails);
router.patch('/orders/:id/status', adminController.updateOrderStatus);
router.post('/orders/:id/assign-driver', adminController.assignDriver);
router.post('/orders/:id/refund', adminController.processRefund);

// Drivers & Driver KYC
router.get('/drivers', adminController.listDrivers);
router.get('/drivers/:id', adminController.getDriverDetails);
router.get('/drivers/:id/earnings', adminController.getDriverDetails);
router.get('/riders', adminController.listDrivers);
router.get('/riders/earnings', adminController.listDrivers);
router.get('/riders/:id', adminController.getDriverDetails);
router.get('/riders/:id/performance', adminController.getDriverDetails);
router.get('/riders/:id/online-sessions', adminController.getDriverDetails);
router.get('/riders/:id/earnings', adminController.getDriverDetails);
router.get('/riders/:id/delivery-history', adminController.getDriverDetails);
router.get('/riders/:id/location', adminController.getLiveMap);
router.get('/live-riders', adminController.getLiveMap);
router.get('/orders/:id/delivery-timeline', adminController.getOrderDetails);
router.get('/drivers/:id/kyc/documents/:docType/file', adminController.getDriverKycDocumentFile);
router.post('/drivers/:id/kyc/review', adminController.reviewDriverKyc);
router.patch('/drivers/:id/approve', adminController.reviewDriverKyc);
router.patch('/drivers/:id/account', adminController.toggleDriverAccount);

// Restaurants & Food Products
router.get('/restaurants', adminController.listRestaurants);
router.post('/restaurants', adminController.createRestaurant);
router.put('/restaurants/:id', adminController.updateRestaurant);
router.patch('/restaurants/:id/approval', adminController.updateRestaurantApproval);
router.patch('/restaurants/:id/approve', adminController.updateRestaurantApproval);
router.get('/restaurants/:id/menu', adminController.getRestaurantMenu);

router.post('/upload/food-image', upload.single('image'), adminController.uploadFoodImage);
router.get('/menu-items', adminController.listAllMenuItems);
router.post('/menu-items', adminController.createMenuItem);
router.put('/menu-items/:id', adminController.updateMenuItem);
router.delete('/menu-items/:id', adminController.deleteMenuItem);

router.get('/food-items', adminController.listAllMenuItems);
router.post('/food-items', adminController.createMenuItem);
router.put('/food-items/:id', adminController.updateMenuItem);
router.delete('/food-items/:id', adminController.deleteMenuItem);
router.patch('/food-items/:id/publish', adminController.publishMenuItem);
router.patch('/food-items/:id/approve', adminController.publishMenuItem);

router.get('/categories', adminController.listCategories);
router.post('/categories', adminController.createCategory);

// Customers
router.get('/customers', adminController.listCustomers);
router.get('/customers/:id', adminController.getCustomerDetails);
router.patch('/customers/:id/block', adminController.toggleCustomerBlock);

// Payments, Finance & Live Map
router.get('/finance', adminController.getFinance);
router.get('/payments', adminController.getFinance);
router.post('/finance/restaurant-payout', adminController.createRestaurantPayout);
router.get('/live-map', adminController.getLiveMap);

// Offers & Promotions
router.get('/promotions', adminController.listPromotions);
router.post('/coupons', adminController.createCoupon);
router.patch('/coupons/:id', adminController.toggleCoupon);
router.delete('/coupons/:id', adminController.deleteCoupon);
router.get('/incentives', adminController.listPromotions);
router.post('/incentives', adminController.createCoupon);
router.patch('/incentives/:id', adminController.toggleCoupon);
router.post('/banners', adminController.createBanner);
router.delete('/banners/:id', adminController.deleteBanner);

// Notifications & Support
router.get('/support', adminController.listSupport);
router.post('/support/:source/:id/reply', adminController.replySupportTicket);
router.get('/notifications', adminController.listBroadcasts);
router.post('/notifications/broadcast', adminController.sendBroadcastNotification);

// Reports
router.get('/reports', adminController.getReports);

// System Settings, RBAC & Audit Logs
router.get('/settings', adminController.getSettings);
router.put('/settings', requireSuperAdmin, adminController.updateSettings);
router.get('/staff', adminController.listStaff);
router.post('/staff', requireSuperAdmin, adminController.createStaff);
router.patch('/staff/:id', requireSuperAdmin, adminController.toggleStaffActive);
router.get('/audit-logs', adminController.listAuditLogs);

module.exports = router;
