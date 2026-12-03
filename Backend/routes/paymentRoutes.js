const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticateToken } = require('../middleware/auth');

router.get('/config', paymentController.getPublicConfig);
router.post('/create-razorpay-order', authenticateToken, paymentController.createRazorpayOrder);
router.post('/verify-razorpay', authenticateToken, paymentController.verifyRazorpayPayment);
router.post('/verify-upi', authenticateToken, paymentController.verifyUpiId);

module.exports = router;

