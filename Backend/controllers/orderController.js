const CartModel = require('../models/cartModel');
const AddressModel = require('../models/addressModel');
const CouponModel = require('../models/couponModel');
const OrderModel = require('../models/orderModel');
const NotificationModel = require('../models/notificationModel');
const { Payment, Restaurant, Order } = require('../models/mongoSchemas');
const {
  getIO,
  emitOrderLifecycleEvent,
  emitNewOrderToOnlineDrivers,
  emitToAdmin,
} = require('../config/socket');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const integrations = require('../services/integrationsService');

exports.placeOrder = asyncHandler(async (req, res) => {
  const {
    addressId,
    couponCode,
    paymentMethod,
    deliveryInstructions,
    razorpayOrderId,
    razorpayPaymentId,
    idempotencyKey,
  } = req.body;

  const allowedMethods = ['COD', 'RAZORPAY'];
  if (!allowedMethods.includes(paymentMethod)) {
    throw new AppError('Please choose Cash on Delivery or Razorpay.', 400);
  }

  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey: String(idempotencyKey), userId: req.user.id }).lean();
    if (existing) {
      const hydrated = await OrderModel.getById(existing.id);
      return res.json({
        success: true,
        duplicatePrevented: true,
        message: 'Order already placed.',
        order: hydrated,
      });
    }
  }

  const cart = await CartModel.getCart(req.user.id);
  if (!cart.items.length || !cart.restaurant) {
    throw new AppError('Your cart is empty. Add items before placing an order.', 400);
  }

  const restaurant = await Restaurant.findOne({ id: cart.restaurant.id, approvalStatus: 'APPROVED' }).lean();
  if (!restaurant) {
    throw new AppError('Selected restaurant is not approved or currently unavailable.', 400);
  }

  const address = addressId
    ? await AddressModel.findByIdForUser(Number(addressId), req.user.id)
    : (await AddressModel.listByUser(req.user.id))[0];

  if (!address) {
    throw new AppError('Please add or select a delivery address.', 400);
  }

  let discountAmount = 0;
  let appliedCode = '';
  if (couponCode) {
    const evalResult = await CouponModel.evaluate(couponCode, cart.summary.itemTotal);
    if (!evalResult.valid) {
      throw new AppError(evalResult.message, 400);
    }
    discountAmount = evalResult.discount;
    appliedCode = evalResult.coupon.code;
  }

  if (paymentMethod === 'RAZORPAY') {
    if (!integrations.isRazorpayConfigured()) {
      throw new AppError('Razorpay gateway is NOT CONFIGURED. Use Cash on Delivery.', 503);
    }
    if (!razorpayOrderId || !razorpayPaymentId) {
      throw new AppError('Verified Razorpay payment reference is required.', 400);
    }
    const verifiedPay = await Payment.findOne({
      userId: req.user.id,
      razorpayOrderId,
      razorpayPaymentId,
      status: 'PAID',
    }).lean();
    if (!verifiedPay) {
      throw new AppError('Razorpay payment has not been verified by backend.', 400);
    }
  }

  const totalAmount = Math.max(1, cart.summary.grandTotal - discountAmount);
  const paymentStatus = paymentMethod === 'COD' ? 'PENDING_COD' : 'PAID';

  const order = await OrderModel.createOrder({
    user_id: req.user.id,
    restaurant_id: cart.restaurant.id,
    address,
    items: cart.items.map((item) => ({
      menu_item_id: item.menu_item_id,
      name: item.name,
      image_url: item.image_url,
      is_veg: item.is_veg,
      quantity: item.quantity,
      unit_price: item.unit_price,
      line_total: item.line_total,
      customizations: item.customizations,
    })),
    item_total: cart.summary.itemTotal,
    delivery_fee: cart.summary.deliveryFee,
    platform_fee: cart.summary.platformFee,
    taxes: cart.summary.taxes,
    discount_amount: discountAmount,
    coupon_code: appliedCode,
    total_amount: totalAmount,
    payment_method: paymentMethod,
    payment_status: paymentStatus,
    razorpay_order_id: razorpayOrderId || '',
    razorpay_payment_id: razorpayPaymentId || '',
    delivery_instructions: deliveryInstructions || '',
    eta_minutes: restaurant.deliveryTimeMax || 28,
    idempotencyKey,
  });

  if (paymentMethod === 'RAZORPAY' && razorpayPaymentId) {
    await Payment.updateOne({ razorpayPaymentId }, { $set: { orderId: order.id } });
  }

  const notif = await NotificationModel.create(req.user.id, {
    title: 'Order Placed Successfully',
    message: `Order ${order.order_number} from ${order.restaurant_name} has been saved.`,
    type: 'ORDER',
    order_id: order.id,
  });

  // Real-time Socket.IO broadcasts after DB confirmation
  emitOrderLifecycleEvent(order);
  const io = getIO();
  if (io) {
    io.to(`user:${req.user.id}`).emit('notification:received', notif);
    io.to(`user:${req.user.id}`).emit('notification:new', notif);
  }
  emitToAdmin('admin:new_order', { order });
  if (paymentStatus === 'PAID') {
    emitToAdmin('admin:payment_updated', { orderId: order.id, status: 'PAID', amount: totalAmount });
  }

  emitNewOrderToOnlineDrivers({
    id: order.id,
    order_number: order.order_number,
    restaurant_id: order.restaurant_id,
    restaurant_name: order.restaurant_name,
    restaurant_address: order.restaurant_address,
    restaurant_lat: order.restaurant_lat,
    restaurant_lng: order.restaurant_lng,
    customer_name: order.address?.recipient_name || req.user.name,
    customer_address: order.address?.full_address || '',
    customer_city: order.address?.city || '',
    customer_lat: order.address?.lat ?? null,
    customer_lng: order.address?.lng ?? null,
    items_count: order.items?.reduce((s, i) => s + (i.quantity || 1), 0) || 1,
    total_amount: order.total_amount,
    payment_method: order.payment_method,
    distance_km: order.distance_km,
    eta_minutes: order.eta_minutes,
    driver_earning: order.driver_earning,
    created_at: order.created_at,
  });

  res.status(201).json({
    success: true,
    message: 'Order placed successfully!',
    order,
  });
});

exports.listOrders = asyncHandler(async (req, res) => {
  const orders = await OrderModel.listByUser(req.user.id);
  res.json({ success: true, orders });
});

exports.getOrderById = asyncHandler(async (req, res) => {
  const order = await OrderModel.getByIdForUser(Number(req.params.id), req.user.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  res.json({ success: true, order });
});

exports.rateOrder = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  if (!rating || Number(rating) < 1 || Number(rating) > 5) {
    throw new AppError('Please provide a rating between 1 and 5.', 400);
  }
  const order = await OrderModel.rateOrder(Number(req.params.id), req.user.id, rating, comment || '');
  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  res.json({ success: true, message: 'Thank you for rating your order!', order });
});

exports.reorder = asyncHandler(async (req, res) => {
  const order = await OrderModel.getByIdForUser(Number(req.params.id), req.user.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  await CartModel.clear(req.user.id);
  let lastCart = null;
  for (const item of order.items) {
    const resAdd = await CartModel.addItem(req.user.id, {
      menu_item_id: item.menu_item_id,
      quantity: item.quantity,
      customizations: item.customizations || [],
      replaceCart: true,
    });
    if (resAdd.cart) {
      lastCart = resAdd.cart;
    }
  }

  res.json({
    success: true,
    message: 'Items added to your cart!',
    cart: lastCart || (await CartModel.getCart(req.user.id)),
  });
});
