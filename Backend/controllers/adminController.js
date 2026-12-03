const crypto = require('node:crypto');
const UserModel = require('../models/userModel');
const DriverModel = require('../models/driverModel');
const OrderModel = require('../models/orderModel');
const NotificationModel = require('../models/notificationModel');
const AdminModel = require('../models/adminModel');
const CatalogModel = require('../models/catalogModel');
const {
  AdminUser,
  AuditLog,
  Restaurant,
  FoodItem,
  Category,
  Order,
  Coupon,
  Banner,
  User,
  Driver,
  SupportTicket,
  Transaction,
  Settlement,
  BroadcastNotification,
  nextSequence,
} = require('../models/mongoSchemas');
const { signAdminToken, formatAdmin } = require('../middleware/adminAuth');
const {
  getIO,
  emitOrderLifecycleEvent,
  emitToDriver,
  emitToAdmin,
  emitPublicCatalogEvent,
} = require('../config/socket');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const integrations = require('../services/integrationsService');

// --- Auth & Security OTP ---
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }
  const admin = await AdminModel.findByEmail(email);
  if (!admin || !admin.isActive) {
    throw new AppError('Invalid email or password.', 401);
  }
  if (!AdminModel.verifyPassword(password, admin.passwordHash)) {
    throw new AppError('Invalid email or password.', 401);
  }

  // If SMS OTP provider is configured and admin has phone, send real OTP; otherwise sign verified password session directly without fake devOtp
  if (integrations.isOtpProviderConfigured() && admin.phone) {
    const otp = String(crypto.randomInt(1000, 10000));
    await UserModel.createOtpSession(`ADMIN:${admin.email}`, otp);
    await integrations.sendRealSmsOtp(admin.phone, otp);
    return res.json({
      success: true,
      otpRequired: true,
      email: admin.email,
      message: `Security OTP sent to +91 ${admin.phone}`,
    });
  }

  await AdminModel.touchLogin(admin.id);
  const safeAdmin = formatAdmin(admin);
  const token = signAdminToken(safeAdmin);
  await AdminModel.logAudit(safeAdmin, 'ADMIN_LOGIN', 'ADMIN', safeAdmin.id, {
    role: safeAdmin.role,
    otpProvider: 'NOT_CONFIGURED',
  });

  res.json({
    success: true,
    otpRequired: false,
    otpStatus: 'NOT CONFIGURED',
    token,
    admin: safeAdmin,
  });
});

exports.verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    throw new AppError('Email and 4-digit OTP are required.', 400);
  }
  const admin = await AdminModel.findByEmail(email);
  if (!admin || !admin.isActive) {
    throw new AppError('Admin account not found.', 401);
  }

  const check = await UserModel.verifyOtpSession(`ADMIN:${admin.email}`, String(otp).trim());
  if (!check.ok) {
    throw new AppError(check.reason, 400);
  }

  await AdminModel.touchLogin(admin.id);
  const safeAdmin = formatAdmin(admin);
  const token = signAdminToken(safeAdmin);
  await AdminModel.logAudit(safeAdmin, 'ADMIN_LOGIN', 'ADMIN', safeAdmin.id, { role: safeAdmin.role });

  res.json({ success: true, token, admin: safeAdmin });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  if (!integrations.isOtpProviderConfigured()) {
    throw new AppError('OTP provider is NOT CONFIGURED. Contact Super Admin or configure TWILIO_*/MSG91_*.', 503);
  }
  const { email } = req.body;
  const admin = await AdminModel.findByEmail(email);
  if (!admin || !admin.phone) {
    throw new AppError('No admin account with verified mobile found for that email.', 404);
  }
  const otp = String(crypto.randomInt(1000, 10000));
  await UserModel.createOtpSession(`ADMIN_RESET:${admin.email}`, otp);
  await integrations.sendRealSmsOtp(admin.phone, otp);
  res.json({ success: true, message: `Password reset OTP sent via SMS for ${admin.email}` });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters.', 400);
  }
  const admin = await AdminModel.findByEmail(email);
  if (!admin) throw new AppError('Admin not found.', 404);
  const check = await UserModel.verifyOtpSession(`ADMIN_RESET:${admin.email}`, String(otp).trim());
  if (!check.ok) throw new AppError(check.reason, 400);
  await AdminModel.updatePassword(admin.id, newPassword);
  await AdminModel.logAudit(formatAdmin(admin), 'ADMIN_PASSWORD_RESET', 'ADMIN', admin.id, {});
  res.json({ success: true, message: 'Password updated! You can now sign in.' });
});

exports.getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, admin: req.admin });
});

exports.getIntegrations = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    integrations: integrations.getIntegrationsStatus(),
  });
});

// --- Dashboard & Analytics ---
exports.getDashboard = asyncHandler(async (_req, res) => {
  const dashboard = await AdminModel.getDashboard();
  res.json({ success: true, dashboard, integrations: integrations.getIntegrationsStatus() });
});

exports.getReports = asyncHandler(async (_req, res) => {
  const reports = await AdminModel.getReports();
  res.json({ success: true, reports });
});

// --- Orders ---
exports.listOrders = asyncHandler(async (req, res) => {
  const orders = await AdminModel.listOrders(req.query);
  res.json({ success: true, orders });
});

exports.getOrderDetails = asyncHandler(async (req, res) => {
  const order = await AdminModel.getOrderDetails(req.params.id);
  if (!order) throw new AppError('Order not found.', 404);
  res.json({ success: true, order });
});

exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const { status, note } = req.body;
  const allowed = [
    'PLACED',
    'CONFIRMED',
    'PREPARING',
    'READY_FOR_PICKUP',
    'PICKED_UP',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
  ];
  if (!allowed.includes(status)) {
    throw new AppError('Invalid order status.', 400);
  }

  const eta = status === 'DELIVERED' || status === 'CANCELLED' ? 0 : 18;
  const updated = await OrderModel.updateStatus(
    orderId,
    status,
    note || `Order status updated to ${status.replace(/_/g, ' ')} by Admin.`,
    eta
  );
  if (!updated) throw new AppError('Order not found.', 404);

  const notif = await NotificationModel.create(updated.user_id, {
    title: `Order ${status.replace(/_/g, ' ')}`,
    message: `Order ${updated.order_number} is now ${status.replace(/_/g, ' ')}.`,
    type: 'ORDER',
    order_id: orderId,
  });

  emitOrderLifecycleEvent(updated);
  if (status === 'CANCELLED' && updated.driver_id) {
    emitToDriver(updated.driver_id, 'driver:order_cancelled', { orderId, order_number: updated.order_number });
  }
  const io = getIO();
  if (io) {
    io.to(`user:${updated.user_id}`).emit('notification:received', notif);
    io.to(`user:${updated.user_id}`).emit('notification:new', notif);
  }

  await AdminModel.logAudit(req.admin, 'ORDER_STATUS_UPDATED', 'ORDER', orderId, { status });
  res.json({ success: true, message: 'Order status updated.', order: await AdminModel.getOrderDetails(orderId) });
});

exports.assignDriver = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const { driverId } = req.body;
  if (!driverId) throw new AppError('driverId is required.', 400);

  const driver = await DriverModel.findById(Number(driverId));
  if (!driver || driver.kyc_status !== 'APPROVED') {
    throw new AppError('Only admin-approved drivers can be assigned.', 400);
  }

  const riderSnapshot = {
    name: driver.full_name,
    phone: driver.phone ? `+91 ${driver.phone}` : '',
    vehicle: `${driver.vehicle_model || driver.vehicle_type} • ${driver.vehicle_number || 'Verified'}`,
    rating: driver.rating || 5.0,
  };

  const doc = await Order.findOneAndUpdate(
    { id: orderId },
    {
      $set: {
        driverId: driver.id,
        riderSnapshot,
        status: 'CONFIRMED',
        acceptedAt: new Date(),
      },
      $push: {
        statusHistory: {
          status: 'CONFIRMED',
          note: `Assigned to driver ${driver.full_name} by Admin.`,
          createdAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' }
  ).lean();

  if (!doc) throw new AppError('Order not found.', 404);

  await NotificationModel.create(driver.id, {
    recipient_type: 'DRIVER',
    title: 'New Assigned Order',
    message: `Admin assigned order ${doc.orderNumber} to you.`,
    type: 'ORDER',
    order_id: orderId,
  });

  const customerOrder = await OrderModel.getById(orderId);
  const driverOrder = await DriverModel.getOrderByIdForDriver(driver.id, orderId);

  emitOrderLifecycleEvent(customerOrder);
  emitToDriver(driver.id, 'driver:order_assigned', { order: driverOrder });
  emitToDriver(driver.id, 'driver:new_order', driverOrder);

  await AdminModel.logAudit(req.admin, 'ORDER_DRIVER_ASSIGNED', 'ORDER', orderId, { driverId: driver.id });
  res.json({ success: true, message: `Assigned to ${driver.full_name}.`, order: await AdminModel.getOrderDetails(orderId) });
});

exports.processRefund = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const { amount, reason } = req.body;
  const order = await Order.findOne({ id: orderId });
  if (!order) throw new AppError('Order not found.', 404);

  const refundAmt = Math.min(order.totalAmount, Number(amount) || order.totalAmount);
  const ref = `RFD-CB-${Date.now().toString().slice(-6)}`;

  order.refundStatus = 'PROCESSED';
  order.refundAmount = refundAmt;
  await order.save();

  await Transaction.create({
    id: await nextSequence('transactions'),
    referenceId: ref,
    type: 'REFUND',
    orderId: order.id,
    userId: order.userId,
    amount: refundAmt,
    status: 'PROCESSED',
    description: reason || `Refund processed by ${req.admin.email}`,
  });

  emitToAdmin('admin:payment_updated', { orderId, status: 'REFUNDED', amount: refundAmt });
  await AdminModel.logAudit(req.admin, 'ORDER_REFUND_PROCESSED', 'ORDER', orderId, { amount: refundAmt, ref });
  res.json({ success: true, message: `Refund of ₹${refundAmt} recorded (Ref: ${ref}).`, order: await AdminModel.getOrderDetails(orderId) });
});

// --- Drivers & Driver KYC ---
exports.listDrivers = asyncHandler(async (req, res) => {
  const drivers = await AdminModel.listDrivers(req.query);
  res.json({ success: true, drivers });
});

exports.getDriverDetails = asyncHandler(async (req, res) => {
  const details = await AdminModel.getDriverFullDetails(req.params.id);
  if (!details) throw new AppError('Driver not found.', 404);
  res.json({ success: true, ...details });
});

exports.getDriverKycDocumentFile = asyncHandler(async (req, res) => {
  const fileInfo = await DriverModel.getDocumentFile(Number(req.params.id), req.params.docType);
  if (!fileInfo) throw new AppError('Document image not found.', 404);
  if (fileInfo.externalUrl) {
    return res.redirect(fileInfo.externalUrl);
  }
  res.setHeader('Content-Type', fileInfo.mimeType);
  res.setHeader('Cache-Control', 'private, no-store');
  res.sendFile(fileInfo.fullPath);
});

exports.reviewDriverKyc = asyncHandler(async (req, res) => {
  const driverId = Number(req.params.id);
  const { kycStatus, docUpdates, reason } = req.body;
  const nextStatus = kycStatus || 'APPROVED';
  const allowed = ['PENDING', 'APPROVED', 'REJECTED', 'RESUBMISSION_REQUIRED', 'SUSPENDED'];
  if (!allowed.includes(nextStatus)) {
    throw new AppError('Invalid KYC status.', 400);
  }
  const details = await AdminModel.reviewDriverKyc(driverId, { kycStatus: nextStatus, docUpdates, reason }, req.admin);
  if (!details) throw new AppError('Driver not found.', 404);

  emitToDriver(driverId, 'driver:kyc_updated', { driver: details.driver, kyc: details.kyc });
  emitToDriver(driverId, 'driver:notification', {
    title: 'KYC Status Updated',
    message: `Your KYC status is now ${nextStatus}.`,
  });
  emitToAdmin('admin:kyc_updated', { driverId, kycStatus: nextStatus });

  res.json({ success: true, message: `Driver status updated to ${nextStatus}.`, ...details });
});

exports.toggleDriverAccount = asyncHandler(async (req, res) => {
  const driverId = Number(req.params.id);
  const { active } = req.body;
  const nextStatus = active ? 'APPROVED' : 'SUSPENDED';
  const details = await AdminModel.reviewDriverKyc(
    driverId,
    { kycStatus: nextStatus, reason: active ? '' : 'Suspended by Administrator' },
    req.admin
  );
  if (!details) throw new AppError('Driver not found.', 404);
  emitToDriver(driverId, 'driver:kyc_updated', { driver: details.driver, kyc: details.kyc });
  emitToAdmin('admin:kyc_updated', { driverId, kycStatus: nextStatus });
  res.json({ success: true, message: active ? 'Driver activated.' : 'Driver suspended.', ...details });
});

// --- Restaurants ---
exports.listRestaurants = asyncHandler(async (req, res) => {
  const restaurants = await AdminModel.listRestaurants(req.query);
  res.json({ success: true, restaurants });
});

exports.createRestaurant = asyncHandler(async (req, res) => {
  const {
    name,
    cuisine,
    description,
    address,
    city,
    lat,
    lng,
    price_for_two,
    commission_pct,
    opening_hours,
    image_url,
    is_veg_only,
    is_popular,
    approval_status,
    owner_name,
    owner_phone,
  } = req.body;
  if (!name || !cuisine || !address) {
    throw new AppError('Name, cuisine, and address are required.', 400);
  }
  const slug = `${String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
  const approval = ['APPROVED', 'PENDING', 'REJECTED', 'SUSPENDED'].includes(approval_status)
    ? approval_status
    : 'PENDING';

  const doc = await Restaurant.create({
    id: await nextSequence('restaurants'),
    name: String(name).trim(),
    slug,
    cuisine: String(cuisine).trim(),
    description: description || '',
    address: String(address).trim(),
    city: city || 'Bengaluru',
    lat: lat !== undefined ? Number(lat) : 12.9716,
    lng: lng !== undefined ? Number(lng) : 77.5946,
    priceForTwo: Number(price_for_two) || 400,
    commissionPct: Number(commission_pct) || 18,
    openingHours: opening_hours || '09:00 AM - 11:30 PM',
    imageUrl: image_url || '',
    bannerUrl: image_url || '',
    isVegOnly: Boolean(is_veg_only),
    isPopular: Boolean(is_popular),
    ownerName: owner_name || '',
    ownerPhone: owner_phone || '',
    approvalStatus: approval,
    isOpen: true,
    rating: 0,
    reviewCount: 0,
  });

  const formatted = CatalogModel.formatRestaurant(doc);
  await AdminModel.logAudit(req.admin, 'RESTAURANT_CREATED', 'RESTAURANT', doc.id, { name });
  emitToAdmin('admin:new_restaurant', { restaurant: formatted });
  if (approval === 'APPROVED') {
    emitPublicCatalogEvent('catalog:restaurant_updated', { action: 'CREATED', restaurant: formatted });
  }
  res.status(201).json({ success: true, message: 'Restaurant created.', id: doc.id, restaurant: formatted });
});

exports.updateRestaurant = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const doc = await Restaurant.findOne({ id });
  if (!doc) throw new AppError('Restaurant not found.', 404);
  const b = req.body;
  if (b.name !== undefined) doc.name = String(b.name).trim();
  if (b.cuisine !== undefined) doc.cuisine = String(b.cuisine).trim();
  if (b.description !== undefined) doc.description = b.description;
  if (b.address !== undefined) doc.address = String(b.address).trim();
  if (b.city !== undefined) doc.city = b.city;
  if (b.price_for_two !== undefined) doc.priceForTwo = Number(b.price_for_two);
  if (b.commission_pct !== undefined) doc.commissionPct = Number(b.commission_pct);
  if (b.opening_hours !== undefined) doc.openingHours = b.opening_hours;
  if (b.image_url !== undefined) {
    doc.imageUrl = b.image_url;
    doc.bannerUrl = b.image_url;
  }
  if (b.is_open !== undefined) doc.isOpen = Boolean(b.is_open);
  if (b.is_popular !== undefined) doc.isPopular = Boolean(b.is_popular);
  if (b.is_veg_only !== undefined) doc.isVegOnly = Boolean(b.is_veg_only);
  if (b.offer_badge !== undefined) doc.offerBadge = b.offer_badge;
  await doc.save();

  const formatted = CatalogModel.formatRestaurant(doc);
  await AdminModel.logAudit(req.admin, 'RESTAURANT_UPDATED', 'RESTAURANT', id, b);
  emitPublicCatalogEvent('catalog:restaurant_updated', { action: 'UPDATED', restaurant: formatted });
  res.json({ success: true, message: 'Restaurant updated.', restaurant: formatted });
});

exports.updateRestaurantApproval = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const nextStatus = req.body.approval_status || 'APPROVED';
  if (!['APPROVED', 'PENDING', 'REJECTED', 'SUSPENDED'].includes(nextStatus)) {
    throw new AppError('Invalid approval status.', 400);
  }
  const doc = await Restaurant.findOneAndUpdate(
    { id },
    { $set: { approvalStatus: nextStatus } },
    { returnDocument: 'after' }
  ).lean();
  if (!doc) throw new AppError('Restaurant not found.', 404);

  const formatted = CatalogModel.formatRestaurant(doc);
  await AdminModel.logAudit(req.admin, 'RESTAURANT_APPROVAL_UPDATED', 'RESTAURANT', id, { approval_status: nextStatus });
  emitPublicCatalogEvent('catalog:restaurant_updated', { action: 'APPROVAL', restaurant: formatted });
  res.json({ success: true, message: `Restaurant marked as ${nextStatus}.`, restaurant: formatted });
});

// --- Food Product Management ---
exports.uploadFoodImage = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new AppError('Image file is required.', 400);
  }
  const uploaded = await integrations.uploadMediaBuffer(req.file.buffer, {
    folder: 'food_items',
    filename: req.file.originalname,
    mimeType: req.file.mimetype,
    isPublic: true,
  });
  res.status(201).json({
    success: true,
    imageUrl: uploaded.url,
    publicId: uploaded.publicId,
    storageProvider: uploaded.storageProvider,
  });
});

exports.getRestaurantMenu = asyncHandler(async (req, res) => {
  const items = await AdminModel.listFoodItems({ restaurantId: req.params.id });
  res.json({ success: true, items });
});

exports.listAllMenuItems = asyncHandler(async (req, res) => {
  const items = await AdminModel.listFoodItems(req.query);
  res.json({ success: true, items, foodItems: items });
});

exports.createMenuItem = asyncHandler(async (req, res) => {
  const {
    restaurant_id,
    category_id,
    section_name,
    name,
    description,
    price,
    original_price,
    image_url,
    is_veg,
    is_bestseller,
    is_featured,
    is_published,
    approval_status,
    in_stock,
  } = req.body;

  if (!restaurant_id || !category_id || !name || !price) {
    throw new AppError('Restaurant, category, product name, and valid price are required.', 400);
  }
  if (Number(price) <= 0) {
    throw new AppError('Price must be greater than 0.', 400);
  }

  const [restaurant, category] = await Promise.all([
    Restaurant.findOne({ id: Number(restaurant_id) }).lean(),
    Category.findOne({ id: Number(category_id) }).lean(),
  ]);
  if (!restaurant) throw new AppError('Selected restaurant does not exist.', 404);
  if (!category) throw new AppError('Selected category does not exist.', 404);

  const itemDoc = await FoodItem.create({
    id: await nextSequence('foodItems'),
    restaurantId: restaurant.id,
    categoryId: category.id,
    sectionName: section_name || 'Chef Specials',
    name: String(name).trim(),
    description: description || '',
    price: Number(price),
    originalPrice: Number(original_price) || Number(price),
    imageUrl: image_url || '',
    isVeg: is_veg !== false && is_veg !== 'false',
    isBestseller: Boolean(is_bestseller),
    isRecommended: Boolean(is_featured),
    isFeatured: Boolean(is_featured),
    isPublished: is_published !== false && is_published !== 'false',
    approvalStatus: ['APPROVED', 'PENDING', 'REJECTED'].includes(approval_status) ? approval_status : 'APPROVED',
    inStock: in_stock !== false && in_stock !== 'false',
  });

  const hydrated = CatalogModel.formatFoodItem(
    itemDoc.toObject(),
    { [restaurant.id]: restaurant },
    { [category.id]: category }
  );

  await AdminModel.logAudit(req.admin, 'MENU_ITEM_CREATED', 'FOOD_ITEM', itemDoc.id, { name: itemDoc.name });
  emitToAdmin('admin:food_updated', { action: 'CREATED', item: hydrated });

  // Only push live to customer apps when restaurant and item are approved & published
  if (restaurant.approvalStatus === 'APPROVED' && hydrated.is_published && hydrated.approval_status === 'APPROVED') {
    emitPublicCatalogEvent('catalog:food_added', { item: hydrated });
  }

  res.status(201).json({ success: true, message: 'Food product saved to MongoDB.', id: itemDoc.id, item: hydrated });
});

exports.updateMenuItem = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const doc = await FoodItem.findOne({ id });
  if (!doc) throw new AppError('Food product not found.', 404);

  const b = req.body;
  if (b.category_id !== undefined) doc.categoryId = Number(b.category_id);
  if (b.restaurant_id !== undefined) doc.restaurantId = Number(b.restaurant_id);
  if (b.section_name !== undefined) doc.sectionName = b.section_name;
  if (b.name !== undefined) doc.name = String(b.name).trim();
  if (b.description !== undefined) doc.description = b.description;
  if (b.price !== undefined) {
    if (Number(b.price) <= 0) throw new AppError('Price must be greater than 0.', 400);
    doc.price = Number(b.price);
  }
  if (b.original_price !== undefined) doc.originalPrice = Number(b.original_price);
  if (b.image_url !== undefined) doc.imageUrl = b.image_url;
  if (b.is_veg !== undefined) doc.isVeg = Boolean(b.is_veg);
  if (b.is_bestseller !== undefined) doc.isBestseller = Boolean(b.is_bestseller);
  if (b.is_featured !== undefined) {
    doc.isFeatured = Boolean(b.is_featured);
    doc.isRecommended = Boolean(b.is_featured);
  }
  if (b.is_published !== undefined) doc.isPublished = Boolean(b.is_published);
  if (b.approval_status !== undefined && ['APPROVED', 'PENDING', 'REJECTED'].includes(b.approval_status)) {
    doc.approvalStatus = b.approval_status;
  }
  if (b.in_stock !== undefined) doc.inStock = Boolean(b.in_stock);

  await doc.save();
  const [restaurant, category] = await Promise.all([
    Restaurant.findOne({ id: doc.restaurantId }).lean(),
    Category.findOne({ id: doc.categoryId }).lean(),
  ]);
  const hydrated = CatalogModel.formatFoodItem(
    doc.toObject(),
    restaurant ? { [restaurant.id]: restaurant } : {},
    category ? { [category.id]: category } : {}
  );

  await AdminModel.logAudit(req.admin, 'MENU_ITEM_UPDATED', 'FOOD_ITEM', id, b);
  emitToAdmin('admin:food_updated', { action: 'UPDATED', item: hydrated });
  emitPublicCatalogEvent('catalog:food_updated', { item: hydrated });

  res.json({ success: true, message: 'Food product updated.', item: hydrated });
});

exports.publishMenuItem = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const doc = await FoodItem.findOne({ id });
  if (!doc) throw new AppError('Food product not found.', 404);
  if (req.body.is_published !== undefined) doc.isPublished = Boolean(req.body.is_published);
  else doc.isPublished = !doc.isPublished;
  if (req.body.approval_status && ['APPROVED', 'PENDING', 'REJECTED'].includes(req.body.approval_status)) {
    doc.approvalStatus = req.body.approval_status;
  }
  await doc.save();

  const [restaurant, category] = await Promise.all([
    Restaurant.findOne({ id: doc.restaurantId }).lean(),
    Category.findOne({ id: doc.categoryId }).lean(),
  ]);
  const hydrated = CatalogModel.formatFoodItem(
    doc.toObject(),
    restaurant ? { [restaurant.id]: restaurant } : {},
    category ? { [category.id]: category } : {}
  );

  await AdminModel.logAudit(req.admin, 'FOOD_PUBLISH_UPDATED', 'FOOD_ITEM', id, {
    is_published: hydrated.is_published,
    approval_status: hydrated.approval_status,
  });
  emitPublicCatalogEvent('catalog:food_updated', { item: hydrated });
  res.json({ success: true, message: 'Product visibility updated.', item: hydrated });
});

exports.deleteMenuItem = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const deleted = await FoodItem.findOneAndDelete({ id }).lean();
  if (!deleted) throw new AppError('Food product not found.', 404);
  await AdminModel.logAudit(req.admin, 'MENU_ITEM_DELETED', 'FOOD_ITEM', id, { name: deleted.name });
  emitPublicCatalogEvent('catalog:food_deleted', { id });
  emitToAdmin('admin:food_updated', { action: 'DELETED', id });
  res.json({ success: true, message: 'Food product deleted.' });
});

exports.listCategories = asyncHandler(async (_req, res) => {
  const categories = await CatalogModel.getCategories();
  res.json({ success: true, categories });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, icon, description, image_url } = req.body;
  if (!name) throw new AppError('Category name is required.', 400);
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const doc = await Category.create({
    id: await nextSequence('categories'),
    name: String(name).trim(),
    slug,
    icon: icon || '🍽️',
    imageUrl: image_url || '',
    description: description || '',
    sortOrder: 99,
  });
  res.status(201).json({ success: true, id: doc.id, category: CatalogModel.formatCategory(doc) });
});

// --- Customers ---
exports.listCustomers = asyncHandler(async (req, res) => {
  const customers = await AdminModel.listCustomers(req.query);
  res.json({ success: true, customers });
});

exports.getCustomerDetails = asyncHandler(async (req, res) => {
  const data = await AdminModel.getCustomerDetails(req.params.id);
  if (!data) throw new AppError('Customer not found.', 404);
  res.json({ success: true, ...data });
});

exports.toggleCustomerBlock = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { is_blocked, reason } = req.body;
  await User.updateOne(
    { id },
    { $set: { isBlocked: Boolean(is_blocked), blockReason: is_blocked ? reason || 'Account suspended by admin.' : '' } }
  );
  await AdminModel.logAudit(req.admin, is_blocked ? 'CUSTOMER_BLOCKED' : 'CUSTOMER_UNBLOCKED', 'USER', id, { reason });
  res.json({ success: true, message: is_blocked ? 'Customer blocked.' : 'Customer unblocked.' });
});

// --- Payments & Finance ---
exports.getFinance = asyncHandler(async (_req, res) => {
  const finance = await AdminModel.getFinanceOverview();
  res.json({ success: true, finance });
});

exports.createRestaurantPayout = asyncHandler(async (req, res) => {
  const { restaurant_id, gross_amount, commission_amount, net_amount, period_label } = req.body;
  if (!restaurant_id || !net_amount) throw new AppError('Restaurant & net amount required.', 400);
  const ref = `RPAY-CB-${Date.now().toString().slice(-6)}`;
  await Settlement.create({
    id: await nextSequence('settlements'),
    entityType: 'RESTAURANT',
    restaurantId: Number(restaurant_id),
    payoutRef: ref,
    grossAmount: Number(gross_amount) || 0,
    commissionAmount: Number(commission_amount) || 0,
    netAmount: Number(net_amount),
    periodLabel: period_label || 'Settlement',
    status: 'SETTLED',
    processedBy: req.admin.email,
  });
  await Transaction.create({
    id: await nextSequence('transactions'),
    referenceId: ref,
    type: 'RESTAURANT_SETTLEMENT',
    restaurantId: Number(restaurant_id),
    amount: Number(net_amount),
    status: 'SETTLED',
    description: `Restaurant payout settled (${ref})`,
  });
  await AdminModel.logAudit(req.admin, 'RESTAURANT_PAYOUT_SETTLED', 'RESTAURANT', restaurant_id, { net_amount, ref });
  res.status(201).json({ success: true, message: `Settlement ${ref} recorded.`, finance: await AdminModel.getFinanceOverview() });
});

// --- Live Map ---
exports.getLiveMap = asyncHandler(async (_req, res) => {
  const [drivers, dashboard] = await Promise.all([
    AdminModel.listDrivers({ filter: 'ONLINE' }),
    AdminModel.getDashboard(),
  ]);
  res.json({ success: true, drivers, activeOrders: dashboard.activeDeliveries });
});

// --- Offers & Promotions ---
exports.listPromotions = asyncHandler(async (_req, res) => {
  const [coupons, banners, rests] = await Promise.all([
    Coupon.find({}).sort({ id: -1 }).lean(),
    Banner.find({}).sort({ sortOrder: 1, id: -1 }).lean(),
    Restaurant.find({}).lean(),
  ]);
  const rMap = Object.fromEntries(rests.map((r) => [r.id, r.name]));
  res.json({
    success: true,
    coupons: coupons.map((c) => ({
      id: c.id,
      code: c.code,
      title: c.title,
      description: c.description,
      discount_type: c.discountType,
      discount_value: c.discountValue,
      max_discount: c.maxDiscount,
      min_order_amount: c.minOrderAmount,
      valid_until: c.validUntil,
      badge_text: c.badgeText,
      usage_limit: c.usageLimit,
      used_count: c.usedCount,
      restaurant_id: c.restaurantId,
      restaurant_name: c.restaurantId ? rMap[c.restaurantId] : null,
      is_active: Boolean(c.isActive),
    })),
    banners: banners.map((b) => ({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      badge: b.badge,
      cta_text: b.ctaText,
      restaurant_id: b.restaurantId,
      coupon_code: b.couponCode,
      image_url: b.imageUrl,
    })),
  });
});

exports.createCoupon = asyncHandler(async (req, res) => {
  const { code, title, description, discount_type, discount_value, max_discount, min_order_amount, valid_until, usage_limit, restaurant_id, badge_text } = req.body;
  if (!code || !title || !discount_value) {
    throw new AppError('Code, title, and discount value are required.', 400);
  }
  const cleanCode = String(code).trim().toUpperCase();
  await Coupon.create({
    id: await nextSequence('coupons'),
    code: cleanCode,
    title: String(title).trim(),
    description: description || String(title).trim(),
    discountType: discount_type === 'PERCENT' ? 'PERCENT' : 'FLAT',
    discountValue: Number(discount_value),
    maxDiscount: Number(max_discount) || 0,
    minOrderAmount: Number(min_order_amount) || 0,
    validUntil: valid_until || '2027-12-31',
    badgeText: badge_text || 'PROMO',
    usageLimit: Number(usage_limit) || 500,
    restaurantId: restaurant_id ? Number(restaurant_id) : null,
    isActive: true,
  });
  await AdminModel.logAudit(req.admin, 'COUPON_CREATED', 'COUPON', cleanCode, { discount_value });
  res.status(201).json({ success: true, message: `Coupon ${cleanCode} created.` });
});

exports.toggleCoupon = asyncHandler(async (req, res) => {
  await Coupon.updateOne({ id: Number(req.params.id) }, { $set: { isActive: Boolean(req.body.is_active) } });
  res.json({ success: true, message: 'Coupon updated.' });
});

exports.deleteCoupon = asyncHandler(async (req, res) => {
  await Coupon.deleteOne({ id: Number(req.params.id) });
  res.json({ success: true, message: 'Coupon deleted.' });
});

exports.createBanner = asyncHandler(async (req, res) => {
  const { title, subtitle, badge, cta_text, restaurant_id, coupon_code, image_url } = req.body;
  if (!title || !subtitle) throw new AppError('Title and subtitle are required.', 400);
  await Banner.create({
    id: await nextSequence('banners'),
    title: String(title).trim(),
    subtitle: String(subtitle).trim(),
    badge: badge || 'PROMOTION',
    ctaText: cta_text || 'Order Now',
    restaurantId: restaurant_id ? Number(restaurant_id) : null,
    couponCode: coupon_code || '',
    imageUrl: image_url || '',
    sortOrder: 10,
  });
  res.status(201).json({ success: true, message: 'Banner published.' });
});

exports.deleteBanner = asyncHandler(async (req, res) => {
  await Banner.deleteOne({ id: Number(req.params.id) });
  res.json({ success: true, message: 'Banner removed.' });
});

// --- Support & Broadcast Notifications ---
exports.listSupport = asyncHandler(async (_req, res) => {
  const [custRows, drvRows, users, drivers] = await Promise.all([
    SupportTicket.find({ source: 'CUSTOMER' }).sort({ id: -1 }).lean(),
    SupportTicket.find({ source: 'DRIVER' }).sort({ id: -1 }).lean(),
    User.find({}).lean(),
    Driver.find({}).lean(),
  ]);
  const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
  const dMap = Object.fromEntries(drivers.map((d) => [d.id, d]));

  res.json({
    success: true,
    customerTickets: custRows.map((t) => ({
      ...t,
      user_name: uMap[t.userId]?.name || '',
      user_phone: uMap[t.userId]?.phone || '',
      admin_reply: t.adminReply,
      created_at: t.createdAt,
    })),
    driverTickets: drvRows.map((t) => ({
      ...t,
      user_name: dMap[t.driverId]?.fullName || '',
      user_phone: dMap[t.driverId]?.phone || '',
      admin_reply: t.adminReply,
      created_at: t.createdAt,
    })),
  });
});

exports.replySupportTicket = asyncHandler(async (req, res) => {
  const { source, id } = req.params;
  const { reply, status } = req.body;
  if (!reply) throw new AppError('Reply message is required.', 400);
  await SupportTicket.updateOne(
    { id: Number(id) },
    { $set: { adminReply: reply.trim(), status: status || 'RESOLVED', repliedAt: new Date() } }
  );
  await AdminModel.logAudit(req.admin, 'SUPPORT_TICKET_REPLIED', source, id, { status: status || 'RESOLVED' });
  res.json({ success: true, message: 'Reply sent and ticket updated.' });
});

exports.listBroadcasts = asyncHandler(async (_req, res) => {
  const broadcasts = await BroadcastNotification.find({}).sort({ id: -1 }).limit(40).lean();
  res.json({
    success: true,
    broadcasts: broadcasts.map((b) => ({
      id: b.id,
      target_audience: b.targetAudience,
      title: b.title,
      message: b.message,
      sent_by: b.sentBy,
      recipients_count: b.recipientsCount,
      created_at: b.createdAt,
    })),
  });
});

exports.sendBroadcastNotification = asyncHandler(async (req, res) => {
  const { target_audience, title, message } = req.body;
  if (!title || !message) throw new AppError('Title and message are required.', 400);
  const audience = ['CUSTOMERS', 'DRIVERS', 'RESTAURANTS', 'ALL'].includes(target_audience)
    ? target_audience
    : 'ALL';

  let count = 0;
  const io = getIO();

  if (audience === 'CUSTOMERS' || audience === 'ALL') {
    const users = await User.find({ role: 'CUSTOMER' }).lean();
    for (const u of users) {
      const n = await NotificationModel.create(u.id, { title, message, type: 'OFFER', recipient_type: 'CUSTOMER' });
      count++;
      if (io) {
        io.to(`user:${u.id}`).emit('notification:received', n);
        io.to(`user:${u.id}`).emit('notification:new', n);
      }
    }
  }
  if (audience === 'DRIVERS' || audience === 'ALL') {
    const drivers = await Driver.find({}).lean();
    for (const d of drivers) {
      const n = await NotificationModel.create(d.id, { title, message, type: 'ALERT', recipient_type: 'DRIVER' });
      count++;
      emitToDriver(d.id, 'driver:notification', n);
    }
  }
  if (audience === 'RESTAURANTS') {
    count = await Restaurant.countDocuments();
  }

  await BroadcastNotification.create({
    id: await nextSequence('broadcastNotifications'),
    targetAudience: audience,
    title: title.trim(),
    message: message.trim(),
    sentBy: req.admin.email,
    recipientsCount: count,
  });

  await AdminModel.logAudit(req.admin, 'NOTIFICATION_BROADCAST', 'NOTIFICATION', audience, { title, count });
  res.status(201).json({ success: true, message: `Broadcast sent to ${count} recipients.` });
});

// --- System Settings, Staff RBAC & Audit Logs ---
exports.getSettings = asyncHandler(async (_req, res) => {
  const settings = await AdminModel.getSettings();
  res.json({ success: true, settings });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const settings = await AdminModel.updateSettings(req.body, req.admin);
  res.json({ success: true, message: 'System settings saved.', settings });
});

exports.listStaff = asyncHandler(async (_req, res) => {
  const rows = await AdminUser.find({}).sort({ id: 1 }).lean();
  res.json({ success: true, staff: rows.map(formatAdmin) });
});

exports.createStaff = asyncHandler(async (req, res) => {
  const { email, password, name, role, phone } = req.body;
  if (!email || !password || !name) throw new AppError('Name, email & password required.', 400);
  const existing = await AdminModel.findByEmail(email);
  if (existing) throw new AppError('Admin with this email already exists.', 409);

  const doc = await AdminUser.create({
    id: await nextSequence('adminUsers'),
    email: email.trim().toLowerCase(),
    passwordHash: AdminModel.hashPassword(password),
    name: name.trim(),
    role: role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'STAFF',
    phone: phone || '',
    isActive: true,
  });
  await AdminModel.logAudit(req.admin, 'ADMIN_STAFF_CREATED', 'ADMIN', doc.id, { email, role });
  res.status(201).json({ success: true, message: 'Staff account created.' });
});

exports.toggleStaffActive = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.admin.id) throw new AppError('You cannot disable your own active account.', 400);
  await AdminUser.updateOne({ id }, { $set: { isActive: Boolean(req.body.is_active) } });
  await AdminModel.logAudit(req.admin, 'ADMIN_STAFF_UPDATED', 'ADMIN', id, { is_active: req.body.is_active });
  res.json({ success: true, message: 'Staff status updated.' });
});

exports.listAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find({}).sort({ id: -1 }).limit(100).lean();
  res.json({
    success: true,
    logs: logs.map((l) => ({
      id: l.id,
      admin_id: l.adminId,
      admin_email: l.adminEmail,
      action: l.action,
      target_type: l.targetType,
      target_id: l.targetId,
      details_json: JSON.stringify(l.details || {}),
      created_at: l.createdAt,
    })),
  });
});
