const mongoose = require('mongoose');

const { Schema } = mongoose;

const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { collection: 'counters', versionKey: false }
);
const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

async function nextSequence(key) {
  const doc = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
  return doc.seq;
}

function resolveIdFilter(rawId) {
  const str = String(rawId || '').trim();
  const num = Number(str);
  if (Number.isInteger(num) && num > 0 && String(num) === str) {
    return { id: num };
  }
  if (mongoose.Types.ObjectId.isValid(str)) {
    return { _id: new mongoose.Types.ObjectId(str) };
  }
  return { id: -1 };
}

// 1. users
const userSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    phone: { type: String, sparse: true, unique: true, trim: true },
    email: { type: String, sparse: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: '' },
    name: { type: String, default: '', trim: true },
    username: { type: String, default: '', trim: true },
    role: { type: String, enum: ['CUSTOMER', 'DRIVER', 'ADMIN'], default: 'CUSTOMER', index: true },
    defaultCity: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    isBlocked: { type: Boolean, default: false, index: true },
    blockReason: { type: String, default: '' },
    accountStatus: { type: String, default: 'ACTIVE' },
    activeSessionId: { type: String, default: '' },
    activeDeviceId: { type: String, default: '' },
    fcmTokens: { type: [String], default: [] },
    lastLoginAt: { type: Date, default: null },
  },
  { collection: 'users', timestamps: true, versionKey: false }
);

// 2. customers
const customerSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    userId: { type: Number, required: true, unique: true, index: true },
    userRef: { type: Schema.Types.ObjectId, ref: 'User' },
    phone: { type: String, sparse: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: '' },
    name: { type: String, default: '', trim: true },
    totalOrders: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    preferredCity: { type: String, default: '' },
  },
  { collection: 'customers', timestamps: true, versionKey: false }
);

// 3. drivers
const driverSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    userId: { type: Number, index: true },
    phone: { type: String, sparse: true, unique: true, trim: true },
    email: { type: String, sparse: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: '' },
    fullName: { type: String, required: true, trim: true },
    city: { type: String, default: '' },
    profilePhoto: { type: String, default: '' },
    vehicleType: { type: String, default: 'Bike' },
    vehicleModel: { type: String, default: '' },
    vehicleNumber: { type: String, default: '' },
    rcNumber: { type: String, default: '' },
    licenseNumber: { type: String, default: '' },
    kycStatus: {
      type: String,
      enum: ['NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED', 'RESUBMISSION_REQUIRED', 'SUSPENDED'],
      default: 'NOT_SUBMITTED',
      index: true,
    },
    isOnline: { type: Boolean, default: false, index: true },
    currentLat: { type: Number, default: null },
    currentLng: { type: Number, default: null },
    rating: { type: Number, default: 5.0 },
    totalDeliveries: { type: Number, default: 0 },
    fcmToken: { type: String, default: '' },
    pushEnabled: { type: Boolean, default: true },
    soundAlerts: { type: Boolean, default: true },
    preferredLanguage: { type: String, default: 'English' },
    navigationApp: { type: String, default: 'Google Maps' },
    lastLocationAt: { type: Date, default: null },
  },
  { collection: 'drivers', timestamps: true, versionKey: false }
);
driverSchema.index({ isOnline: 1, kycStatus: 1 });

// 4. categories
const categorySchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    icon: { type: String, default: '🍽️' },
    imageUrl: { type: String, default: '' },
    description: { type: String, default: '' },
    sortOrder: { type: Number, default: 10 },
    isActive: { type: Boolean, default: true },
  },
  { collection: 'categories', timestamps: true, versionKey: false }
);

// 5. restaurants
const restaurantSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    cuisine: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    deliveryTimeMin: { type: Number, default: 20 },
    deliveryTimeMax: { type: Number, default: 30 },
    priceForTwo: { type: Number, default: 400 },
    distanceKm: { type: Number, default: 2.0 },
    imageUrl: { type: String, default: '' },
    bannerUrl: { type: String, default: '' },
    address: { type: String, required: true },
    city: { type: String, default: 'Bengaluru' },
    lat: { type: Number, default: 12.9716 },
    lng: { type: Number, default: 77.5946 },
    isPopular: { type: Boolean, default: false, index: true },
    isVegOnly: { type: Boolean, default: false },
    isOpen: { type: Boolean, default: true, index: true },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'],
      default: 'PENDING',
      index: true,
    },
    commissionPct: { type: Number, default: 18 },
    openingHours: { type: String, default: '09:00 AM - 11:30 PM' },
    ownerName: { type: String, default: '' },
    ownerPhone: { type: String, default: '' },
    offerBadge: { type: String, default: '' },
    documents: { type: Schema.Types.Mixed, default: {} },
  },
  { collection: 'restaurants', timestamps: true, versionKey: false }
);

// 6. foodItems
const foodItemSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    restaurantId: { type: Number, required: true, index: true },
    categoryId: { type: Number, required: true, index: true },
    sectionName: { type: String, default: 'Chef Specials' },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 1 },
    originalPrice: { type: Number, default: 0 },
    imageUrl: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },
    storageProvider: { type: String, default: 'LOCAL' },
    isVeg: { type: Boolean, default: true },
    isBestseller: { type: Boolean, default: false },
    isRecommended: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true, index: true },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'APPROVED',
      index: true,
    },
    inStock: { type: Boolean, default: true, index: true },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    prepTimeMin: { type: Number, default: 15 },
    calories: { type: Number, default: 0 },
    spiceLevel: { type: String, default: '' },
    customizations: { type: [Schema.Types.Mixed], default: [] },
  },
  { collection: 'foodItems', timestamps: true, versionKey: false }
);
foodItemSchema.index({ restaurantId: 1, isPublished: 1, approvalStatus: 1, inStock: 1 });

// 7. addresses
const addressSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    userId: { type: Number, required: true, index: true },
    label: { type: String, default: 'Home' },
    recipientName: { type: String, default: '' },
    phone: { type: String, default: '' },
    houseFlatNo: { type: String, default: '' },
    floorNo: { type: String, default: '' },
    blockTower: { type: String, default: '' },
    buildingName: { type: String, default: '' },
    streetName: { type: String, default: '' },
    areaLocality: { type: String, default: '' },
    fullAddress: { type: String, required: true },
    landmark: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    deliveryInstructions: { type: String, default: '' },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    isDefault: { type: Boolean, default: false },
  },
  { collection: 'addresses', timestamps: true, versionKey: false }
);

// 8. orders
const orderSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    orderNumber: { type: String, required: true, unique: true, index: true },
    idempotencyKey: { type: String, sparse: true, unique: true },
    userId: { type: Number, required: true, index: true },
    restaurantId: { type: Number, required: true, index: true },
    driverId: { type: Number, default: null, index: true },
    status: {
      type: String,
      enum: ['PLACED', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
      default: 'PLACED',
      index: true,
    },
    deliveryOtp: { type: String, required: true },
    itemTotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 },
    taxes: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    couponCode: { type: String, default: '' },
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['COD', 'UPI', 'RAZORPAY'], required: true },
    paymentStatus: { type: String, default: 'PENDING', index: true },
    razorpayOrderId: { type: String, default: '' },
    razorpayPaymentId: { type: String, default: '' },
    upiId: { type: String, default: '' },
    deliveryInstructions: { type: String, default: '' },
    addressSnapshot: { type: Schema.Types.Mixed, required: true },
    riderSnapshot: { type: Schema.Types.Mixed, default: null },
    statusHistory: {
      type: [
        {
          status: String,
          note: String,
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    etaMinutes: { type: Number, default: 25 },
    distanceKm: { type: Number, default: 2.5 },
    driverEarning: { type: Number, default: 55 },
    driverTip: { type: Number, default: 0 },
    rating: { type: Number, default: null },
    rejectedByDrivers: { type: [Number], default: [] },
    refundStatus: { type: String, default: 'NONE' },
    refundAmount: { type: Number, default: 0 },
    acceptedAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
  },
  { collection: 'orders', timestamps: true, versionKey: false }
);
orderSchema.index({ createdAt: -1, status: 1 });

// 9. orderItems
const orderItemSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    orderId: { type: Number, required: true, index: true },
    foodItemId: { type: Number, required: true },
    name: { type: String, required: true },
    imageUrl: { type: String, default: '' },
    isVeg: { type: Boolean, default: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    lineTotal: { type: Number, required: true },
    customizations: { type: [Schema.Types.Mixed], default: [] },
  },
  { collection: 'orderItems', timestamps: true, versionKey: false }
);

// 10. payments
const paymentSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    orderId: { type: Number, default: null, index: true },
    userId: { type: Number, required: true, index: true },
    method: { type: String, enum: ['RAZORPAY', 'UPI', 'COD'], required: true },
    gateway: { type: String, default: 'RAZORPAY' },
    razorpayOrderId: { type: String, sparse: true, index: true },
    razorpayPaymentId: { type: String, sparse: true, unique: true },
    razorpaySignature: { type: String, default: '' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['CREATED', 'PAID', 'FAILED', 'PENDING_COD', 'REFUNDED'], default: 'CREATED', index: true },
    verifiedAt: { type: Date, default: null },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { collection: 'payments', timestamps: true, versionKey: false }
);

// 11. transactions
const transactionSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    referenceId: { type: String, required: true, unique: true },
    type: {
      type: String,
      enum: ['ORDER_PAYMENT', 'REFUND', 'DRIVER_EARNING', 'DRIVER_PAYOUT', 'RESTAURANT_SETTLEMENT'],
      required: true,
      index: true,
    },
    orderId: { type: Number, default: null, index: true },
    userId: { type: Number, default: null, index: true },
    driverId: { type: Number, default: null, index: true },
    restaurantId: { type: Number, default: null, index: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['PENDING', 'SUCCESS', 'FAILED', 'PROCESSED', 'SETTLED'], default: 'SUCCESS', index: true },
    description: { type: String, default: '' },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { collection: 'transactions', timestamps: true, versionKey: false }
);

// 12. coupons
const couponSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    discountType: { type: String, enum: ['FLAT', 'PERCENT'], default: 'FLAT' },
    discountValue: { type: Number, required: true },
    maxDiscount: { type: Number, default: 0 },
    minOrderAmount: { type: Number, default: 0 },
    validUntil: { type: String, default: '2027-12-31' },
    badgeText: { type: String, default: 'PROMO' },
    usageLimit: { type: Number, default: 500 },
    usedCount: { type: Number, default: 0 },
    restaurantId: { type: Number, default: null },
    isActive: { type: Boolean, default: true, index: true },
  },
  { collection: 'coupons', timestamps: true, versionKey: false }
);

// 13. reviews
const reviewSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    orderId: { type: Number, required: true, unique: true, index: true },
    userId: { type: Number, required: true, index: true },
    restaurantId: { type: Number, required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
  },
  { collection: 'reviews', timestamps: true, versionKey: false }
);

// 14. driverLocations
const driverLocationSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    driverId: { type: Number, required: true, index: true },
    orderId: { type: Number, default: null, index: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    accuracy: { type: Number, default: null },
    speed: { type: Number, default: null },
    progress: { type: Number, default: null },
    etaMinutes: { type: Number, default: null },
    recordedAt: { type: Date, default: Date.now, index: true },
  },
  { collection: 'driverLocations', timestamps: false, versionKey: false }
);
driverLocationSchema.index({ driverId: 1, recordedAt: -1 });

// 15. driverKYC
const driverKycSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    driverId: { type: Number, required: true, unique: true, index: true },
    aadhaarStatus: { type: String, default: 'NOT_STARTED' },
    aadhaarVerified: { type: Boolean, default: false },
    aadhaarMasked: { type: String, default: '' },
    aadhaarNameMatch: { type: String, default: '' },
    digilockerState: { type: String, default: '' },
    digilockerReference: { type: String, default: '' },
    digilockerVerifiedAt: { type: Date, default: null },
    panStatus: { type: String, default: 'NOT_STARTED' },
    panVerified: { type: Boolean, default: false },
    panMasked: { type: String, default: '' },
    panNameMatch: { type: String, default: '' },
    panReference: { type: String, default: '' },
    panVerifiedAt: { type: Date, default: null },
    documents: {
      type: [
        {
          docType: String,
          docNumber: String,
          filePath: String,
          fileUrl: String,
          storageProvider: { type: String, default: 'LOCAL' },
          mimeType: String,
          status: { type: String, default: 'NOT_UPLOADED' },
          rejectionReason: { type: String, default: '' },
          uploadedAt: { type: Date, default: null },
          reviewedAt: { type: Date, default: null },
        },
      ],
      default: [],
    },
    bankAccount: {
      accountHolder: { type: String, default: '' },
      bankName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      upiId: { type: String, default: '' },
      verified: { type: Boolean, default: false },
    },
    submittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: String, default: '' },
    rejectionReason: { type: String, default: '' },
  },
  { collection: 'driverKYC', timestamps: true, versionKey: false }
);

// 16. notifications
const notificationSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    recipientType: { type: String, enum: ['CUSTOMER', 'DRIVER', 'ADMIN'], required: true, index: true },
    recipientId: { type: Number, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, default: 'ORDER' },
    orderId: { type: Number, default: null },
    isRead: { type: Boolean, default: false, index: true },
  },
  { collection: 'notifications', timestamps: true, versionKey: false }
);

// 17. supportTickets
const supportTicketSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    source: { type: String, enum: ['CUSTOMER', 'DRIVER'], required: true, index: true },
    userId: { type: Number, default: null, index: true },
    driverId: { type: Number, default: null, index: true },
    orderId: { type: Number, default: null },
    category: { type: String, default: 'General' },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'], default: 'OPEN', index: true },
    adminReply: { type: String, default: '' },
    repliedAt: { type: Date, default: null },
  },
  { collection: 'supportTickets', timestamps: true, versionKey: false }
);

// 18. settlements
const settlementSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    entityType: { type: String, enum: ['DRIVER', 'RESTAURANT'], required: true, index: true },
    driverId: { type: Number, default: null, index: true },
    restaurantId: { type: Number, default: null, index: true },
    payoutRef: { type: String, required: true, unique: true },
    grossAmount: { type: Number, default: 0 },
    commissionAmount: { type: Number, default: 0 },
    netAmount: { type: Number, required: true },
    method: { type: String, default: 'BANK_TRANSFER' },
    periodLabel: { type: String, default: '' },
    status: { type: String, enum: ['PENDING', 'PROCESSED', 'SETTLED', 'FAILED'], default: 'SETTLED', index: true },
    processedBy: { type: String, default: '' },
  },
  { collection: 'settlements', timestamps: true, versionKey: false }
);

// 19. adminUsers
const adminUserSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['SUPER_ADMIN', 'STAFF'], default: 'STAFF', index: true },
    phone: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
  },
  { collection: 'adminUsers', timestamps: true, versionKey: false }
);

// 20. auditLogs
const auditLogSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    adminId: { type: Number, required: true, index: true },
    adminEmail: { type: String, required: true },
    action: { type: String, required: true, index: true },
    targetType: { type: String, default: '' },
    targetId: { type: String, default: '' },
    details: { type: Schema.Types.Mixed, default: {} },
  },
  { collection: 'auditLogs', timestamps: true, versionKey: false }
);

// Supporting collections
const bannerSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    badge: { type: String, default: 'PROMOTION' },
    ctaText: { type: String, default: 'Explore' },
    restaurantId: { type: Number, default: null },
    couponCode: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    sortOrder: { type: Number, default: 10 },
    isActive: { type: Boolean, default: true },
  },
  { collection: 'banners', timestamps: true, versionKey: false }
);

const cartItemSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    userId: { type: Number, required: true, index: true },
    restaurantId: { type: Number, required: true, index: true },
    foodItemId: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    customizations: { type: [Schema.Types.Mixed], default: [] },
  },
  { collection: 'cartItems', timestamps: true, versionKey: false }
);

const otpSessionSchema = new Schema(
  {
    key: { type: String, required: true, index: true },
    otpHash: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    attempts: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
  },
  { collection: 'otpSessions', timestamps: true, versionKey: false }
);

const systemSettingSchema = new Schema(
  {
    id: { type: Number, unique: true, default: 1 },
    deliveryFee: { type: Number, default: 29 },
    freeDeliveryThreshold: { type: Number, default: 499 },
    platformFee: { type: Number, default: 6 },
    gstPercentage: { type: Number, default: 5 },
    defaultCommissionPct: { type: Number, default: 18 },
    baseDriverPayout: { type: Number, default: 35 },
    perKmRate: { type: Number, default: 12 },
    updatedBy: { type: String, default: '' },
  },
  { collection: 'systemSettings', timestamps: true, versionKey: false }
);

const broadcastNotificationSchema = new Schema(
  {
    id: { type: Number, unique: true, index: true },
    targetAudience: { type: String, enum: ['CUSTOMERS', 'DRIVERS', 'RESTAURANTS', 'ALL'], required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    sentBy: { type: String, required: true },
    recipientsCount: { type: Number, default: 0 },
  },
  { collection: 'broadcastNotifications', timestamps: true, versionKey: false }
);

module.exports = {
  Counter,
  nextSequence,
  resolveIdFilter,
  User: mongoose.models.User || mongoose.model('User', userSchema),
  Customer: mongoose.models.Customer || mongoose.model('Customer', customerSchema),
  Driver: mongoose.models.Driver || mongoose.model('Driver', driverSchema),
  Category: mongoose.models.Category || mongoose.model('Category', categorySchema),
  Restaurant: mongoose.models.Restaurant || mongoose.model('Restaurant', restaurantSchema),
  FoodItem: mongoose.models.FoodItem || mongoose.model('FoodItem', foodItemSchema),
  Address: mongoose.models.Address || mongoose.model('Address', addressSchema),
  Order: mongoose.models.Order || mongoose.model('Order', orderSchema),
  OrderItem: mongoose.models.OrderItem || mongoose.model('OrderItem', orderItemSchema),
  Payment: mongoose.models.Payment || mongoose.model('Payment', paymentSchema),
  Transaction: mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema),
  Coupon: mongoose.models.Coupon || mongoose.model('Coupon', couponSchema),
  Review: mongoose.models.Review || mongoose.model('Review', reviewSchema),
  DriverLocation: mongoose.models.DriverLocation || mongoose.model('DriverLocation', driverLocationSchema),
  DriverKYC: mongoose.models.DriverKYC || mongoose.model('DriverKYC', driverKycSchema),
  Notification: mongoose.models.Notification || mongoose.model('Notification', notificationSchema),
  SupportTicket: mongoose.models.SupportTicket || mongoose.model('SupportTicket', supportTicketSchema),
  Settlement: mongoose.models.Settlement || mongoose.model('Settlement', settlementSchema),
  AdminUser: mongoose.models.AdminUser || mongoose.model('AdminUser', adminUserSchema),
  AuditLog: mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema),
  Banner: mongoose.models.Banner || mongoose.model('Banner', bannerSchema),
  CartItem: mongoose.models.CartItem || mongoose.model('CartItem', cartItemSchema),
  OtpSession: mongoose.models.OtpSession || mongoose.model('OtpSession', otpSessionSchema),
  SystemSetting: mongoose.models.SystemSetting || mongoose.model('SystemSetting', systemSettingSchema),
  BroadcastNotification: mongoose.models.BroadcastNotification || mongoose.model('BroadcastNotification', broadcastNotificationSchema),
};
