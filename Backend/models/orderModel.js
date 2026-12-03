const crypto = require('node:crypto');
const {
  Order,
  OrderItem,
  Restaurant,
  CartItem,
  Coupon,
  Customer,
  Payment,
  Transaction,
  Review,
  SystemSetting,
  nextSequence,
} = require('./mongoSchemas');

function calcDistanceKm(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((v) => v === null || v === undefined || Number.isNaN(Number(v)))) {
    return 2.5;
  }
  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const km = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(0.5, Number(km.toFixed(1)));
}

function hydrateOrder(orderDoc, restaurantDoc, itemsDocs) {
  if (!orderDoc) return null;
  const addr = orderDoc.addressSnapshot || {};
  return {
    id: orderDoc.id,
    _id: String(orderDoc._id),
    order_number: orderDoc.orderNumber,
    user_id: orderDoc.userId,
    restaurant_id: orderDoc.restaurantId,
    driver_id: orderDoc.driverId,
    restaurant_name: restaurantDoc?.name || 'Restaurant',
    restaurant_image: restaurantDoc?.imageUrl || '',
    restaurant_address: restaurantDoc?.address || '',
    restaurant_lat: restaurantDoc?.lat ?? null,
    restaurant_lng: restaurantDoc?.lng ?? null,
    status: orderDoc.status,
    delivery_otp: orderDoc.deliveryOtp,
    item_total: orderDoc.itemTotal,
    delivery_fee: orderDoc.deliveryFee,
    platform_fee: orderDoc.platformFee,
    taxes: orderDoc.taxes,
    discount_amount: orderDoc.discountAmount,
    coupon_code: orderDoc.couponCode,
    total_amount: orderDoc.totalAmount,
    payment_method: orderDoc.paymentMethod,
    payment_status: orderDoc.paymentStatus,
    razorpay_order_id: orderDoc.razorpayOrderId,
    razorpay_payment_id: orderDoc.razorpayPaymentId,
    upi_id: orderDoc.upiId,
    delivery_instructions: orderDoc.deliveryInstructions,
    address: addr,
    customer_address: addr.full_address || addr.fullAddress || '',
    customer_city: addr.city || '',
    customer_lat: addr.lat ?? null,
    customer_lng: addr.lng ?? null,
    rider: orderDoc.riderSnapshot || null,
    eta_minutes: orderDoc.etaMinutes,
    distance_km: orderDoc.distanceKm,
    driver_earning: orderDoc.driverEarning,
    rating: orderDoc.rating,
    refund_status: orderDoc.refundStatus,
    refund_amount: orderDoc.refundAmount,
    items: (itemsDocs || []).map((i) => ({
      id: i.id,
      menu_item_id: i.foodItemId,
      food_item_id: i.foodItemId,
      name: i.name,
      image_url: i.imageUrl,
      is_veg: Boolean(i.isVeg),
      quantity: i.quantity,
      unit_price: i.unitPrice,
      line_total: i.lineTotal,
      customizations: i.customizations || [],
    })),
    statusHistory: (orderDoc.statusHistory || []).map((h) => ({
      status: h.status,
      note: h.note,
      created_at: h.createdAt,
    })),
    created_at: orderDoc.createdAt,
    updated_at: orderDoc.updatedAt,
    accepted_at: orderDoc.acceptedAt,
    picked_up_at: orderDoc.pickedUpAt,
    delivered_at: orderDoc.deliveredAt,
  };
}

exports.hydrateOrder = hydrateOrder;

exports.getById = async (orderId) => {
  const doc = await Order.findOne({ id: Number(orderId) }).lean();
  if (!doc) return null;
  const [restaurant, items] = await Promise.all([
    Restaurant.findOne({ id: doc.restaurantId }).lean(),
    OrderItem.find({ orderId: doc.id }).sort({ id: 1 }).lean(),
  ]);
  return hydrateOrder(doc, restaurant, items);
};

exports.getByIdForUser = async (orderId, userId) => {
  const doc = await Order.findOne({ id: Number(orderId), userId: Number(userId) }).lean();
  if (!doc) return null;
  const [restaurant, items] = await Promise.all([
    Restaurant.findOne({ id: doc.restaurantId }).lean(),
    OrderItem.find({ orderId: doc.id }).sort({ id: 1 }).lean(),
  ]);
  return hydrateOrder(doc, restaurant, items);
};

exports.listByUser = async (userId) => {
  const docs = await Order.find({ userId: Number(userId) }).sort({ id: -1 }).lean();
  if (!docs.length) return [];
  const orderIds = docs.map((d) => d.id);
  const restIds = [...new Set(docs.map((d) => d.restaurantId))];
  const [restaurants, allItems] = await Promise.all([
    Restaurant.find({ id: { $in: restIds } }).lean(),
    OrderItem.find({ orderId: { $in: orderIds } }).lean(),
  ]);
  const restMap = Object.fromEntries(restaurants.map((r) => [r.id, r]));
  const itemsByOrder = {};
  for (const item of allItems) {
    if (!itemsByOrder[item.orderId]) itemsByOrder[item.orderId] = [];
    itemsByOrder[item.orderId].push(item);
  }
  return docs.map((d) => hydrateOrder(d, restMap[d.restaurantId], itemsByOrder[d.id] || []));
};

exports.createOrder = async (payload) => {
  if (payload.idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey: String(payload.idempotencyKey) }).lean();
    if (existing) {
      return exports.getById(existing.id);
    }
  }

  const [orderSeq, restaurant, settings] = await Promise.all([
    nextSequence('orders'),
    Restaurant.findOne({ id: Number(payload.restaurant_id) }).lean(),
    SystemSetting.findOne({ id: 1 }).lean(),
  ]);

  const orderNumber = `ORD-${orderSeq}`;
  const deliveryOtp = String(crypto.randomInt(1000, 10000));
  const distKm = calcDistanceKm(
    restaurant?.lat,
    restaurant?.lng,
    payload.address?.lat,
    payload.address?.lng
  );
  const basePay = Number(settings?.baseDriverPayout ?? 35);
  const perKm = Number(settings?.perKmRate ?? 12);
  const driverEarning = Math.max(25, Math.round(basePay + distKm * perKm));

  const orderDoc = await Order.create({
    id: orderSeq,
    orderNumber,
    idempotencyKey: payload.idempotencyKey ? String(payload.idempotencyKey) : undefined,
    userId: Number(payload.user_id),
    restaurantId: Number(payload.restaurant_id),
    status: 'PLACED',
    deliveryOtp,
    itemTotal: Number(payload.item_total),
    deliveryFee: Number(payload.delivery_fee || 0),
    platformFee: Number(payload.platform_fee || 0),
    taxes: Number(payload.taxes || 0),
    discountAmount: Number(payload.discount_amount || 0),
    couponCode: payload.coupon_code || '',
    totalAmount: Number(payload.total_amount),
    paymentMethod: payload.payment_method,
    paymentStatus: payload.payment_status,
    razorpayOrderId: payload.razorpay_order_id || '',
    razorpayPaymentId: payload.razorpay_payment_id || '',
    upiId: payload.upi_id || '',
    deliveryInstructions: payload.delivery_instructions || '',
    addressSnapshot: payload.address,
    riderSnapshot: null,
    statusHistory: [{ status: 'PLACED', note: 'Order placed and awaiting confirmation.', createdAt: new Date() }],
    etaMinutes: Number(payload.eta_minutes || 28),
    distanceKm: distKm,
    driverEarning,
  });

  for (const item of payload.items || []) {
    await OrderItem.create({
      id: await nextSequence('orderItems'),
      orderId: orderDoc.id,
      foodItemId: Number(item.menu_item_id || item.food_item_id),
      name: item.name,
      imageUrl: item.image_url || '',
      isVeg: Boolean(item.is_veg),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unit_price),
      lineTotal: Number(item.line_total),
      customizations: item.customizations || [],
    });
  }

  // Record payment & verified financial transaction
  const paySeq = await nextSequence('payments');
  await Payment.create({
    id: paySeq,
    orderId: orderDoc.id,
    userId: Number(payload.user_id),
    method: payload.payment_method,
    gateway: payload.payment_method === 'RAZORPAY' ? 'RAZORPAY' : payload.payment_method,
    razorpayOrderId: payload.razorpay_order_id || undefined,
    razorpayPaymentId: payload.razorpay_payment_id || undefined,
    amount: Number(payload.total_amount),
    currency: 'INR',
    status: payload.payment_status === 'PAID' ? 'PAID' : 'PENDING_COD',
    verifiedAt: payload.payment_status === 'PAID' ? new Date() : null,
  });

  if (payload.payment_status === 'PAID') {
    await Transaction.create({
      id: await nextSequence('transactions'),
      referenceId: payload.razorpay_payment_id || `TXN-${orderNumber}`,
      type: 'ORDER_PAYMENT',
      orderId: orderDoc.id,
      userId: Number(payload.user_id),
      restaurantId: Number(payload.restaurant_id),
      amount: Number(payload.total_amount),
      status: 'SUCCESS',
      description: `Order payment via ${payload.payment_method} (${orderNumber})`,
    });
  }

  if (payload.coupon_code) {
    await Coupon.updateOne({ code: String(payload.coupon_code).toUpperCase() }, { $inc: { usedCount: 1 } });
  }

  await Customer.updateOne(
    { userId: Number(payload.user_id) },
    { $inc: { totalOrders: 1, totalSpent: Number(payload.total_amount) } }
  );

  await CartItem.deleteMany({ userId: Number(payload.user_id) });

  return exports.getById(orderDoc.id);
};

exports.updateStatus = async (orderId, status, note, etaMinutes) => {
  const update = {
    $set: {
      status,
      ...(etaMinutes !== undefined ? { etaMinutes: Number(etaMinutes) } : {}),
      ...(status === 'PICKED_UP' || status === 'OUT_FOR_DELIVERY' ? { pickedUpAt: new Date() } : {}),
      ...(status === 'DELIVERED' ? { deliveredAt: new Date() } : {}),
    },
    $push: {
      statusHistory: { status, note: note || `Status updated to ${status}`, createdAt: new Date() },
    },
  };

  const doc = await Order.findOneAndUpdate({ id: Number(orderId) }, update, { returnDocument: 'after' }).lean();
  if (!doc) return null;

  if (status === 'DELIVERED' && doc.paymentMethod === 'COD' && doc.paymentStatus !== 'PAID') {
    await Order.updateOne({ id: doc.id }, { $set: { paymentStatus: 'PAID' } });
    await Payment.updateOne({ orderId: doc.id }, { $set: { status: 'PAID', verifiedAt: new Date() } });
    const existingTxn = await Transaction.findOne({ orderId: doc.id, type: 'ORDER_PAYMENT' }).lean();
    if (!existingTxn) {
      await Transaction.create({
        id: await nextSequence('transactions'),
        referenceId: `COD-${doc.orderNumber}`,
        type: 'ORDER_PAYMENT',
        orderId: doc.id,
        userId: doc.userId,
        restaurantId: doc.restaurantId,
        amount: doc.totalAmount,
        status: 'SUCCESS',
        description: `Cash on Delivery collected (${doc.orderNumber})`,
      });
    }
  }

  return exports.getById(doc.id);
};

exports.rateOrder = async (orderId, userId, rating, comment = '') => {
  const numRating = Math.min(5, Math.max(1, Number(rating)));
  const order = await Order.findOneAndUpdate(
    { id: Number(orderId), userId: Number(userId) },
    { $set: { rating: numRating } },
    { returnDocument: 'after' }
  ).lean();
  if (!order) return null;

  const existingReview = await Review.findOne({ orderId: order.id });
  if (existingReview) {
    existingReview.rating = numRating;
    if (comment) existingReview.comment = comment;
    await existingReview.save();
  } else {
    await Review.create({
      id: await nextSequence('reviews'),
      orderId: order.id,
      userId: Number(userId),
      restaurantId: order.restaurantId,
      rating: numRating,
      comment,
    });
  }

  // Recompute real average rating from actual Review documents
  const reviews = await Review.find({ restaurantId: order.restaurantId }).lean();
  const count = reviews.length;
  const avg = count ? Number((reviews.reduce((s, r) => s + r.rating, 0) / count).toFixed(1)) : 0;
  await Restaurant.updateOne({ id: order.restaurantId }, { $set: { rating: avg, reviewCount: count } });

  return exports.getById(order.id);
};
