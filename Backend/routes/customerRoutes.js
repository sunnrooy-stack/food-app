const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const orderController = require('../controllers/orderController');
const cartController = require('../controllers/cartController');
const addressController = require('../controllers/addressController');
const { authenticateToken } = require('../middleware/auth');
const { orderLimiter } = require('../middleware/rateLimiter');

router.use(authenticateToken);

router.get('/profile', authController.getMe);
router.put('/profile', authController.updateProfile);
router.get('/orders', orderController.listOrders);
router.post('/orders', orderLimiter, orderController.placeOrder);
router.get('/cart', cartController.getCart);
router.post('/cart', cartController.addToCart);
router.get('/addresses', addressController.listAddresses);
router.post('/addresses', addressController.createAddress);
router.put('/addresses/:id', addressController.updateAddress);
router.delete('/addresses/:id', addressController.deleteAddress);
router.patch('/addresses/:id/default', addressController.setDefaultAddress);

module.exports = router;

