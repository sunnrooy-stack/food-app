const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {
  Driver,
  DriverKYC,
  DriverLocation,
  Order,
  OrderItem,
  Restaurant,
  User,
  Payment,
  Transaction,
  Settlement,
  Notification,
  SupportTicket,
  nextSequence,
} = require('./mongoSchemas');
const { formatDriver } = require('../middleware/driverAuth');
const { hashPassword, verifyPassword } = require('./userModel');
const integrations = require('../services/integrationsService');

const KYC_DOC_CATALOG = [
  { type: 'DRIVING_LICENSE', title: 'Driving Licence', subtitle: 'Front clear photo of valid DL' },
  { type: 'VEHICLE_RC', title: 'Bike Registration Certificate (RC)', subtitle: 'Clear photo of valid vehicle RC' },
  { type: 'PROFILE_PHOTO', title: 'Selfie / Profile Photo', subtitle: 'Live clear portrait for rider ID verification' },
];

function hydrateDriverOrder(orderDoc, restaurantDoc, customerDoc, itemsDocs) {
  if (!orderDoc) return null;
  const addr = orderDoc.addressSnapshot || {};
  return {
    id: orderDoc.id,
    order_number: orderDoc.orderNumber,
    user_id: orderDoc.userId,
    restaurant_id: orderDoc.restaurantId,
    driver_id: orderDoc.driverId,
    status: orderDoc.status,
    restaurant_name: restaurantDoc?.name || 'Restaurant',
    restaurant_address: restaurantDoc?.address || '',
    restaurant_phone: restaurantDoc?.ownerPhone || '',
    restaurant_lat: restaurantDoc?.lat ?? null,
    restaurant_lng: restaurantDoc?.lng ?? null,
    customer_name: addr.recipient_name || customerDoc?.name || 'Customer',
    customer_phone: addr.phone || customerDoc?.phone || '',
    customer_address: addr.full_address || '',
    customer_landmark: addr.landmark || '',
    customer_city: addr.city || '',
    customer_lat: addr.lat ?? null,
    customer_lng: addr.lng ?? null,
    delivery_instructions: orderDoc.deliveryInstructions || '',
    total_amount: orderDoc.totalAmount,
    payment_method: orderDoc.paymentMethod,
    payment_status: orderDoc.paymentStatus,
    distance_km: orderDoc.distanceKm || 2.5,
    eta_minutes: orderDoc.etaMinutes || 20,
    driver_earning: orderDoc.driverEarning || 55,
    items: (itemsDocs || []).map((i) => ({
      id: i.id,
      name: i.name,
      quantity: i.quantity,
      unit_price: i.unitPrice,
      is_veg: Boolean(i.isVeg),
    })),
    created_at: orderDoc.createdAt,
    accepted_at: orderDoc.acceptedAt,
    picked_up_at: orderDoc.pickedUpAt,
    delivered_at: orderDoc.deliveredAt,
  };
}

exports.findById = async (id) => {
  const doc = await Driver.findOne({ id: Number(id) }).lean();
  return formatDriver(doc);
};

exports.findByPhone = async (phone) => {
  const doc = await Driver.findOne({ phone: String(phone).trim() }).lean();
  return formatDriver(doc);
};

exports.findByEmail = async (email) => {
  return Driver.findOne({ email: String(email || '').trim().toLowerCase() }).lean();
};

async function ensureKycDoc(driverId) {
  let kyc = await DriverKYC.findOne({ driverId: Number(driverId) }).lean();
  if (!kyc) {
    kyc = await DriverKYC.create({
      id: await nextSequence('driverKYC'),
      driverId: Number(driverId),
      documents: KYC_DOC_CATALOG.map((c) => ({ docType: c.type, status: 'NOT_UPLOADED' })),
    });
    kyc = kyc.toObject();
  }
  return kyc;
}

exports.createOrGetByPhone = async (phone, extra = {}) => {
  let doc = await Driver.findOne({ phone: String(phone).trim() });
  let isNew = false;
  if (!doc) {
    isNew = true;
    doc = await Driver.create({
      id: await nextSequence('drivers'),
      phone: String(phone).trim(),
      fullName: extra.full_name?.trim() || `Partner ${String(phone).slice(-4)}`,
      email: extra.email ? String(extra.email).trim().toLowerCase() : undefined,
      city: extra.city || 'Bengaluru',
      vehicleType: extra.vehicle_type || 'Bike',
      kycStatus: 'NOT_SUBMITTED',
      isOnline: false,
    });
  }
  await ensureKycDoc(doc.id);
  return { driver: formatDriver(doc), isNew };
};

exports.registerWithPassword = async ({ full_name, phone, email, password, city, vehicle_type }) => {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').trim();
  if (cleanEmail && (await Driver.findOne({ email: cleanEmail }).lean())) {
    return { conflict: 'A driver account with this email already exists.' };
  }
  if (cleanPhone && (await Driver.findOne({ phone: cleanPhone }).lean())) {
    return { conflict: 'A driver account with this phone number already exists.' };
  }

  const doc = await Driver.create({
    id: await nextSequence('drivers'),
    phone: cleanPhone || undefined,
    email: cleanEmail || undefined,
    passwordHash: hashPassword(password),
    fullName: String(full_name || '').trim(),
    city: String(city || 'Bengaluru').trim(),
    vehicleType: vehicle_type || 'Bike',
    kycStatus: 'NOT_SUBMITTED',
    isOnline: false,
  });
  await ensureKycDoc(doc.id);
  return { driver: formatDriver(doc), isNew: true };
};

exports.verifyDriverPassword = verifyPassword;

exports.updateProfile = async (driverId, { full_name, email, city, profile_photo }) => {
  const doc = await Driver.findOne({ id: Number(driverId) });
  if (!doc) return null;
  if (full_name !== undefined) doc.fullName = String(full_name).trim();
  if (email !== undefined) doc.email = email ? String(email).trim().toLowerCase() : undefined;
  if (city !== undefined) doc.city = String(city).trim();
  if (profile_photo !== undefined) doc.profilePhoto = String(profile_photo).trim();
  await doc.save();
  return formatDriver(doc);
};

exports.updateVehicle = async (driverId, { vehicle_type, vehicle_model, vehicle_number, rc_number, license_number }) => {
  const doc = await Driver.findOne({ id: Number(driverId) });
  if (!doc) return null;
  if (vehicle_type !== undefined) doc.vehicleType = vehicle_type;
  if (vehicle_model !== undefined) doc.vehicleModel = vehicle_model;
  if (vehicle_number !== undefined) doc.vehicleNumber = String(vehicle_number).toUpperCase();
  if (rc_number !== undefined) doc.rcNumber = String(rc_number).toUpperCase();
  if (license_number !== undefined) doc.licenseNumber = String(license_number).toUpperCase();
  await doc.save();
  return formatDriver(doc);
};

exports.getKycState = async (driverId) => {
  const driver = await Driver.findOne({ id: Number(driverId) }).lean();
  const kyc = await ensureKycDoc(driverId);

  const byType = Object.fromEntries((kyc.documents || []).map((d) => [d.docType, d]));
  const checklist = KYC_DOC_CATALOG.map((meta) => {
    const doc = byType[meta.type] || {};
    return {
      type: meta.type,
      title: meta.title,
      subtitle: meta.subtitle,
      doc_number: doc.docNumber || '',
      has_file: Boolean(doc.fileUrl || doc.filePath),
      storage_provider: doc.storageProvider || 'LOCAL',
      status: doc.status || 'NOT_UPLOADED',
      rejection_reason: doc.rejectionReason || '',
      uploaded_at: doc.uploadedAt || null,
    };
  });

  const documents = [
    {
      doc_type: 'AADHAAR',
      doc_number: kyc.aadhaarMasked || '',
      status: kyc.aadhaarVerified ? 'VERIFIED' : kyc.aadhaarStatus === 'PENDING' ? 'PENDING' : 'MISSING',
      integration_status: integrations.isDigiLockerConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
      verified_at: kyc.digilockerVerifiedAt || null,
    },
    {
      doc_type: 'PAN',
      doc_number: kyc.panMasked || '',
      status: kyc.panVerified ? 'VERIFIED' : kyc.panStatus === 'FAILED' ? 'FAILED' : 'MISSING',
      integration_status: integrations.isPanProviderConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
      verified_at: kyc.panVerifiedAt || null,
    },
    ...(kyc.documents || []).map((d) => ({
      doc_type: d.docType,
      doc_number: d.docNumber || '',
      status: d.status || 'NOT_UPLOADED',
      rejection_note: d.rejectionReason || '',
      file_url: d.fileUrl || '',
      uploaded_at: d.uploadedAt || null,
    })),
  ];

  const accNum = kyc.bankAccount?.accountNumber || '';
  const bankAccount = accNum
    ? {
        account_holder: kyc.bankAccount?.accountHolder || '',
        bank_name: kyc.bankAccount?.bankName || '',
        account_last4: accNum.slice(-4),
        ifsc_code: kyc.bankAccount?.ifscCode || '',
        upi_id: kyc.bankAccount?.upiId || '',
        verified: Boolean(kyc.bankAccount?.verified),
      }
    : null;

  return {
    kyc_status: driver?.kycStatus || 'NOT_SUBMITTED',
    aadhaar: {
      status: kyc.aadhaarStatus,
      verified: Boolean(kyc.aadhaarVerified),
      masked: kyc.aadhaarMasked || '',
      name_match: kyc.aadhaarNameMatch || '',
      digilocker_ref: kyc.digilockerReference || '',
      verified_at: kyc.digilockerVerifiedAt || null,
      integration_status: integrations.isDigiLockerConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
    },
    pan: {
      status: kyc.panStatus,
      verified: Boolean(kyc.panVerified),
      masked: kyc.panMasked || '',
      name_match: kyc.panNameMatch || '',
      reference: kyc.panReference || '',
      verified_at: kyc.panVerifiedAt || null,
      integration_status: integrations.isPanProviderConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
    },
    documents,
    checklist,
    bankAccount,
    bank: {
      account_holder: kyc.bankAccount?.accountHolder || '',
      bank_name: kyc.bankAccount?.bankName || '',
      account_number: accNum,
      ifsc_code: kyc.bankAccount?.ifscCode || '',
      upi_id: kyc.bankAccount?.upiId || '',
      verified: Boolean(kyc.bankAccount?.verified),
    },
    vehicle: {
      vehicle_type: driver?.vehicleType || '',
      vehicle_model: driver?.vehicleModel || '',
      vehicle_number: driver?.vehicleNumber || '',
    },
    rejection_reason: kyc.rejectionReason || '',
    submitted_at: kyc.submittedAt || null,
    reviewed_at: kyc.reviewedAt || null,
    allUploaded: checklist.every((c) => c.status !== 'NOT_UPLOADED'),
    canSubmit: Boolean(checklist.every((c) => c.has_file) && accNum),
  };
};

exports.initDigiLockerSession = async (driverId, { aadhaarNumber, consentGiven }) => {
  if (!consentGiven) {
    const err = new Error('Explicit user consent is required before connecting DigiLocker.');
    err.statusCode = 400;
    throw err;
  }
  const state = crypto.randomBytes(16).toString('hex');
  const authorizeUrl = integrations.getDigiLockerAuthUrl(state); // throws 503 NOT CONFIGURED if unset
  await DriverKYC.updateOne(
    { driverId: Number(driverId) },
    {
      $set: {
        aadhaarStatus: 'PENDING',
        digilockerState: state,
        aadhaarMasked: aadhaarNumber ? `XXXX-XXXX-${String(aadhaarNumber).slice(-4)}` : '',
      },
    }
  );
  return { authorizeUrl, state };
};

exports.completeDigiLockerCallback = async (driverId, { code, state }) => {
  const kyc = await DriverKYC.findOne({ driverId: Number(driverId) });
  if (!kyc || kyc.digilockerState !== state) {
    const err = new Error('Invalid DigiLocker state token.');
    err.statusCode = 400;
    throw err;
  }
  const tokenData = await integrations.exchangeDigiLockerCode(code);
  kyc.aadhaarStatus = 'VERIFIED';
  kyc.aadhaarVerified = true;
  kyc.digilockerReference = tokenData.digilockerid || `DLK-${Date.now()}`;
  kyc.digilockerVerifiedAt = new Date();
  await kyc.save();
  return { kyc: await exports.getKycState(driverId) };
};

exports.verifyPanNumber = async (driverId, { panNumber, consentGiven }) => {
  const cleanPan = String(panNumber || '').trim().toUpperCase();
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
    const err = new Error('Invalid PAN format (expected AAAAA9999A).');
    err.statusCode = 400;
    throw err;
  }
  if (!consentGiven) {
    const err = new Error('Explicit consent is required for PAN verification.');
    err.statusCode = 400;
    throw err;
  }
  const data = await integrations.verifyPanWithProvider(cleanPan); // throws 503 NOT CONFIGURED if unset
  const driver = await Driver.findOne({ id: Number(driverId) }).lean();
  const maskedPan = `${cleanPan.slice(0, 2)}XXXXX${cleanPan.slice(-3)}`;

  await DriverKYC.updateOne(
    { driverId: Number(driverId) },
    {
      $set: {
        panStatus: 'VERIFIED',
        panVerified: true,
        panMasked: maskedPan,
        panNameMatch: data.full_name || driver?.fullName || '',
        panReference: data.reference_id || `PAN-${Date.now()}`,
        panVerifiedAt: new Date(),
      },
    }
  );
  return { verified: true, kyc: await exports.getKycState(driverId) };
};

exports.uploadDocument = async (driverId, { doc_type, doc_number, file_base64, file_name, buffer, mimeType }) => {
  const validTypes = KYC_DOC_CATALOG.map((d) => d.type);
  if (!validTypes.includes(doc_type)) {
    const err = new Error('Invalid document type.');
    err.statusCode = 400;
    throw err;
  }

  let fileBuffer = buffer || null;
  let finalMime = mimeType || 'image/jpeg';
  if (!fileBuffer && file_base64) {
    const match = String(file_base64).match(/^data:([^;]+);base64,(.+)$/);
    finalMime = match ? match[1] : finalMime;
    const rawB64 = match ? match[2] : file_base64;
    fileBuffer = Buffer.from(rawB64, 'base64');
  }
  if (!fileBuffer || fileBuffer.length < 32) {
    const err = new Error('Please upload a valid image file.');
    err.statusCode = 400;
    throw err;
  }

  const uploaded = await integrations.uploadMediaBuffer(fileBuffer, {
    folder: `kyc/driver_${driverId}_${doc_type.toLowerCase()}`,
    filename: file_name || `${doc_type.toLowerCase()}.jpg`,
    mimeType: finalMime,
    isPublic: false,
  });

  const kyc = await DriverKYC.findOne({ driverId: Number(driverId) });
  const docs = kyc.documents || [];
  const idx = docs.findIndex((d) => d.docType === doc_type);
  const entry = {
    docType: doc_type,
    docNumber: doc_number || '',
    filePath: uploaded.filePath,
    fileUrl: uploaded.url,
    storageProvider: uploaded.storageProvider,
    mimeType: uploaded.mimeType,
    status: 'PENDING_REVIEW',
    rejectionReason: '',
    uploadedAt: new Date(),
  };
  if (idx >= 0) docs[idx] = entry;
  else docs.push(entry);

  kyc.documents = docs;
  await kyc.save();

  if (doc_type === 'PROFILE_PHOTO' && uploaded.url) {
    await Driver.updateOne({ id: Number(driverId) }, { $set: { profilePhoto: uploaded.url } });
  }
  return exports.getKycState(driverId);
};

exports.getDocumentFile = async (driverId, docType) => {
  const kyc = await DriverKYC.findOne({ driverId: Number(driverId) }).lean();
  const doc = (kyc?.documents || []).find((d) => d.docType === docType);
  if (!doc || !doc.filePath) return null;
  if (doc.filePath.startsWith('http://') || doc.filePath.startsWith('https://')) {
    return { externalUrl: doc.filePath, mimeType: doc.mimeType || 'image/jpeg' };
  }
  if (!fs.existsSync(doc.filePath)) return null;
  return { fullPath: path.resolve(doc.filePath), mimeType: doc.mimeType || 'image/jpeg' };
};

exports.saveBankAccount = async (driverId, { account_holder, bank_name, account_number, ifsc_code, upi_id }) => {
  await DriverKYC.updateOne(
    { driverId: Number(driverId) },
    {
      $set: {
        bankAccount: {
          accountHolder: String(account_holder).trim(),
          bankName: String(bank_name || '').trim(),
          accountNumber: String(account_number).trim(),
          ifscCode: String(ifsc_code).trim().toUpperCase(),
          upiId: String(upi_id || '').trim(),
          verified: false,
        },
      },
    }
  );
  return exports.getKycState(driverId);
};

exports.submitKycForReview = async (driverId) => {
  const state = await exports.getKycState(driverId);
  const missing = state.checklist.filter((c) => !c.has_file);
  if (missing.length) {
    const err = new Error(`Please upload: ${missing.map((m) => m.title).join(', ')}`);
    err.statusCode = 400;
    throw err;
  }
  await Driver.updateOne({ id: Number(driverId) }, { $set: { kycStatus: 'PENDING' } });
  await DriverKYC.updateOne({ driverId: Number(driverId) }, { $set: { submittedAt: new Date(), rejectionReason: '' } });
  return exports.getKycState(driverId);
};

exports.setOnlineStatus = async (driverId, isOnline) => {
  const driver = await Driver.findOne({ id: Number(driverId) });
  if (!driver) return null;
  if (isOnline && driver.kycStatus !== 'APPROVED') {
    const err = new Error('KYC approval by Admin is required before going online.');
    err.statusCode = 403;
    throw err;
  }
  driver.isOnline = Boolean(isOnline);
  await driver.save();
  return formatDriver(driver);
};

exports.getDashboardStats = async (driverId) => {
  const driver = await exports.findById(driverId);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [todayOrders, activeOrderDoc, allCompleted, earningTxns] = await Promise.all([
    Order.find({
      driverId: Number(driverId),
      status: 'DELIVERED',
      deliveredAt: { $gte: startOfToday },
    }).lean(),
    Order.findOne({
      driverId: Number(driverId),
      status: { $nin: ['DELIVERED', 'CANCELLED'] },
    })
      .sort({ id: -1 })
      .lean(),
    Order.find({ driverId: Number(driverId), status: 'DELIVERED' }).lean(),
    Transaction.find({ driverId: Number(driverId), type: 'DRIVER_EARNING', status: 'SUCCESS' }).lean(),
  ]);

  const todayEarnings = todayOrders.reduce((s, o) => s + Number(o.driverEarning || 0), 0);
  const todayDistance = Number(todayOrders.reduce((s, o) => s + Number(o.distanceKm || 0), 0).toFixed(1));
  const totalWalletEarned = earningTxns.reduce((s, t) => s + Number(t.amount || 0), 0);
  const settledPayouts = await Settlement.find({ driverId: Number(driverId), entityType: 'DRIVER' }).lean();
  const totalSettled = settledPayouts.reduce((s, p) => s + Number(p.netAmount || 0), 0);

  let activeOrder = null;
  if (activeOrderDoc) {
    const [rest, cust, items] = await Promise.all([
      Restaurant.findOne({ id: activeOrderDoc.restaurantId }).lean(),
      User.findOne({ id: activeOrderDoc.userId }).lean(),
      OrderItem.find({ orderId: activeOrderDoc.id }).lean(),
    ]);
    activeOrder = hydrateDriverOrder(activeOrderDoc, rest, cust, items);
  }

  return {
    driver,
    todayEarnings,
    todayDeliveries: todayOrders.length,
    todayIncentives: 0,
    todayDistanceKm: todayDistance,
    totalDeliveries: allCompleted.length,
    walletBalance: Math.max(0, totalWalletEarned - totalSettled),
    activeOrder,
  };
};

exports.listAvailableRequests = async (driverId) => {
  const driver = await Driver.findOne({ id: Number(driverId) }).lean();
  if (!driver || !driver.isOnline || driver.kycStatus !== 'APPROVED') {
    return [];
  }

  const orders = await Order.find({
    driverId: null,
    status: { $in: ['PLACED', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP'] },
    rejectedByDrivers: { $ne: Number(driverId) },
  })
    .sort({ id: -1 })
    .limit(20)
    .lean();

  if (!orders.length) return [];
  const restIds = [...new Set(orders.map((o) => o.restaurantId))];
  const userIds = [...new Set(orders.map((o) => o.userId))];
  const orderIds = orders.map((o) => o.id);
  const [restaurants, users, allItems] = await Promise.all([
    Restaurant.find({ id: { $in: restIds } }).lean(),
    User.find({ id: { $in: userIds } }).lean(),
    OrderItem.find({ orderId: { $in: orderIds } }).lean(),
  ]);
  const rMap = Object.fromEntries(restaurants.map((r) => [r.id, r]));
  const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
  const iMap = {};
  for (const it of allItems) {
    if (!iMap[it.orderId]) iMap[it.orderId] = [];
    iMap[it.orderId].push(it);
  }
  return orders.map((o) => hydrateDriverOrder(o, rMap[o.restaurantId], uMap[o.userId], iMap[o.id] || []));
};

exports.acceptOrder = async (driverId, orderId) => {
  const driver = await Driver.findOne({ id: Number(driverId) }).lean();
  if (!driver || driver.kycStatus !== 'APPROVED') {
    const err = new Error('Only KYC-approved drivers can accept orders.');
    err.statusCode = 403;
    throw err;
  }

  const riderSnapshot = {
    name: driver.fullName,
    phone: driver.phone ? `+91 ${driver.phone}` : '',
    vehicle: `${driver.vehicleModel || driver.vehicleType} • ${driver.vehicleNumber || 'Verified'}`,
    rating: driver.rating || 5.0,
  };

  // Atomic check-and-assign prevents double acceptance
  const updated = await Order.findOneAndUpdate(
    {
      id: Number(orderId),
      driverId: null,
      status: { $nin: ['DELIVERED', 'CANCELLED'] },
    },
    {
      $set: {
        driverId: Number(driverId),
        riderSnapshot,
        status: 'CONFIRMED',
        acceptedAt: new Date(),
      },
      $push: {
        statusHistory: {
          status: 'CONFIRMED',
          note: `${driver.fullName} accepted delivery and is heading to restaurant.`,
          createdAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' }
  ).lean();

  if (!updated) {
    const err = new Error('Order is no longer available or already claimed by another driver.');
    err.statusCode = 409;
    throw err;
  }

  return exports.getOrderByIdForDriver(driverId, orderId);
};

exports.rejectOrder = async (driverId, orderId) => {
  await Order.updateOne({ id: Number(orderId) }, { $addToSet: { rejectedByDrivers: Number(driverId) } });
  return { rejected: true, orderId: Number(orderId) };
};

exports.getOrderByIdForDriver = async (driverId, orderId) => {
  const order = await Order.findOne({ id: Number(orderId), driverId: Number(driverId) }).lean();
  if (!order) return null;
  const [rest, cust, items] = await Promise.all([
    Restaurant.findOne({ id: order.restaurantId }).lean(),
    User.findOne({ id: order.userId }).lean(),
    OrderItem.find({ orderId: order.id }).lean(),
  ]);
  return hydrateDriverOrder(order, rest, cust, items);
};

exports.getActiveOrder = async (driverId) => {
  const order = await Order.findOne({
    driverId: Number(driverId),
    status: { $nin: ['DELIVERED', 'CANCELLED'] },
  })
    .sort({ id: -1 })
    .lean();
  if (!order) return null;
  return exports.getOrderByIdForDriver(driverId, order.id);
};

exports.confirmPickup = async (driverId, orderId) => {
  const updated = await Order.findOneAndUpdate(
    { id: Number(orderId), driverId: Number(driverId) },
    {
      $set: {
        status: 'OUT_FOR_DELIVERY',
        pickedUpAt: new Date(),
        etaMinutes: 14,
      },
      $push: {
        statusHistory: {
          status: 'OUT_FOR_DELIVERY',
          note: 'Order picked up from restaurant and is out for delivery.',
          createdAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' }
  ).lean();
  if (!updated) {
    const err = new Error('Assigned order not found.');
    err.statusCode = 404;
    throw err;
  }
  return exports.getOrderByIdForDriver(driverId, orderId);
};

exports.updateLocation = async (driverId, lat, lng, { orderId, progress, eta_minutes, accuracy, speed } = {}) => {
  const numLat = Number(lat);
  const numLng = Number(lng);
  const doc = await Driver.findOneAndUpdate(
    { id: Number(driverId) },
    { $set: { currentLat: numLat, currentLng: numLng, lastLocationAt: new Date() } },
    { returnDocument: 'after' }
  ).lean();

  await DriverLocation.create({
    id: await nextSequence('driverLocations'),
    driverId: Number(driverId),
    orderId: orderId ? Number(orderId) : null,
    lat: numLat,
    lng: numLng,
    accuracy: accuracy !== undefined ? Number(accuracy) : null,
    speed: speed !== undefined ? Number(speed) : null,
    progress: progress !== undefined ? Number(progress) : null,
    etaMinutes: eta_minutes !== undefined ? Number(eta_minutes) : null,
    recordedAt: new Date(),
  });

  return formatDriver(doc);
};

exports.completeDelivery = async (driverId, orderId, otp) => {
  const order = await Order.findOne({ id: Number(orderId), driverId: Number(driverId) });
  if (!order) {
    const err = new Error('Assigned order not found.');
    err.statusCode = 404;
    throw err;
  }
  if (order.status === 'DELIVERED') {
    const err = new Error('Order is already delivered.');
    err.statusCode = 400;
    throw err;
  }
  if (!otp || String(otp).trim() !== String(order.deliveryOtp)) {
    const err = new Error('Invalid delivery OTP. Please ask the customer for the 4-digit OTP.');
    err.statusCode = 400;
    throw err;
  }

  order.status = 'DELIVERED';
  order.etaMinutes = 0;
  order.deliveredAt = new Date();
  order.statusHistory.push({
    status: 'DELIVERED',
    note: 'Order delivered cleanly and verified via Customer OTP.',
    createdAt: new Date(),
  });

  if (order.paymentMethod === 'COD' && order.paymentStatus !== 'PAID') {
    order.paymentStatus = 'PAID';
    await Payment.updateOne({ orderId: order.id }, { $set: { status: 'PAID', verifiedAt: new Date() } });
    await Transaction.create({
      id: await nextSequence('transactions'),
      referenceId: `COD-${order.orderNumber}`,
      type: 'ORDER_PAYMENT',
      orderId: order.id,
      userId: order.userId,
      restaurantId: order.restaurantId,
      amount: order.totalAmount,
      status: 'SUCCESS',
      description: `Cash on Delivery collected (${order.orderNumber})`,
    });
  }

  await order.save();
  await Driver.updateOne({ id: Number(driverId) }, { $inc: { totalDeliveries: 1 } });

  const earningAmt = Number(order.driverEarning || 55);
  const txn = await Transaction.create({
    id: await nextSequence('transactions'),
    referenceId: `ERN-${order.orderNumber}-D${driverId}`,
    type: 'DRIVER_EARNING',
    orderId: order.id,
    driverId: Number(driverId),
    amount: earningAmt,
    status: 'SUCCESS',
    description: `Delivery payout for ${order.orderNumber} (${order.distanceKm} km)`,
  });

  const hydrated = await exports.getOrderByIdForDriver(driverId, order.id);
  return {
    order: hydrated,
    earning: {
      id: txn.id,
      order_id: order.id,
      order_number: order.orderNumber,
      base_pay: earningAmt,
      incentive_bonus: 0,
      tip_amount: 0,
      total_earning: earningAmt,
      created_at: txn.createdAt,
    },
  };
};

exports.getEarnings = async (driverId, period = 'daily') => {
  const days = period === 'monthly' ? 30 : period === 'weekly' ? 7 : 1;
  const since = new Date(Date.now() - days * 86400000);
  const { Order } = require('./mongoSchemas');
  const [deliveredOrders, allDelivered, settlements] = await Promise.all([
    Order.find({
      driverId: Number(driverId),
      status: 'DELIVERED',
      updatedAt: { $gte: since },
    })
      .sort({ id: -1 })
      .lean(),
    Order.find({ driverId: Number(driverId), status: 'DELIVERED' }).lean(),
    Settlement.find({ driverId: Number(driverId), entityType: 'DRIVER' }).sort({ id: -1 }).lean(),
  ]);

  const totalEarnings = deliveredOrders.reduce((s, o) => s + Number(o.driverEarning || 45), 0);
  const lifetimeEarned = allDelivered.reduce((s, o) => s + Number(o.driverEarning || 45), 0);
  const settledTotal = settlements.reduce((s, p) => s + Number(p.netAmount || 0), 0);

  return {
    period,
    totalEarnings,
    deliveriesCount: deliveredOrders.length,
    walletBalance: Math.max(0, lifetimeEarned - settledTotal),
    breakdown: deliveredOrders.map((o) => ({
      id: o.id,
      order_id: o.id,
      order_number: o.orderNumber || `ORD-${o.id}`,
      restaurant_name: o.restaurantName || 'Restaurant',
      total_earning: Number(o.driverEarning || 45),
      distance_km: Number(o.distanceKm || 0),
      description: `Delivery #${o.orderNumber || o.id}`,
      created_at: o.deliveredAt || o.updatedAt || o.createdAt,
    })),
  };
};

exports.getPayouts = async (driverId) => {
  const [payouts, earningSummary] = await Promise.all([
    Settlement.find({ driverId: Number(driverId), entityType: 'DRIVER' }).sort({ id: -1 }).lean(),
    exports.getEarnings(driverId, 'monthly'),
  ]);
  return {
    walletBalance: earningSummary.walletBalance,
    payouts: payouts.map((p) => ({
      id: p.id,
      payout_ref: p.payoutRef,
      amount: p.netAmount,
      method: p.method,
      status: p.status,
      created_at: p.createdAt,
    })),
  };
};

exports.requestWithdrawal = async (driverId) => {
  const summary = await exports.getEarnings(driverId, 'monthly');
  if (summary.walletBalance <= 0) {
    const err = new Error('No available balance to withdraw.');
    err.statusCode = 400;
    throw err;
  }
  const ref = `DPAY-${Date.now().toString().slice(-6)}`;
  const amt = summary.walletBalance;
  await Settlement.create({
    id: await nextSequence('settlements'),
    entityType: 'DRIVER',
    driverId: Number(driverId),
    payoutRef: ref,
    grossAmount: amt,
    netAmount: amt,
    method: 'BANK_TRANSFER',
    status: 'SETTLED',
  });
  await Transaction.create({
    id: await nextSequence('transactions'),
    referenceId: ref,
    type: 'DRIVER_PAYOUT',
    driverId: Number(driverId),
    amount: amt,
    status: 'SETTLED',
    description: `Driver withdrawal settled (${ref})`,
  });
  return exports.getPayouts(driverId);
};

exports.getDeliveryHistory = async (driverId) => {
  const orders = await Order.find({
    driverId: Number(driverId),
    status: { $in: ['DELIVERED', 'CANCELLED'] },
  })
    .sort({ id: -1 })
    .lean();
  if (!orders.length) return [];
  const restIds = [...new Set(orders.map((o) => o.restaurantId))];
  const userIds = [...new Set(orders.map((o) => o.userId))];
  const [restaurants, users] = await Promise.all([
    Restaurant.find({ id: { $in: restIds } }).lean(),
    User.find({ id: { $in: userIds } }).lean(),
  ]);
  const rMap = Object.fromEntries(restaurants.map((r) => [r.id, r]));
  const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
  return orders.map((o) => hydrateDriverOrder(o, rMap[o.restaurantId], uMap[o.userId], []));
};

exports.getIncentives = async (driverId) => {
  const count = await Order.countDocuments({ driverId: Number(driverId), status: 'DELIVERED' });
  return [
    {
      id: 'MILESTONE_5',
      title: 'First 5 Completed Deliveries',
      description: 'Calculated from your verified completed orders.',
      current: Math.min(count, 5),
      target: 5,
      achieved: count >= 5,
    },
    {
      id: 'MILESTONE_20',
      title: '20 Completed Deliveries Tier',
      description: 'Tracked strictly against real delivered orders in MongoDB.',
      current: Math.min(count, 20),
      target: 20,
      achieved: count >= 20,
    },
  ];
};

exports.listNotifications = async (driverId) => {
  const rows = await Notification.find({ recipientType: 'DRIVER', recipientId: Number(driverId) })
    .sort({ id: -1 })
    .limit(40)
    .lean();
  return {
    notifications: rows.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      order_id: n.orderId,
      is_read: Boolean(n.isRead),
      created_at: n.createdAt,
    })),
    unreadCount: rows.filter((n) => !n.isRead).length,
  };
};

exports.markNotificationRead = async (driverId, notifId) => {
  await Notification.updateOne(
    { id: Number(notifId), recipientType: 'DRIVER', recipientId: Number(driverId) },
    { $set: { isRead: true } }
  );
  return exports.listNotifications(driverId);
};

exports.markAllNotificationsRead = async (driverId) => {
  await Notification.updateMany(
    { recipientType: 'DRIVER', recipientId: Number(driverId) },
    { $set: { isRead: true } }
  );
  return exports.listNotifications(driverId);
};

exports.listSupportTickets = async (driverId) => {
  const rows = await SupportTicket.find({ source: 'DRIVER', driverId: Number(driverId) })
    .sort({ id: -1 })
    .lean();
  return rows.map((t) => ({
    id: t.id,
    order_id: t.orderId,
    category: t.category,
    subject: t.subject,
    message: t.message,
    status: t.status,
    admin_reply: t.adminReply,
    replied_at: t.repliedAt,
    created_at: t.createdAt,
  }));
};

exports.createSupportTicket = async (driverId, { order_id, category, subject, message }) => {
  const doc = await SupportTicket.create({
    id: await nextSequence('supportTickets'),
    source: 'DRIVER',
    driverId: Number(driverId),
    orderId: order_id ? Number(order_id) : null,
    category: category || 'Delivery Issue',
    subject,
    message,
    status: 'OPEN',
  });
  return {
    id: doc.id,
    category: doc.category,
    subject: doc.subject,
    message: doc.message,
    status: doc.status,
    created_at: doc.createdAt,
  };
};

exports.getSettings = async (driverId) => {
  const doc = await Driver.findOne({ id: Number(driverId) }).lean();
  return {
    push_enabled: doc?.pushEnabled ?? true,
    sound_alerts: doc?.soundAlerts ?? true,
    preferred_language: doc?.preferredLanguage || 'English',
    navigation_app: doc?.navigationApp || 'Google Maps',
  };
};

exports.updateSettings = async (driverId, payload) => {
  const doc = await Driver.findOne({ id: Number(driverId) });
  if (!doc) return null;
  if (payload.push_enabled !== undefined) doc.pushEnabled = Boolean(payload.push_enabled);
  if (payload.sound_alerts !== undefined) doc.soundAlerts = Boolean(payload.sound_alerts);
  if (payload.preferred_language !== undefined) doc.preferredLanguage = String(payload.preferred_language);
  if (payload.navigation_app !== undefined) doc.navigationApp = String(payload.navigation_app);
  await doc.save();
  return exports.getSettings(driverId);
};
