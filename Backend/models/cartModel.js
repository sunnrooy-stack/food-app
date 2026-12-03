const { CartItem, FoodItem, Restaurant, SystemSetting, nextSequence } = require('./mongoSchemas');

exports.getCart = async (userId) => {
  const rows = await CartItem.find({ userId: Number(userId) }).sort({ id: 1 }).lean();
  if (!rows.length) {
    return {
      items: [],
      restaurant: null,
      summary: { itemTotal: 0, deliveryFee: 0, platformFee: 0, taxes: 0, grandTotal: 0, totalItems: 0 },
    };
  }

  const itemIds = rows.map((r) => r.foodItemId);
  const restIds = [...new Set(rows.map((r) => r.restaurantId))];
  const [foods, restaurants, settings] = await Promise.all([
    FoodItem.find({ id: { $in: itemIds } }).lean(),
    Restaurant.find({ id: { $in: restIds } }).lean(),
    SystemSetting.findOne({ id: 1 }).lean(),
  ]);

  const foodMap = Object.fromEntries(foods.map((f) => [f.id, f]));
  const restDoc = restaurants[0] || null;
  const s = settings || { deliveryFee: 29, freeDeliveryThreshold: 499, platformFee: 6, gstPercentage: 5 };

  const items = [];
  for (const row of rows) {
    const f = foodMap[row.foodItemId];
    if (!f) continue;
    // Always sync live unitPrice base + customizations price or current food price
    const liveCustomDelta = (row.customizations || []).reduce((acc, c) => acc + Number(c.price || 0), 0);
    const liveUnitPrice = Number(f.price) + liveCustomDelta;
    items.push({
      id: row.id,
      user_id: row.userId,
      restaurant_id: row.restaurantId,
      menu_item_id: row.foodItemId,
      food_item_id: row.foodItemId,
      name: f.name,
      image_url: f.imageUrl,
      is_veg: Boolean(f.isVeg),
      in_stock: Boolean(f.inStock),
      quantity: row.quantity,
      unit_price: liveUnitPrice,
      line_total: liveUnitPrice * row.quantity,
      customizations: row.customizations || [],
    });
  }

  const itemTotal = items.reduce((sum, i) => sum + i.line_total, 0);
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const deliveryFee = items.length ? (itemTotal >= Number(s.freeDeliveryThreshold || 499) ? 0 : Number(s.deliveryFee || 29)) : 0;
  const platformFee = items.length ? Number(s.platformFee || 6) : 0;
  const taxes = items.length ? Math.round((itemTotal * Number(s.gstPercentage || 5)) / 100) : 0;
  const grandTotal = itemTotal + deliveryFee + platformFee + taxes;

  return {
    items,
    restaurant: restDoc
      ? {
          id: restDoc.id,
          name: restDoc.name,
          image_url: restDoc.imageUrl,
          address: restDoc.address,
          delivery_time_min: restDoc.deliveryTimeMin,
          delivery_time_max: restDoc.deliveryTimeMax,
          lat: restDoc.lat,
          lng: restDoc.lng,
        }
      : null,
    summary: { itemTotal, deliveryFee, platformFee, taxes, grandTotal, totalItems, totalCount: totalItems },
  };
};

exports.addItem = async (userId, { menu_item_id, food_item_id, quantity = 1, customizations = [], replaceCart = false }) => {
  const targetId = Number(food_item_id || menu_item_id);
  const food = await FoodItem.findOne({ id: targetId, isPublished: true, approvalStatus: 'APPROVED' }).lean();
  if (!food) {
    return { error: 'Food item is unavailable or not published.' };
  }
  if (!food.inStock) {
    return { error: `${food.name} is currently out of stock.` };
  }

  const restaurant = await Restaurant.findOne({ id: food.restaurantId, approvalStatus: 'APPROVED' }).lean();
  if (!restaurant) {
    return { error: 'Restaurant is currently unavailable.' };
  }

  const existingItems = await CartItem.find({ userId: Number(userId) }).lean();
  if (existingItems.length > 0 && existingItems[0].restaurantId !== food.restaurantId) {
    if (!replaceCart) {
      const curRest = await Restaurant.findOne({ id: existingItems[0].restaurantId }).lean();
      return {
        conflict: true,
        currentRestaurantName: curRest?.name || 'another restaurant',
        newRestaurantName: restaurant.name,
      };
    }
    await CartItem.deleteMany({ userId: Number(userId) });
  }

  const normalizedCustoms = Array.isArray(customizations) ? customizations : [];
  const customJson = JSON.stringify(normalizedCustoms);
  const customDelta = normalizedCustoms.reduce((acc, c) => acc + Number(c.price || 0), 0);
  const unitPrice = Number(food.price) + customDelta;

  const sameItem = existingItems.find(
    (ci) => ci.foodItemId === food.id && JSON.stringify(ci.customizations || []) === customJson
  );

  if (sameItem && !replaceCart) {
    await CartItem.updateOne(
      { id: sameItem.id },
      { $inc: { quantity: Math.max(1, Number(quantity)) }, $set: { unitPrice } }
    );
  } else {
    await CartItem.create({
      id: await nextSequence('cartItems'),
      userId: Number(userId),
      restaurantId: food.restaurantId,
      foodItemId: food.id,
      quantity: Math.max(1, Number(quantity)),
      unitPrice,
      customizations: normalizedCustoms,
    });
  }

  return { cart: await exports.getCart(userId) };
};

exports.updateQuantity = async (userId, cartItemId, quantity) => {
  const qty = Number(quantity);
  if (qty <= 0) {
    await CartItem.deleteOne({ id: Number(cartItemId), userId: Number(userId) });
  } else {
    await CartItem.updateOne({ id: Number(cartItemId), userId: Number(userId) }, { $set: { quantity: qty } });
  }
  return exports.getCart(userId);
};

exports.removeItem = async (userId, cartItemId) => {
  await CartItem.deleteOne({ id: Number(cartItemId), userId: Number(userId) });
  return exports.getCart(userId);
};

exports.clear = async (userId) => {
  await CartItem.deleteMany({ userId: Number(userId) });
  return exports.getCart(userId);
};
