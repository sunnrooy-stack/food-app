const express = require('express');
const router = express.Router();
const catalogController = require('../controllers/catalogController');
const { optionalAuth } = require('../middleware/auth');

router.get('/home', optionalAuth, catalogController.getHomeFeed);
router.get('/categories', catalogController.getCategories);
router.get('/restaurants', catalogController.getRestaurants);
router.get('/restaurants/:id', catalogController.getRestaurantById);
router.get('/items/:id', catalogController.getFoodItemById);
router.get('/food-items', catalogController.getFoodItems);
router.get('/search', catalogController.searchCatalog);
router.get('/integrations', catalogController.getPublicIntegrations);

module.exports = router;
