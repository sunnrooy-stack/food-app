const crypto = require('node:crypto');
const UserModel = require('../models/userModel');
const AddressModel = require('../models/addressModel');
const NotificationModel = require('../models/notificationModel');
const { User } = require('../models/mongoSchemas');
const { signToken, formatUser } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { emitToAdmin, emitToCustomer } = require('../config/socket');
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
    passwordAuthAvailable: true,
  });
});

exports.sendOtp = asyncHandler(async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  if (!/^[6-9]\d{9}$/.test(phone) && !/^\d{10}$/.test(phone)) {
    throw new AppError('Please enter a valid 10-digit mobile number.', 400);
  }

  const otp = String(crypto.randomInt(1000, 10000));
  const session = await UserModel.createOtpSession(phone, otp);

  if (integrations.isOtpProviderConfigured()) {
    const delivery = await integrations.sendRealSmsOtp(phone, otp);
    return res.json({
      success: true,
      otpProviderStatus: 'CONFIGURED',
      message: `OTP sent via ${delivery.provider} to +91 ${phone}`,
      phone,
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
    expiresAt: session.expiresAt,
  });
});

exports.verifyOtp = asyncHandler(async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const otp = String(req.body.otp || '').trim();

  if (!/^\d{10}$/.test(phone)) {
    throw new AppError('Valid 10-digit mobile number is required.', 400);
  }
  if (!/^\d{4}$/.test(otp)) {
    throw new AppError('Please enter the 4-digit OTP code.', 400);
  }

  const result = await UserModel.verifyOtpSession(phone, otp);
  if (!result.ok) {
    throw new AppError(result.reason, 400);
  }

  const { user, isNew } = await UserModel.createOrGetByPhone(phone);
  if (user.is_blocked) {
    throw new AppError(user.block_reason || 'Account restricted by Administrator.', 403);
  }

  if (isNew) {
    await NotificationModel.create(user.id, {
      title: 'Account Created',
      message: 'Welcome! Add a delivery address to get started.',
      type: 'SYSTEM',
    });
    emitToAdmin('admin:new_customer', { customer: user });
  }

  const sessionId = crypto.randomUUID();
  const deviceId = String(req.body.deviceId || req.headers['x-device-id'] || 'web').slice(0, 120);
  const existingUserDoc = await User.findOne({ id: user.id }).select('activeSessionId').lean();
  if (existingUserDoc?.activeSessionId) {
    emitToCustomer(user.id, 'session:invalidated', {
      sessionId: existingUserDoc.activeSessionId,
      message: 'Your account has been logged in on another device. Please log in again.',
    });
  }
  await User.updateOne(
    { id: user.id },
    { $set: { activeSessionId: sessionId, activeDeviceId: deviceId, lastLoginAt: new Date() } }
  );

  const token = signToken(user, sessionId);
  res.json({ success: true, message: 'Login successful', token, sessionId, user, isNew });
});

exports.registerWithPassword = asyncHandler(async (req, res) => {
  const { name, email, phone, password, city } = req.body;
  if (!name || !String(name).trim()) {
    throw new AppError('Full name is required.', 400);
  }
  const cleanEmail = email ? String(email).trim().toLowerCase() : '';
  const cleanPhone = phone ? normalizePhone(phone) : '';
  if (!cleanEmail && !cleanPhone) {
    throw new AppError('Email or 10-digit mobile number is required.', 400);
  }
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new AppError('Please enter a valid email address.', 400);
  }
  if (cleanPhone && !/^\d{10}$/.test(cleanPhone)) {
    throw new AppError('Please enter a valid 10-digit mobile number.', 400);
  }
  if (!password || String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters.', 400);
  }

  const result = await UserModel.registerWithPassword({
    name,
    email: cleanEmail,
    phone: cleanPhone,
    password,
    city,
  });
  if (result.conflict) {
    throw new AppError(result.conflict, 409);
  }

  await NotificationModel.create(result.user.id, {
    title: 'Welcome!',
    message: 'Your customer account is registered cleanly in MongoDB.',
    type: 'SYSTEM',
  });
  emitToAdmin('admin:new_customer', { customer: result.user });

  const token = signToken(result.user);
  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: result.user,
    isNew: true,
  });
});

exports.loginWithPassword = asyncHandler(async (req, res) => {
  const identifier = String(req.body.identifier || req.body.email || req.body.phone || '').trim();
  const password = String(req.body.password || '');
  if (!identifier || !password) {
    throw new AppError('Email/phone and password are required.', 400);
  }

  const isEmail = identifier.includes('@');
  const query = isEmail ? { email: identifier.toLowerCase() } : { phone: normalizePhone(identifier) };
  const doc = await User.findOne(query);
  if (!doc || !doc.passwordHash || !UserModel.verifyPassword(password, doc.passwordHash)) {
    throw new AppError('Invalid credentials.', 401);
  }
  if (doc.isBlocked) {
    throw new AppError(doc.blockReason || 'Account suspended by Administrator.', 403);
  }

  doc.lastLoginAt = new Date();
  await doc.save();
  const user = formatUser(doc);
  const token = signToken(user);

  res.json({
    success: true,
    message: 'Login successful',
    token,
    user,
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  const addresses = await AddressModel.listByUser(req.user.id);
  res.json({
    success: true,
    user: req.user,
    addresses,
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, email, default_city, avatar_url } = req.body;
  if (name !== undefined && !String(name).trim()) {
    throw new AppError('Name cannot be empty.', 400);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    throw new AppError('Please enter a valid email address.', 400);
  }
  const updated = await UserModel.updateProfile(req.user.id, { name, email, default_city, avatar_url });
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: updated,
  });
});
