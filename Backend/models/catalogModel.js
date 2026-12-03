const { Category, Restaurant, FoodItem, Banner, OrderItem, Order } = require('./mongoSchemas');

function formatCategory(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    name: doc.name,
    slug: doc.slug,
    icon: doc.icon,
    image_url: doc.imageUrl,
    description: doc.description,
    sort_order: doc.sortOrder,
  };
}

function formatRestaurant(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    name: doc.name,
    slug: doc.slug,
    cuisine: doc.cuisine,
    description: doc.description,
    rating: Number(doc.rating || 0),
    review_count: Number(doc.reviewCount || 0),
    delivery_time_min: doc.deliveryTimeMin,
    delivery_time_max: doc.deliveryTimeMax,
    price_for_two: doc.priceForTwo,
    distance_km: doc.distanceKm,
    image_url: doc.imageUrl,
    banner_url: doc.bannerUrl,
    address: doc.address,
    city: doc.city,
    lat: doc.lat,
    lng: doc.lng,
    is_popular: Boolean(doc.isPopular),
    is_veg_only: Boolean(doc.isVegOnly),
    is_open: Boolean(doc.isOpen),
    approval_status: doc.approvalStatus,
    commission_pct: doc.commissionPct,
    opening_hours: doc.openingHours,
    offer_badge: doc.offerBadge || '',
    created_at: doc.createdAt,
  };
}

function formatFoodItem(doc, restaurantMap = {}, categoryMap = {}) {
  if (!doc) return null;
  const r = restaurantMap[doc.restaurantId] || {};
  const c = categoryMap[doc.categoryId] || {};
  return {
    id: doc.id,
    restaurant_id: doc.restaurantId,
    category_id: doc.categoryId,
    restaurant_name: r.name || '',
    category_name: c.name || '',
    category_slug: c.slug || '',
    section_name: doc.sectionName,
    name: doc.name,
    description: doc.description,
    price: Number(doc.price),
    original_price: Number(doc.originalPrice || doc.price),
    image_url: doc.imageUrl,
    storage_provider: doc.storageProvider || 'LOCAL',
    is_veg: Boolean(doc.isVeg),
    is_bestseller: Boolean(doc.isBestseller),
    is_recommended: Boolean(doc.isRecommended),
    is_featured: Boolean(doc.isFeatured),
    is_published: Boolean(doc.isPublished),
    approval_status: doc.approvalStatus || 'APPROVED',
    in_stock: Boolean(doc.inStock),
    rating: Number(doc.rating || 0),
    review_count: Number(doc.reviewCount || 0),
    prep_time_min: doc.prepTimeMin || 15,
    calories: doc.calories || 0,
    spice_level: doc.spiceLevel || '',
    customizations: Array.isArray(doc.customizations) ? doc.customizations : [],
    created_at: doc.createdAt,
  };
}

async function getLookupMaps() {
  const [restaurants, categories] = await Promise.all([
    Restaurant.find({}).lean(),
    Category.find({}).lean(),
  ]);
  const restaurantMap = {};
  for (const r of restaurants) restaurantMap[r.id] = r;
  const categoryMap = {};
  for (const c of categories) categoryMap[c.id] = c;
  return { restaurantMap, categoryMap };
}

exports.formatFoodItem = formatFoodItem;
exports.formatRestaurant = formatRestaurant;
exports.formatCategory = formatCategory;

exports.getCategories = async () => {
  const rows = await Category.find({ isActive: true }).sort({ sortOrder: 1, id: 1 }).lean();
  return rows.map(formatCategory);
};

exports.getBanners = async () => {
  const rows = await Banner.find({ isActive: true }).sort({ sortOrder: 1, id: -1 }).lean();
  return rows.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    badge: b.badge,
    cta_text: b.ctaText,
    restaurant_id: b.restaurantId,
    coupon_code: b.couponCode,
    image_url: b.imageUrl,
    sort_order: b.sortOrder,
  }));
};

exports.listRestaurants = async ({ category, q, vegOnly, minRating, maxDeliveryTime, sort, popularOnly } = {}) => {
  const filter = { approvalStatus: 'APPROVED' };

  if (vegOnly === 'true' || vegOnly === true) {
    filter.isVegOnly = true;
  }
  if (popularOnly === 'true' || popularOnly === true) {
    filter.isPopular = true;
  }
  if (minRating) {
    filter.rating = { $gte: Number(minRating) };
  }
  if (maxDeliveryTime) {
    filter.deliveryTimeMax = { $lte: Number(maxDeliveryTime) };
  }
  if (category && category !== 'all') {
    const cat = await Category.findOne({ slug: String(category).toLowerCase() }).lean();
    if (cat) {
      const restIdsWithCat = await FoodItem.distinct('restaurantId', {
        categoryId: cat.id,
        isPublished: true,
        approvalStatus: 'APPROVED',
      });
      const cleanQ = String(category).replace(/-/g, ' ');
      filter.$or = [
        { cuisine: { $regex: cleanQ, $options: 'i' } },
        ...(restIdsWithCat.length ? [{ id: { $in: restIdsWithCat } }] : []),
      ];
    }
  }
  if (q && String(q).trim()) {
    const regex = { $regex: String(q).trim(), $options: 'i' };
    const matchedItems = await FoodItem.distinct('restaurantId', {
      name: regex,
      isPublished: true,
      approvalStatus: 'APPROVED',
    });
    const searchOr = [
      { name: regex },
      { cuisine: regex },
      { description: regex },
      ...(matchedItems.length ? [{ id: { $in: matchedItems } }] : []),
    ];
    filter.$and = filter.$and ? [...filter.$and, { $or: searchOr }] : [{ $or: searchOr }];
  }

  let sortObj = { isPopular: -1, rating: -1, id: 1 };
  if (sort === 'delivery_time') sortObj = { deliveryTimeMin: 1 };
  else if (sort === 'cost_low') sortObj = { priceForTwo: 1 };
  else if (sort === 'cost_high') sortObj = { priceForTwo: -1 };
  else if (sort === 'rating') sortObj = { rating: -1, reviewCount: -1 };

  const docs = await Restaurant.find(filter).sort(sortObj).lean();
  return docs.map(formatRestaurant);
};

exports.getRestaurantById = async (id) => {
  const restaurant = await Restaurant.findOne({ id: Number(id), approvalStatus: 'APPROVED' }).lean();
  if (!restaurant) return null;

  const [items, { restaurantMap, categoryMap }] = await Promise.all([
    FoodItem.find({
      restaurantId: restaurant.id,
      isPublished: true,
      approvalStatus: 'APPROVED',
    })
      .sort({ isBestseller: -1, id: -1 })
      .lean(),
    getLookupMaps(),
  ]);

  return {
    restaurant: formatRestaurant(restaurant),
    items: items.map((item) => formatFoodItem(item, restaurantMap, categoryMap)),
  };
};

exports.getFoodItemById = async (id) => {
  const [item, { restaurantMap, categoryMap }] = await Promise.all([
    FoodItem.findOne({ id: Number(id), isPublished: true, approvalStatus: 'APPROVED' }).lean(),
    getLookupMaps(),
  ]);
  if (!item) return null;
  const r = restaurantMap[item.restaurantId];
  if (!r || r.approvalStatus !== 'APPROVED') return null;
  return formatFoodItem(item, restaurantMap, categoryMap);
};

exports.listPublicFoodItems = async ({ restaurantId, category, q, vegOnly, sort, limit = 100 } = {}) => {
  const approvedRestaurants = await Restaurant.find({ approvalStatus: 'APPROVED' }).lean();
  const approvedIds = approvedRestaurants.map((r) => r.id);
  if (!approvedIds.length) return [];

  const filter = {
    restaurantId: restaurantId ? Number(restaurantId) : { $in: approvedIds },
    isPublished: true,
    approvalStatus: 'APPROVED',
  };
  if (restaurantId && !approvedIds.includes(Number(restaurantId))) {
    return [];
  }
  if (vegOnly === 'true' || vegOnly === true) {
    filter.isVeg = true;
  }
  if (category && category !== 'all') {
    const cat = await Category.findOne({ slug: String(category).toLowerCase() }).lean();
    if (cat) filter.categoryId = cat.id;
  }
  if (q && String(q).trim()) {
    const regex = { $regex: String(q).trim(), $options: 'i' };
    filter.$or = [{ name: regex }, { description: regex }, { sectionName: regex }];
  }

  let sortObj = { isFeatured: -1, isBestseller: -1, id: -1 };
  if (sort === 'price_low') sortObj = { price: 1 };
  else if (sort === 'price_high') sortObj = { price: -1 };
  else if (sort === 'rating') sortObj = { rating: -1 };

  const [docs, { restaurantMap, categoryMap }] = await Promise.all([
    FoodItem.find(filter).sort(sortObj).limit(Number(limit)).lean(),
    getLookupMaps(),
  ]);
  return docs.map((d) => formatFoodItem(d, restaurantMap, categoryMap));
};

exports.getRecommendedItems = async (limit = 8) => {
  const approvedIds = await Restaurant.distinct('id', { approvalStatus: 'APPROVED' });
  if (!approvedIds.length) return [];
  const [docs, { restaurantMap, categoryMap }] = await Promise.all([
    FoodItem.find({
      restaurantId: { $in: approvedIds },
      isPublished: true,
      approvalStatus: 'APPROVED',
      inStock: true,
      $or: [{ isRecommended: true }, { isFeatured: true }],
    })
      .sort({ id: -1 })
      .limit(limit)
      .lean(),
    getLookupMaps(),
  ]);
  return docs.map((d) => formatFoodItem(d, restaurantMap, categoryMap));
};

exports.getBestsellers = async (limit = 8) => {
  const approvedIds = await Restaurant.distinct('id', { approvalStatus: 'APPROVED' });
  if (!approvedIds.length) return [];
  const [docs, { restaurantMap, categoryMap }] = await Promise.all([
    FoodItem.find({
      restaurantId: { $in: approvedIds },
      isPublished: true,
      approvalStatus: 'APPROVED',
      inStock: true,
      isBestseller: true,
    })
      .sort({ id: -1 })
      .limit(limit)
      .lean(),
    getLookupMaps(),
  ]);
  return docs.map((d) => formatFoodItem(d, restaurantMap, categoryMap));
};

exports.getRecentlyOrderedItems = async (userId, limit = 6) => {
  const userOrders = await Order.find({ userId: Number(userId) }).sort({ id: -1 }).limit(10).lean();
  if (!userOrders.length) return [];
  const orderIds = userOrders.map((o) => o.id);
  const recentOrderItems = await OrderItem.find({ orderId: { $in: orderIds } }).sort({ id: -1 }).lean();
  const itemIds = [...new Set(recentOrderItems.map((oi) => oi.foodItemId))].slice(0, limit);
  if (!itemIds.length) return [];

  const approvedIds = await Restaurant.distinct('id', { approvalStatus: 'APPROVED' });
  const [docs, { restaurantMap, categoryMap }] = await Promise.all([
    FoodItem.find({
      id: { $in: itemIds },
      restaurantId: { $in: approvedIds },
      isPublished: true,
      approvalStatus: 'APPROVED',
    }).lean(),
    getLookupMaps(),
  ]);
  return docs.map((d) => formatFoodItem(d, restaurantMap, categoryMap));
};

exports.searchDishes = async ({ q, category, vegOnly, minRating, sort } = {}) => {
  const items = await exports.listPublicFoodItems({ category, q, vegOnly, sort, limit: 60 });
  if (minRating) {
    return items.filter((i) => i.rating >= Number(minRating));
  }
  return items;
};
