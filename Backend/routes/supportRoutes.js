const express = require('express');
const router = express.Router();
const supportController = require('../controllers/supportController');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);
router.get('/tickets', supportController.listTickets);
router.post('/tickets', supportController.createTicket);

module.exports = router;

