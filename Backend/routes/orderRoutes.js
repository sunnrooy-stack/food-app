const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);
router.get('/', orderController.listOrders);
router.post('/', orderController.placeOrder);
router.get('/:id', orderController.getOrderById);
router.post('/:id/rate', orderController.rateOrder);
router.post('/:id/reorder', orderController.reorder);

module.exports = router;

