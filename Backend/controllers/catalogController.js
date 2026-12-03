const CatalogModel = require('../models/catalogModel');
const CouponModel = require('../models/couponModel');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const integrations = require('../services/integrationsService');

exports.getHomeFeed = asyncHandler(async (req, res) => {
  const [
    categories,
    banners,
    popularRestaurants,
    allRestaurants,
    recommendedFood,
    bestsellers,
    specialOffers,
    recentlyOrdered,
  ] = await Promise.all([
    CatalogModel.getCategories(),
    CatalogModel.getBanners(),
    CatalogModel.listRestaurants({ popularOnly: true }),
    CatalogModel.listRestaurants({}),
    CatalogModel.getRecommendedItems(12),
    CatalogModel.getBestsellers(12),
    CouponModel.listActive(),
    req.user ? CatalogModel.getRecentlyOrderedItems(req.user.id, 6) : Promise.resolve([]),
  ]);

  res.json({
    success: true,
    data: {
      banners,
      categories,
      popularRestaurants,
      allRestaurants,
      recommendedFood,
      bestsellers,
      specialOffers,
      recentlyOrdered,
    },
  });
});

exports.getCategories = asyncHandler(async (_req, res) => {
  const categories = await CatalogModel.getCategories();
  res.json({ success: true, categories });
});

exports.getRestaurants = asyncHandler(async (req, res) => {
  const { category, q, vegOnly, minRating, maxDeliveryTime, sort, popularOnly } = req.query;
  const restaurants = await CatalogModel.listRestaurants({
    category,
    q,
    vegOnly,
    minRating,
    maxDeliveryTime,
    sort,
    popularOnly,
  });
  res.json({ success: true, restaurants });
});

exports.getRestaurantById = asyncHandler(async (req, res) => {
  const data = await CatalogModel.getRestaurantById(Number(req.params.id));
  if (!data) {
    throw new AppError('Restaurant not found.', 404);
  }
  const coupons = await CouponModel.listActive();
  res.json({
    success: true,
    restaurant: data.restaurant,
    items: data.items,
    coupons,
  });
});

exports.getFoodItemById = asyncHandler(async (req, res) => {
  const item = await CatalogModel.getFoodItemById(Number(req.params.id));
  if (!item) {
    throw new AppError('Food item not found.', 404);
  }
  res.json({ success: true, item });
});

exports.getFoodItems = asyncHandler(async (req, res) => {
  const { restaurantId, category, q, vegOnly, sort, limit } = req.query;
  const items = await CatalogModel.listPublicFoodItems({ restaurantId, category, q, vegOnly, sort, limit });
  res.json({ success: true, items, foodItems: items });
});

exports.searchCatalog = asyncHandler(async (req, res) => {
  const { q, category, vegOnly, minRating, sort } = req.query;
  const [dishes, restaurants] = await Promise.all([
    CatalogModel.searchDishes({ q, category, vegOnly, minRating, sort }),
    CatalogModel.listRestaurants({ q, category, vegOnly, minRating, sort }),
  ]);
  res.json({
    success: true,
    dishes,
    restaurants,
  });
});

exports.getPublicIntegrations = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    integrations: integrations.getIntegrationsStatus(),
  });
});
