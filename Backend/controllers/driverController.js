const crypto = require('node:crypto');
const UserModel = require('../models/userModel');
const DriverModel = require('../models/driverModel');
const OrderModel = require('../models/orderModel');
const NotificationModel = require('../models/notificationModel');
const { Driver } = require('../models/mongoSchemas');
const { signDriverToken, formatDriver } = require('../middleware/driverAuth');
const {
  getIO,
  emitOrderLifecycleEvent,
  emitToOrderAndUser,
  emitToDriver,
  emitToAdmin,
} = require('../config/socket');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const integrations = require('../services/integrationsService');

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

exports.getAuthCapabilities = asyncHandler(async (_req, res) => {
  const status = integrations.getIntegrationsStatus();
  res.json({
    success: true,
    otpConfigured: status.otpProvider.configured,
    otpStatus: status.otpProvider.status,
    integrations: status,
  });
});

exports.sendOtp = asyncHandler(async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  if (!/^\d{10}$/.test(phone)) {
    throw new AppError('Please enter a valid 10-digit mobile number.', 400);
  }

  const otp = String(crypto.randomInt(1000, 10000));
  const session = await UserModel.createOtpSession(`DRV:${phone}`, otp);
  const existingDriver = await DriverModel.findByPhone(phone);

  if (integrations.isOtpProviderConfigured()) {
    const delivery = await integrations.sendRealSmsOtp(phone, otp);
    return res.json({
      success: true,
      otpProviderStatus: 'CONFIGURED',
      message: `OTP sent via ${delivery.provider} to +91 ${phone}`,
      phone,
      isRegistered: Boolean(existingDriver),
      expiresAt: session.expiresAt,
    });
  }

  res.json({
    success: true,
    otpProviderStatus: 'NOT CONFIGURED',
    bypassAvailable: true,
    devOtp: otp,
    message: `SMS provider NOT CONFIGURED. Temporary bypass OTP generated for +91 ${phone}.`,
    phone,
    isRegistered: Boolean(existingDriver),
    expiresAt: session.expiresAt,
  });
});

exports.verifyOtp = asyncHandler(async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const otp = String(req.body.otp || '').trim();
  const { full_name, email, city, vehicle_type } = req.body;

  if (!/^\d{10}$/.test(phone)) {
    throw new AppError('Valid 10-digit mobile number is required.', 400);
  }
  if (!/^\d{4}$/.test(otp)) {
    throw new AppError('Please enter the 4-digit OTP.', 400);
  }

  const check = await UserModel.verifyOtpSession(`DRV:${phone}`, otp);
  if (!check.ok) {
    throw new AppError(check.reason, 400);
  }

  const { driver, isNew } = await DriverModel.createOrGetByPhone(phone, {
    full_name,
    email,
    city,
    vehicle_type,
  });

  if (isNew) {
    emitToAdmin('admin:new_driver', { driver });
  }

  const token = signDriverToken(driver);
  const kyc = await DriverModel.getKycState(driver.id);

  res.json({
    success: true,
    message: isNew ? 'Driver registered successfully!' : 'Welcome back, Partner!',
    token,
    driver,
    kyc,
    isNew,
  });
});

exports.registerDriver = asyncHandler(async (req, res) => {
  const { full_name, phone, email, password, city, vehicle_type } = req.body;
  if (!full_name || !String(full_name).trim()) {
    throw new AppError('Full name is required.', 400);
  }
  const cleanEmail = email ? String(email).trim().toLowerCase() : '';
  const cleanPhone = phone ? normalizePhone(phone) : '';
  if (!cleanEmail && !cleanPhone) {
    throw new AppError('Email or 10-digit mobile number is required.', 400);
  }
  if (cleanPhone && !/^\d{10}$/.test(cleanPhone)) {
    throw new AppError('Valid 10-digit mobile number is required.', 400);
  }
  if (!password || String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters.', 400);
  }

  const resReg = await DriverModel.registerWithPassword({
    full_name,
    phone: cleanPhone,
    email: cleanEmail,
    password,
    city,
    vehicle_type,
  });
  if (resReg.conflict) {
    throw new AppError(resReg.conflict, 409);
  }

  const token = signDriverToken(resReg.driver);
  const kyc = await DriverModel.getKycState(resReg.driver.id);
  emitToAdmin('admin:new_driver', { driver: resReg.driver });

  res.status(201).json({
    success: true,
    message: 'Driver account registered successfully.',
    token,
    driver: resReg.driver,
    kyc,
    isNew: true,
  });
});

exports.loginDriver = asyncHandler(async (req, res) => {
  const identifier = String(req.body.identifier || req.body.email || req.body.phone || '').trim();
  const password = String(req.body.password || '');
  if (!identifier || !password) {
    throw new AppError('Email/phone and password are required.', 400);
  }

  const isEmail = identifier.includes('@');
  const query = isEmail ? { email: identifier.toLowerCase() } : { phone: normalizePhone(identifier) };
  const doc = await Driver.findOne(query).lean();
  if (!doc || !doc.passwordHash || !DriverModel.verifyDriverPassword(password, doc.passwordHash)) {
    throw new AppError('Invalid credentials.', 401);
  }

  const driver = formatDriver(doc);
  const token = signDriverToken(driver);
  const kyc = await DriverModel.getKycState(driver.id);

  res.json({
    success: true,
    message: 'Driver login successful.',
    token,
    driver,
    kyc,
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  const [kyc, settings] = await Promise.all([
    DriverModel.getKycState(req.driver.id),
    DriverModel.getSettings(req.driver.id),
  ]);
  res.json({
    success: true,
    driver: req.driver,
    kyc,
    settings,
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { full_name, email, city, profile_photo } = req.body;
  if (
    full_name !== undefined &&
    req.driver?.full_name &&
    String(full_name).trim().toLowerCase() !== String(req.driver.full_name).trim().toLowerCase()
  ) {
    throw new AppError('Registered driver name cannot be edited. Contact Admin for legal name corrections.', 403);
  }
  const driver = await DriverModel.updateProfile(req.driver.id, { email, city, profile_photo });
  res.json({ success: true, message: 'Profile updated.', driver });
});

exports.updateVehicle = asyncHandler(async (req, res) => {
  const { vehicle_type, vehicle_model, vehicle_number, rc_number, license_number } = req.body;
  if (!vehicle_number || !String(vehicle_number).trim()) {
    throw new AppError('Vehicle registration number is required.', 400);
  }
  const driver = await DriverModel.updateVehicle(req.driver.id, {
    vehicle_type,
    vehicle_model,
    vehicle_number,
    rc_number,
    license_number,
  });
  res.json({ success: true, message: 'Vehicle details saved.', driver });
});

exports.getKyc = asyncHandler(async (req, res) => {
  const kyc = await DriverModel.getKycState(req.driver.id);
  res.json({ success: true, kyc });
});

exports.initDigiLocker = asyncHandler(async (req, res) => {
  const { aadhaarNumber, consentGiven } = req.body;
  const result = await DriverModel.initDigiLockerSession(req.driver.id, {
    aadhaarNumber,
    consentGiven: Boolean(consentGiven),
  });
  res.json({ success: true, ...result });
});

exports.completeDigiLocker = asyncHandler(async (req, res) => {
  const { state, code } = req.body;
  if (!state || !code) {
    throw new AppError('Authorization code and state token from DigiLocker are required.', 400);
  }
  const result = await DriverModel.completeDigiLockerCallback(req.driver.id, { state, code });
  emitToAdmin('admin:kyc_updated', { driverId: req.driver.id, type: 'AADHAAR_DIGILOCKER' });
  res.json({ success: true, ...result });
});

exports.verifyPan = asyncHandler(async (req, res) => {
  const { panNumber, consentGiven } = req.body;
  const result = await DriverModel.verifyPanNumber(req.driver.id, {
    panNumber,
    consentGiven: Boolean(consentGiven),
  });
  emitToAdmin('admin:kyc_updated', { driverId: req.driver.id, type: 'PAN' });
  res.json({ success: true, ...result });
});

exports.uploadKycDocument = asyncHandler(async (req, res) => {
  const { doc_type, doc_number, file_base64, file_name } = req.body;
  if (!doc_type) {
    throw new AppError('doc_type is required.', 400);
  }
  const kyc = await DriverModel.uploadDocument(req.driver.id, {
    doc_type,
    doc_number,
    file_base64,
    file_name: req.file?.originalname || file_name,
    buffer: req.file?.buffer,
    mimeType: req.file?.mimetype,
  });
  res.json({ success: true, message: `${doc_type} uploaded securely.`, kyc });
});

exports.getProtectedDocumentFile = asyncHandler(async (req, res) => {
  const fileInfo = await DriverModel.getDocumentFile(req.driver.id, req.params.docType);
  if (!fileInfo) {
    throw new AppError('Document file not found.', 404);
  }
  if (fileInfo.externalUrl) {
    return res.redirect(fileInfo.externalUrl);
  }
  res.setHeader('Content-Type', fileInfo.mimeType);
  res.setHeader('Cache-Control', 'private, no-store');
  res.sendFile(fileInfo.fullPath);
});

exports.saveBankAccount = asyncHandler(async (req, res) => {
  const { account_holder, bank_name, account_number, ifsc_code, upi_id } = req.body;
  if (!account_holder || !account_number || !ifsc_code) {
    throw new AppError('Account holder, account number, and IFSC code are required.', 400);
  }
  const kyc = await DriverModel.saveBankAccount(req.driver.id, {
    account_holder,
    bank_name,
    account_number,
    ifsc_code,
    upi_id,
  });
  res.json({ success: true, message: 'Bank account details saved securely.', kyc });
});

exports.submitKyc = asyncHandler(async (req, res) => {
  const kyc = await DriverModel.submitKycForReview(req.driver.id);
  const driver = await DriverModel.findById(req.driver.id);
  emitToAdmin('admin:kyc_submitted', { driver, kyc });
  res.json({ success: true, message: 'KYC submitted for admin review.', driver, kyc });
});

exports.bypassKyc = asyncHandler(async (req, res) => {
  const { Driver } = require('../models/mongoSchemas');
  await Driver.updateOne({ id: req.driver.id }, { $set: { kycStatus: 'APPROVED' } });
  const [driver, kyc] = await Promise.all([
    DriverModel.findById(req.driver.id),
    DriverModel.getKycState(req.driver.id),
  ]);
  emitToDriver(req.driver.id, 'driver:kyc_updated', { driver, kyc });
  res.json({
    success: true,
    message: 'Temporary KYC bypass enabled. You can now Go Online.',
    driver,
    kyc,
  });
});

exports.toggleOnline = asyncHandler(async (req, res) => {
  const { is_online, lat, lng } = req.body;
  if (Boolean(is_online)) {
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (!Number.isFinite(numLat) || !Number.isFinite(numLng) || numLat < -90 || numLat > 90 || numLng < -180 || numLng > 180) {
      return res.status(400).json({
        success: false,
        status: 'OFFLINE',
        error: 'GPS_LOCATION_REQUIRED',
        message: 'Enable device location before going online.',
      });
    }
  }
  const driver = await DriverModel.setOnlineStatus(req.driver.id, Boolean(is_online));
  const io = getIO();
  if (io) {
    io.to(`driver:${driver.id}`).emit('driver:availability', { is_online: driver.is_online });
    if (driver.is_online && driver.kyc_status === 'APPROVED') {
      io.in(`driver:${driver.id}`).socketsJoin('drivers:online');
    } else {
      io.in(`driver:${driver.id}`).socketsLeave('drivers:online');
    }
  }
  res.json({
    success: true,
    message: driver.is_online ? 'You are now ONLINE and ready for orders.' : 'You are now OFFLINE.',
    driver,
  });
});

exports.getDashboard = asyncHandler(async (req, res) => {
  const dashboard = await DriverModel.getDashboardStats(req.driver.id);
  res.json({ success: true, dashboard });
});

exports.listAvailableOrders = asyncHandler(async (req, res) => {
  const requests = await DriverModel.listAvailableRequests(req.driver.id);
  res.json({ success: true, requests });
});

exports.acceptOrder = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const order = await DriverModel.acceptOrder(req.driver.id, orderId);
  const fullCustomerOrder = await OrderModel.getById(orderId);

  const notif = await NotificationModel.create(fullCustomerOrder.user_id, {
    title: 'Delivery Partner Assigned',
    message: `${req.driver.full_name} accepted order ${fullCustomerOrder.order_number} and is heading to ${fullCustomerOrder.restaurant_name}.`,
    type: 'ORDER',
    order_id: orderId,
  });

  emitOrderLifecycleEvent(fullCustomerOrder);
  emitToDriver(req.driver.id, 'driver:order_assigned', { order });
  const io = getIO();
  if (io) {
    io.to(`user:${fullCustomerOrder.user_id}`).emit('notification:received', notif);
    io.to(`user:${fullCustomerOrder.user_id}`).emit('notification:new', notif);
    io.to('drivers:online').emit('driver:order_claimed', { orderId });
  }

  res.json({ success: true, message: 'Order accepted!', order });
});

exports.rejectOrder = asyncHandler(async (req, res) => {
  const result = await DriverModel.rejectOrder(req.driver.id, Number(req.params.id));
  res.json({ success: true, ...result });
});

exports.getOrderDetails = asyncHandler(async (req, res) => {
  const order = await DriverModel.getOrderByIdForDriver(req.driver.id, Number(req.params.id));
  if (!order) {
    throw new AppError('Order not found or not assigned to you.', 404);
  }
  res.json({ success: true, order });
});

exports.confirmPickup = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const order = await DriverModel.confirmPickup(req.driver.id, orderId);
  const fullCustomerOrder = await OrderModel.getById(orderId);

  const notif = await NotificationModel.create(fullCustomerOrder.user_id, {
    title: 'Order Picked Up!',
    message: `${req.driver.full_name} picked up your order ${fullCustomerOrder.order_number} and is on the way!`,
    type: 'ORDER',
    order_id: orderId,
  });

  emitOrderLifecycleEvent(fullCustomerOrder);
  const io = getIO();
  if (io) {
    io.to(`user:${fullCustomerOrder.user_id}`).emit('notification:received', notif);
    io.to(`user:${fullCustomerOrder.user_id}`).emit('notification:new', notif);
  }

  res.json({ success: true, message: 'Pickup confirmed! Navigate to customer.', order });
});

exports.updateLocation = asyncHandler(async (req, res) => {
  const { lat, lng, orderId, progress, eta_minutes, accuracy, speed } = req.body;
  if (lat === undefined || lng === undefined) {
    throw new AppError('lat and lng are required.', 400);
  }
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) {
    throw new AppError('Valid numeric lat and lng are required.', 400);
  }

  const activeOrder = orderId
    ? await DriverModel.getOrderByIdForDriver(req.driver.id, Number(orderId))
    : await DriverModel.getActiveOrder(req.driver.id);

  const driver = await DriverModel.updateLocation(req.driver.id, numLat, numLng, {
    orderId: activeOrder?.id || null,
    progress,
    eta_minutes: eta_minutes ?? activeOrder?.eta_minutes,
    accuracy,
    speed,
  });

  const payload = {
    driverId: req.driver.id,
    orderId: activeOrder ? activeOrder.id : null,
    lat: numLat,
    lng: numLng,
    location: { lat: numLat, lng: numLng },
    progress: progress ?? null,
    eta_minutes: eta_minutes ?? activeOrder?.eta_minutes ?? null,
    timestamp: new Date().toISOString(),
  };

  emitToAdmin('admin:driver_location', payload);
  emitToDriver(req.driver.id, 'driver:location_update', payload);
  if (activeOrder) {
    emitToOrderAndUser(activeOrder.id, activeOrder.user_id, 'driver:location_updated', payload);
    emitToOrderAndUser(activeOrder.id, activeOrder.user_id, 'order:location', payload);
  }

  res.json({ success: true, location: { lat: driver.current_lat, lng: driver.current_lng } });
});

exports.completeDelivery = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const { otp } = req.body;
  const result = await DriverModel.completeDelivery(req.driver.id, orderId, otp);

  const fullCustomerOrder = await OrderModel.getById(orderId);
  const notif = await NotificationModel.create(fullCustomerOrder.user_id, {
    title: 'Order Delivered!',
    message: `Order ${fullCustomerOrder.order_number} has been delivered via OTP verification.`,
    type: 'ORDER',
    order_id: orderId,
  });

  emitOrderLifecycleEvent(fullCustomerOrder);
  emitToDriver(req.driver.id, 'driver:earning_updated', { earning: result.earning, orderId });
  if (fullCustomerOrder.payment_method === 'COD') {
    emitToAdmin('admin:payment_updated', {
      orderId,
      status: 'PAID',
      method: 'COD',
      amount: fullCustomerOrder.total_amount,
    });
  }
  const io = getIO();
  if (io) {
    io.to(`user:${fullCustomerOrder.user_id}`).emit('notification:received', notif);
    io.to(`user:${fullCustomerOrder.user_id}`).emit('notification:new', notif);
  }

  res.json({
    success: true,
    message: `Delivery completed! ₹${result.earning.total_earning} credited to your earnings.`,
    ...result,
  });
});

exports.getEarnings = asyncHandler(async (req, res) => {
  const period = req.query.period || 'daily';
  const data = await DriverModel.getEarnings(req.driver.id, period);
  res.json({ success: true, ...data });
});

exports.getPayouts = asyncHandler(async (req, res) => {
  const data = await DriverModel.getPayouts(req.driver.id);
  res.json({ success: true, ...data });
});

exports.requestWithdrawal = asyncHandler(async (req, res) => {
  const data = await DriverModel.requestWithdrawal(req.driver.id);
  res.json({ success: true, message: 'Withdrawal settled cleanly!', ...data });
});

exports.getDeliveryHistory = asyncHandler(async (req, res) => {
  const deliveries = await DriverModel.getDeliveryHistory(req.driver.id);
  res.json({ success: true, deliveries });
});

exports.getIncentives = asyncHandler(async (req, res) => {
  const incentives = await DriverModel.getIncentives(req.driver.id);
  res.json({ success: true, incentives });
});

exports.listNotifications = asyncHandler(async (req, res) => {
  const data = await DriverModel.listNotifications(req.driver.id);
  res.json({ success: true, ...data });
});

exports.markNotificationRead = asyncHandler(async (req, res) => {
  const data = await DriverModel.markNotificationRead(req.driver.id, Number(req.params.id));
  res.json({ success: true, ...data });
});

exports.markAllNotificationsRead = asyncHandler(async (req, res) => {
  const data = await DriverModel.markAllNotificationsRead(req.driver.id);
  res.json({ success: true, ...data });
});

exports.listSupportTickets = asyncHandler(async (req, res) => {
  const tickets = await DriverModel.listSupportTickets(req.driver.id);
  res.json({ success: true, tickets });
});

exports.createSupportTicket = asyncHandler(async (req, res) => {
  const { order_id, category, subject, message } = req.body;
  if (!subject || !message) {
    throw new AppError('Subject and message are required.', 400);
  }
  const ticket = await DriverModel.createSupportTicket(req.driver.id, {
    order_id,
    category: category || 'Delivery Issue',
    subject,
    message,
  });
  res.status(201).json({ success: true, message: 'Support ticket submitted.', ticket });
});

exports.getSettings = asyncHandler(async (req, res) => {
  const settings = await DriverModel.getSettings(req.driver.id);
  res.json({ success: true, settings });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const settings = await DriverModel.updateSettings(req.driver.id, req.body);
  res.json({ success: true, message: 'Settings saved.', settings });
});
