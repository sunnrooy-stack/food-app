const express = require('express');
const router = express.Router();
const couponController = require('../controllers/couponController');
const { authenticateToken } = require('../middleware/auth');

router.get('/', couponController.listCoupons);
router.post('/validate', authenticateToken, couponController.validateCoupon);

module.exports = router;

