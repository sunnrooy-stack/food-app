const {
  AdminUser,
  AuditLog,
  SystemSetting,
  Order,
  OrderItem,
  Customer,
  User,
  Driver,
  DriverKYC,
  Restaurant,
  FoodItem,
  Category,
  Payment,
  Transaction,
  Settlement,
  Address,
  Notification,
  nextSequence,
} = require('./mongoSchemas');
const { hashPassword, verifyPassword } = require('./userModel');
const { formatAdmin } = require('../middleware/adminAuth');
const { formatFoodItem, formatRestaurant } = require('./catalogModel');
const DriverModel = require('./driverModel');

exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;

exports.findByEmail = async (email) => {
  return AdminUser.findOne({ email: String(email || '').trim().toLowerCase() }).lean();
};

exports.findById = async (id) => {
  const doc = await AdminUser.findOne({ id: Number(id) }).lean();
  return formatAdmin(doc);
};

exports.touchLogin = async (id) => {
  await AdminUser.updateOne({ id: Number(id) }, { $set: { lastLoginAt: new Date() } });
};

exports.updatePassword = async (id, newPassword) => {
  await AdminUser.updateOne({ id: Number(id) }, { $set: { passwordHash: hashPassword(newPassword) } });
};

exports.logAudit = async (admin, action, targetType, targetId, details = {}) => {
  try {
    await AuditLog.create({
      id: await nextSequence('auditLogs'),
      adminId: admin?.id || 0,
      adminEmail: admin?.email || 'system',
      action,
      targetType: targetType || '',
      targetId: targetId !== undefined && targetId !== null ? String(targetId) : '',
      details,
    });
  } catch (err) {
    console.error('[AuditLog Error]', err.message);
  }
};

exports.getDashboard = async () => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalOrders,
    todayOrders,
    cancelledOrders,
    completedOrders,
    verifiedPaidTxns,
    todayPaidTxns,
    totalCustomers,
    activeDrivers,
    onlineDrivers,
    offlineDrivers,
    totalRestaurants,
    pendingRestaurants,
    pendingKyc,
    recentOrderDocs,
    activeOrderDocs,
    recentAudits,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ createdAt: { $gte: startOfToday } }),
    Order.countDocuments({ status: 'CANCELLED' }),
    Order.countDocuments({ status: 'DELIVERED' }),
    Transaction.find({ type: 'ORDER_PAYMENT', status: 'SUCCESS' }).lean(),
    Transaction.find({ type: 'ORDER_PAYMENT', status: 'SUCCESS', createdAt: { $gte: startOfToday } }).lean(),
    User.countDocuments({ role: 'CUSTOMER' }),
    Driver.countDocuments({ isOnline: true, kycStatus: 'APPROVED' }),
    Driver.countDocuments({ isOnline: true }),
    Driver.countDocuments({ isOnline: false }),
    Restaurant.countDocuments(),
    Restaurant.countDocuments({ approvalStatus: 'PENDING' }),
    Driver.countDocuments({ kycStatus: 'PENDING' }),
    Order.find({}).sort({ id: -1 }).limit(8).lean(),
    Order.find({ status: { $nin: ['DELIVERED', 'CANCELLED'] } }).sort({ id: -1 }).limit(12).lean(),
    AuditLog.find({}).sort({ id: -1 }).limit(10).lean(),
  ]);

  const totalRevenue = verifiedPaidTxns.reduce((s, t) => s + Number(t.amount || 0), 0);
  const todayRevenue = todayPaidTxns.reduce((s, t) => s + Number(t.amount || 0), 0);

  // Real 7-day analytics strictly from MongoDB orders
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sevenDaysAgo = new Date(startOfToday.getTime() - 6 * 86400000);
  const recentWeekOrders = await Order.find({ createdAt: { $gte: sevenDaysAgo } }).lean();
  const dailyMap = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date(startOfToday.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    dailyMap[key] = { date: key, label: dayNames[d.getDay()], orders: 0, revenue: 0 };
  }
  for (const o of recentWeekOrders) {
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    if (dailyMap[key]) {
      dailyMap[key].orders += 1;
      if (o.paymentStatus === 'PAID' && o.status !== 'CANCELLED') {
        dailyMap[key].revenue += Number(o.totalAmount || 0);
      }
    }
  }
  const revenueSeries = Object.values(dailyMap);

  const relatedRestIds = [...new Set([...recentOrderDocs, ...activeOrderDocs].map((o) => o.restaurantId))];
  const relatedUserIds = [...new Set([...recentOrderDocs, ...activeOrderDocs].map((o) => o.userId))];
  const relatedDriverIds = [...new Set(activeOrderDocs.map((o) => o.driverId).filter(Boolean))];
  const [rests, users, drivers] = await Promise.all([
    Restaurant.find({ id: { $in: relatedRestIds } }).lean(),
    User.find({ id: { $in: relatedUserIds } }).lean(),
    Driver.find({ id: { $in: relatedDriverIds } }).lean(),
  ]);
  const rMap = Object.fromEntries(rests.map((r) => [r.id, r]));
  const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
  const dMap = Object.fromEntries(drivers.map((d) => [d.id, d]));

  const kpis = {
    totalOrders,
    todayOrders,
    totalRevenue,
    todayRevenue,
    totalCustomers,
    activeDrivers,
    onlineDrivers,
    offlineDrivers,
    totalRestaurants,
    pendingRestaurants,
    pendingRestaurantApprovals: pendingRestaurants,
    pendingKyc,
    pendingDriverKyc: pendingKyc,
    cancelledOrders,
    completedOrders,
  };

  // Real monthly analytics strictly from MongoDB orders
  const monthMap = {};
  const allPaidOrders = await Order.find({}).lean();
  for (const o of allPaidOrders) {
    const dt = new Date(o.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    if (!monthMap[key]) {
      monthMap[key] = { label: key, orders: 0, revenue: 0 };
    }
    monthMap[key].orders += 1;
    if (o.paymentStatus === 'PAID' && o.status !== 'CANCELLED') {
      monthMap[key].revenue += Number(o.totalAmount || 0);
    }
  }
  const monthlySeries = Object.values(monthMap).slice(-12);

  return {
    kpis,
    stats: kpis,
    revenueSeries,
    charts: {
      daily: revenueSeries,
      monthly: monthlySeries,
    },
    recentOrders: recentOrderDocs.map((o) => ({
      id: o.id,
      order_number: o.orderNumber,
      status: o.status,
      total_amount: o.totalAmount,
      payment_method: o.paymentMethod,
      payment_status: o.paymentStatus,
      restaurant_name: rMap[o.restaurantId]?.name || '',
      customer_name: uMap[o.userId]?.name || o.addressSnapshot?.recipient_name || '',
      created_at: o.createdAt,
    })),
    activeDeliveries: activeOrderDocs.map((o) => ({
      id: o.id,
      order_number: o.orderNumber,
      status: o.status,
      restaurant_name: rMap[o.restaurantId]?.name || '',
      restaurant_lat: rMap[o.restaurantId]?.lat ?? null,
      restaurant_lng: rMap[o.restaurantId]?.lng ?? null,
      customer_name: uMap[o.userId]?.name || o.addressSnapshot?.recipient_name || '',
      customer_lat: o.addressSnapshot?.lat ?? null,
      customer_lng: o.addressSnapshot?.lng ?? null,
      driver_id: o.driverId,
      driver_name: dMap[o.driverId]?.fullName || null,
      driver_lat: dMap[o.driverId]?.currentLat ?? null,
      driver_lng: dMap[o.driverId]?.currentLng ?? null,
      eta_minutes: o.etaMinutes,
    })),
    recentActivities: recentAudits.map((a) => ({
      id: a.id,
      admin_email: a.adminEmail,
      action: a.action,
      entity_type: a.targetType || 'SYSTEM',
      entity_id: a.targetId || '-',
      target_type: a.targetType,
      target_id: a.targetId,
      created_at: a.createdAt,
    })),
  };
};

exports.listOrders = async ({ status, q } = {}) => {
  const filter = {};
  if (status && status !== 'ALL') filter.status = status;
  if (q && String(q).trim()) {
    const regex = { $regex: String(q).trim(), $options: 'i' };
    filter.$or = [{ orderNumber: regex }, { 'addressSnapshot.recipient_name': regex }];
  }
  const orders = await Order.find(filter).sort({ id: -1 }).limit(100).lean();
  if (!orders.length) return [];

  const restIds = [...new Set(orders.map((o) => o.restaurantId))];
  const userIds = [...new Set(orders.map((o) => o.userId))];
  const driverIds = [...new Set(orders.map((o) => o.driverId).filter(Boolean))];
  const [rests, users, drivers] = await Promise.all([
    Restaurant.find({ id: { $in: restIds } }).lean(),
    User.find({ id: { $in: userIds } }).lean(),
    Driver.find({ id: { $in: driverIds } }).lean(),
  ]);
  const rMap = Object.fromEntries(rests.map((r) => [r.id, r]));
  const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
  const dMap = Object.fromEntries(drivers.map((d) => [d.id, d]));

  return orders.map((o) => ({
    id: o.id,
    order_number: o.orderNumber,
    status: o.status,
    total_amount: o.totalAmount,
    payment_method: o.paymentMethod,
    payment_status: o.paymentStatus,
    refund_status: o.refundStatus,
    refund_amount: o.refundAmount,
    restaurant_id: o.restaurantId,
    restaurant_name: rMap[o.restaurantId]?.name || '',
    customer_id: o.userId,
    customer_name: uMap[o.userId]?.name || o.addressSnapshot?.recipient_name || '',
    customer_phone: uMap[o.userId]?.phone || o.addressSnapshot?.phone || '',
    driver_id: o.driverId,
    driver_name: dMap[o.driverId]?.fullName || '',
    created_at: o.createdAt,
  }));
};

exports.getOrderDetails = async (orderId) => {
  const doc = await Order.findOne({ id: Number(orderId) }).lean();
  if (!doc) return null;
  const [rest, cust, drv, items] = await Promise.all([
    Restaurant.findOne({ id: doc.restaurantId }).lean(),
    User.findOne({ id: doc.userId }).lean(),
    doc.driverId ? Driver.findOne({ id: doc.driverId }).lean() : null,
    OrderItem.find({ orderId: doc.id }).lean(),
  ]);
  return {
    id: doc.id,
    order_number: doc.orderNumber,
    status: doc.status,
    item_total: doc.itemTotal,
    delivery_fee: doc.deliveryFee,
    platform_fee: doc.platformFee,
    taxes: doc.taxes,
    discount_amount: doc.discountAmount,
    total_amount: doc.totalAmount,
    payment_method: doc.paymentMethod,
    payment_status: doc.paymentStatus,
    refund_status: doc.refundStatus,
    refund_amount: doc.refundAmount,
    restaurant: rest ? formatRestaurant(rest) : null,
    customer: cust ? { id: cust.id, name: cust.name, phone: cust.phone, email: cust.email } : null,
    driver: drv ? { id: drv.id, full_name: drv.fullName, phone: drv.phone, vehicle_number: drv.vehicleNumber } : null,
    address: doc.addressSnapshot,
    items: items.map((i) => ({
      id: i.id,
      name: i.name,
      quantity: i.quantity,
      unit_price: i.unitPrice,
      line_total: i.lineTotal,
      is_veg: i.isVeg,
    })),
    statusHistory: (doc.statusHistory || []).map((h) => ({
      status: h.status,
      note: h.note,
      created_at: h.createdAt,
    })),
    created_at: doc.createdAt,
  };
};

exports.listDrivers = async ({ filter, q } = {}) => {
  const query = {};
  if (filter === 'ONLINE') query.isOnline = true;
  else if (filter === 'OFFLINE') query.isOnline = false;
  else if (filter === 'PENDING_KYC') query.kycStatus = 'PENDING';
  else if (filter === 'APPROVED') query.kycStatus = 'APPROVED';
  if (q && String(q).trim()) {
    const regex = { $regex: String(q).trim(), $options: 'i' };
    query.$or = [{ fullName: regex }, { phone: regex }, { email: regex }, { vehicleNumber: regex }];
  }
  const docs = await Driver.find(query).sort({ id: -1 }).lean();
  const earnings = await Transaction.find({ type: 'DRIVER_EARNING', status: 'SUCCESS' }).lean();
  const earnByDriver = {};
  for (const e of earnings) {
    earnByDriver[e.driverId] = (earnByDriver[e.driverId] || 0) + Number(e.amount || 0);
  }
  return docs.map((d) => ({
    id: d.id,
    full_name: d.fullName,
    phone: d.phone,
    email: d.email,
    city: d.city,
    vehicle_type: d.vehicleType,
    vehicle_model: d.vehicleModel,
    vehicle_number: d.vehicleNumber,
    kyc_status: d.kycStatus,
    is_online: Boolean(d.isOnline),
    current_lat: d.currentLat,
    current_lng: d.currentLng,
    rating: d.rating,
    total_deliveries: d.totalDeliveries,
    total_earnings: earnByDriver[d.id] || 0,
    created_at: d.createdAt,
  }));
};

exports.getDriverFullDetails = async (driverId) => {
  const driver = await DriverModel.findById(driverId);
  if (!driver) return null;
  const [kyc, earnings, history] = await Promise.all([
    DriverModel.getKycState(driverId),
    DriverModel.getEarnings(driverId, 'monthly'),
    DriverModel.getDeliveryHistory(driverId),
  ]);
  return { driver, kyc, earnings, history };
};

exports.reviewDriverKyc = async (driverId, { kycStatus, docUpdates = {}, reason = '' }, admin) => {
  const driver = await Driver.findOne({ id: Number(driverId) });
  if (!driver) return null;
  driver.kycStatus = kycStatus;
  if (kycStatus !== 'APPROVED') driver.isOnline = false;
  await driver.save();

  const kyc = await DriverKYC.findOne({ driverId: Number(driverId) });
  if (kyc) {
    kyc.reviewedAt = new Date();
    kyc.reviewedBy = admin.email;
    kyc.rejectionReason = kycStatus === 'REJECTED' || kycStatus === 'RESUBMISSION_REQUIRED' ? reason : '';
    kyc.documents = (kyc.documents || []).map((d) => {
      const override = docUpdates[d.docType];
      if (override) {
        return { ...d.toObject(), status: override, reviewedAt: new Date() };
      }
      if (kycStatus === 'APPROVED' && d.status !== 'NOT_UPLOADED') {
        return { ...d.toObject(), status: 'VERIFIED', reviewedAt: new Date() };
      }
      if (kycStatus === 'REJECTED' && d.status === 'PENDING_REVIEW') {
        return { ...d.toObject(), status: 'REJECTED', rejectionReason: reason, reviewedAt: new Date() };
      }
      return d;
    });
    await kyc.save();
  }

  await Notification.create({
    id: await nextSequence('notifications'),
    recipientType: 'DRIVER',
    recipientId: Number(driverId),
    title: kycStatus === 'APPROVED' ? 'KYC Approved!' : 'KYC Review Update',
    message:
      kycStatus === 'APPROVED'
        ? 'Your KYC is approved! You can now Go Online and accept deliveries.'
        : `KYC status updated to ${kycStatus}. ${reason}`,
    type: 'KYC',
  });

  await exports.logAudit(admin, `DRIVER_KYC_${kycStatus}`, 'DRIVER', driverId, { reason });
  return exports.getDriverFullDetails(driverId);
};

exports.listRestaurants = async ({ status, q } = {}) => {
  const filter = {};
  if (status && status !== 'ALL') filter.approvalStatus = status;
  if (q && String(q).trim()) {
    const regex = { $regex: String(q).trim(), $options: 'i' };
    filter.$or = [{ name: regex }, { cuisine: regex }, { city: regex }];
  }
  const [docs, foodDocs] = await Promise.all([
    Restaurant.find(filter).sort({ id: 1 }).lean(),
    FoodItem.find({}).lean(),
  ]);
  const counts = {};
  for (const f of foodDocs) counts[f.restaurantId] = (counts[f.restaurantId] || 0) + 1;
  return docs.map((d) => ({
    ...formatRestaurant(d),
    owner_name: d.ownerName || '',
    owner_phone: d.ownerPhone || '',
    menu_count: counts[d.id] || 0,
  }));
};

exports.listFoodItems = async ({ restaurantId, approvalStatus } = {}) => {
  const filter = {};
  if (restaurantId) filter.restaurantId = Number(restaurantId);
  if (approvalStatus && approvalStatus !== 'ALL') filter.approvalStatus = approvalStatus;
  const [items, rests, cats] = await Promise.all([
    FoodItem.find(filter).sort({ id: -1 }).lean(),
    Restaurant.find({}).lean(),
    Category.find({}).lean(),
  ]);
  const rMap = Object.fromEntries(rests.map((r) => [r.id, r]));
  const cMap = Object.fromEntries(cats.map((c) => [c.id, c]));
  return items.map((i) => formatFoodItem(i, rMap, cMap));
};

exports.listCustomers = async ({ q } = {}) => {
  const filter = { role: 'CUSTOMER' };
  if (q && String(q).trim()) {
    const regex = { $regex: String(q).trim(), $options: 'i' };
    filter.$or = [{ name: regex }, { phone: regex }, { email: regex }];
  }
  const users = await User.find(filter).sort({ id: -1 }).lean();
  const customers = await Customer.find({}).lean();
  const cMap = Object.fromEntries(customers.map((c) => [c.userId, c]));

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    phone: u.phone || '',
    email: u.email || '',
    default_city: u.defaultCity || '',
    is_blocked: Boolean(u.isBlocked),
    block_reason: u.blockReason || '',
    total_orders: cMap[u.id]?.totalOrders || 0,
    total_spent: cMap[u.id]?.totalSpent || 0,
    created_at: u.createdAt,
  }));
};

exports.getCustomerDetails = async (userId) => {
  const user = await User.findOne({ id: Number(userId) }).lean();
  if (!user) return null;
  const [addresses, orders] = await Promise.all([
    Address.find({ userId: Number(userId) }).lean(),
    Order.find({ userId: Number(userId) }).sort({ id: -1 }).limit(20).lean(),
  ]);
  return {
    customer: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      is_blocked: Boolean(user.isBlocked),
      block_reason: user.blockReason,
      created_at: user.createdAt,
    },
    addresses,
    orders: orders.map((o) => ({
      id: o.id,
      order_number: o.orderNumber,
      status: o.status,
      total_amount: o.totalAmount,
      payment_method: o.paymentMethod,
      created_at: o.createdAt,
    })),
  };
};

exports.getFinanceOverview = async () => {
  const [payments, transactions, driverSettlements, restaurantSettlements, rests, orders, users, drivers] = await Promise.all([
    Payment.find({}).sort({ id: -1 }).limit(50).lean(),
    Transaction.find({}).sort({ id: -1 }).limit(80).lean(),
    Settlement.find({ entityType: 'DRIVER' }).sort({ id: -1 }).limit(40).lean(),
    Settlement.find({ entityType: 'RESTAURANT' }).sort({ id: -1 }).limit(40).lean(),
    Restaurant.find({}).lean(),
    Order.find({}).sort({ id: -1 }).limit(100).lean(),
    User.find({}).lean(),
    Driver.find({}).lean(),
  ]);

  const paidOrders = orders.filter((o) => o.paymentStatus === 'PAID' && o.status !== 'CANCELLED');
  const onlinePayments = paidOrders.filter((o) => o.paymentMethod !== 'COD').reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  const razorpayRevenue = paidOrders.filter((o) => o.paymentMethod === 'RAZORPAY').reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  const codPayments = paidOrders.filter((o) => o.paymentMethod === 'COD').reduce((s, o) => s + Number(o.totalAmount || 0), 0);

  const paidTxns = transactions.filter((t) => t.type === 'ORDER_PAYMENT' && t.status === 'SUCCESS');
  const refunds = transactions.filter((t) => t.type === 'REFUND');
  const driverPayoutTxns = transactions.filter((t) => t.type === 'DRIVER_EARNING');
  const totalRevenue = paidTxns.reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalRefunded = refunds.reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalDriverEarnings = driverPayoutTxns.reduce((s, t) => s + Number(t.amount || 0), 0);

  const rMap = Object.fromEntries(rests.map((r) => [r.id, r]));
  const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
  const dMap = Object.fromEntries(drivers.map((d) => [d.id, d]));

  // Calculate real per-restaurant gross sales, commission, and settled payouts
  const salesByRest = {};
  for (const o of orders) {
    if (o.status === 'DELIVERED') {
      salesByRest[o.restaurantId] = (salesByRest[o.restaurantId] || 0) + Number(o.itemTotal || o.totalAmount || 0);
    }
  }
  const settledByRest = {};
  for (const st of restaurantSettlements) {
    settledByRest[st.restaurantId] = (settledByRest[st.restaurantId] || 0) + Number(st.netAmount || 0);
  }

  const computedRestaurantSettlements = rests.map((r) => {
    const grossSales = salesByRest[r.id] || 0;
    const pct = Number(r.commissionPct || 18);
    const commissionAmt = Math.round((grossSales * pct) / 100);
    const settledAmt = settledByRest[r.id] || 0;
    const netPayable = Math.max(0, grossSales - commissionAmt - settledAmt);
    return {
      restaurant_id: r.id,
      name: r.name,
      gross_sales: grossSales,
      commission_pct: pct,
      commission_amount: commissionAmt,
      net_payable: netPayable,
    };
  });

  const totalCommission = computedRestaurantSettlements.reduce((s, r) => s + r.commission_amount, 0);

  return {
    summary: {
      totalRevenue,
      onlinePayments,
      razorpayRevenue,
      codPayments,
      totalRefunds: totalRefunded,
      totalRefunded,
      totalCommission,
      totalDriverEarnings,
      netPlatformRevenue: Math.max(0, totalCommission - totalRefunded),
    },
    payments: payments.map((p) => ({
      id: p.id,
      order_id: p.orderId,
      method: p.method,
      gateway: p.gateway,
      razorpay_payment_id: p.razorpayPaymentId || '',
      amount: p.amount,
      status: p.status,
      created_at: p.createdAt,
    })),
    transactions: orders.map((o) => ({
      id: o.id,
      order_number: o.orderNumber,
      payment_method: o.paymentMethod,
      payment_status: o.paymentStatus,
      customer_name: uMap[o.userId]?.name || o.addressSnapshot?.recipient_name || '',
      restaurant_name: rMap[o.restaurantId]?.name || '',
      razorpay_payment_id: o.razorpayPaymentId || '',
      total_amount: o.totalAmount,
      created_at: o.createdAt,
    })),
    driverPayouts: driverSettlements.map((s) => ({
      id: s.id,
      driver_id: s.driverId,
      driver_name: dMap[s.driverId]?.fullName || `Driver #${s.driverId}`,
      payout_ref: s.payoutRef,
      amount: s.netAmount,
      method: s.method,
      status: s.status,
      created_at: s.createdAt,
    })),
    driverSettlements,
    restaurantSettlements: computedRestaurantSettlements,
  };
};

exports.getReports = async () => {
  const [orders, rests, items, drivers, earnTxns] = await Promise.all([
    Order.find({}).lean(),
    Restaurant.find({}).lean(),
    FoodItem.find({}).lean(),
    Driver.find({}).lean(),
    Transaction.find({ type: 'DRIVER_EARNING', status: 'SUCCESS' }).lean(),
  ]);

  const dailyBuckets = {};
  const monthlyBuckets = {};
  const annualBuckets = {};
  const statusBreakdown = {};
  const restRev = {};
  const restOrdCount = {};

  for (const o of orders) {
    statusBreakdown[o.status] = (statusBreakdown[o.status] || 0) + 1;
    restOrdCount[o.restaurantId] = (restOrdCount[o.restaurantId] || 0) + 1;
    const isCancelled = o.status === 'CANCELLED';
    const isPaid = o.paymentStatus === 'PAID' && !isCancelled;
    const amt = isPaid ? Number(o.totalAmount || 0) : 0;
    if (isPaid) {
      restRev[o.restaurantId] = (restRev[o.restaurantId] || 0) + amt;
    }

    const dt = new Date(o.createdAt);
    const dKey = dt.toISOString().slice(0, 10);
    const mKey = dKey.slice(0, 7);
    const yKey = dKey.slice(0, 4);

    for (const [buckets, k] of [
      [dailyBuckets, dKey],
      [monthlyBuckets, mKey],
      [annualBuckets, yKey],
    ]) {
      if (!buckets[k]) buckets[k] = { period: k, orders: 0, cancelled: 0, revenue: 0 };
      buckets[k].orders += 1;
      if (isCancelled) buckets[k].cancelled += 1;
      buckets[k].revenue += amt;
    }
  }

  const earnByDriver = {};
  for (const t of earnTxns) {
    earnByDriver[t.driverId] = (earnByDriver[t.driverId] || 0) + Number(t.amount || 0);
  }

  return {
    totalOrders: orders.length,
    totalProducts: items.length,
    totalDrivers: drivers.length,
    daily: Object.values(dailyBuckets).sort((a, b) => b.period.localeCompare(a.period)).slice(0, 30),
    monthly: Object.values(monthlyBuckets).sort((a, b) => b.period.localeCompare(a.period)),
    annual: Object.values(annualBuckets).sort((a, b) => b.period.localeCompare(a.period)),
    statusBreakdown: Object.entries(statusBreakdown).map(([status, count]) => ({ status, count })),
    topRestaurants: rests
      .map((r) => ({
        id: r.id,
        name: r.name,
        total_orders: restOrdCount[r.id] || 0,
        revenue: restRev[r.id] || 0,
        rating: r.rating || 0,
      }))
      .sort((a, b) => b.revenue - a.revenue),
    driverPerformance: drivers.map((d) => ({
      id: d.id,
      full_name: d.fullName,
      total_deliveries: d.totalDeliveries || 0,
      rating: d.rating || 5.0,
      total_earnings: earnByDriver[d.id] || 0,
    })),
  };
};

exports.getSettings = async () => {
  const doc = await SystemSetting.findOne({ id: 1 }).lean();
  return {
    delivery_fee: doc?.deliveryFee ?? 29,
    free_delivery_threshold: doc?.freeDeliveryThreshold ?? 499,
    platform_fee: doc?.platformFee ?? 6,
    gst_percentage: doc?.gstPercentage ?? 5,
    default_commission_pct: doc?.defaultCommissionPct ?? 18,
    base_driver_payout: doc?.baseDriverPayout ?? 35,
    per_km_rate: doc?.perKmRate ?? 12,
    updated_at: doc?.updatedAt,
  };
};

exports.updateSettings = async (body, admin) => {
  const updated = await SystemSetting.findOneAndUpdate(
    { id: 1 },
    {
      $set: {
        ...(body.delivery_fee !== undefined ? { deliveryFee: Number(body.delivery_fee) } : {}),
        ...(body.free_delivery_threshold !== undefined
          ? { freeDeliveryThreshold: Number(body.free_delivery_threshold) }
          : {}),
        ...(body.platform_fee !== undefined ? { platformFee: Number(body.platform_fee) } : {}),
        ...(body.gst_percentage !== undefined ? { gstPercentage: Number(body.gst_percentage) } : {}),
        ...(body.default_commission_pct !== undefined
          ? { defaultCommissionPct: Number(body.default_commission_pct) }
          : {}),
        ...(body.base_driver_payout !== undefined ? { baseDriverPayout: Number(body.base_driver_payout) } : {}),
        ...(body.per_km_rate !== undefined ? { perKmRate: Number(body.per_km_rate) } : {}),
        updatedBy: admin.email,
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();
  await exports.logAudit(admin, 'SYSTEM_SETTINGS_UPDATED', 'SETTINGS', '1', body);
  return exports.getSettings(updated);
};
