const jwt = require('jsonwebtoken');
const { Driver, DriverLocation, Order, AdminUser, User, nextSequence } = require('../models/mongoSchemas');

let ioInstance = null;

function getJwtSecret() {
  return process.env.JWT_SECRET || 'crimson_bite_dev_jwt_secret';
}

const ORDER_STATUS_EVENT_MAP = {
  PLACED: 'order:created',
  CONFIRMED: 'order:confirmed',
  PREPARING: 'order:preparing',
  READY_FOR_PICKUP: 'order:ready',
  PICKED_UP: 'order:picked_up',
  OUT_FOR_DELIVERY: 'order:out_for_delivery',
  DELIVERED: 'order:delivered',
  CANCELLED: 'order:cancelled',
};

function initSocket(io) {
  ioInstance = io;

  // Authenticate socket connections using JWT when token is provided; allow public catalog room for unauthenticated visitors
  io.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();

      if (!rawToken) {
        socket.auth = { role: 'PUBLIC', authenticated: false };
        return next();
      }

      const payload = jwt.verify(rawToken, getJwtSecret());
      if (payload.role === 'ADMIN' && payload.adminId) {
        const admin = await AdminUser.findOne({ id: Number(payload.adminId), isActive: true }).lean();
        if (!admin) return next(new Error('Unauthorized admin socket'));
        socket.auth = { role: 'ADMIN', adminId: admin.id, adminRole: admin.role, authenticated: true };
        return next();
      }

      if (payload.role === 'DRIVER' && payload.driverId) {
        const driver = await Driver.findOne({ id: Number(payload.driverId) }).lean();
        if (!driver) return next(new Error('Unauthorized driver socket'));
        socket.auth = {
          role: 'DRIVER',
          driverId: driver.id,
          kycStatus: driver.kycStatus,
          isOnline: driver.isOnline,
          authenticated: true,
        };
        return next();
      }

      if (payload.userId) {
        const user = await User.findOne({ id: Number(payload.userId) }).lean();
        if (!user || user.isBlocked) return next(new Error('Unauthorized user socket'));
        socket.auth = { role: 'CUSTOMER', userId: user.id, authenticated: true };
        return next();
      }

      return next(new Error('Invalid socket token payload'));
    } catch {
      return next(new Error('Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    // Public catalog sync room for all connected customers/visitors
    socket.join('public:catalog');

    // Auto-join authorized role rooms from verified JWT
    if (socket.auth?.role === 'CUSTOMER' && socket.auth.userId) {
      socket.join(`user:${socket.auth.userId}`);
    } else if (socket.auth?.role === 'DRIVER' && socket.auth.driverId) {
      socket.driverId = socket.auth.driverId;
      socket.join(`driver:${socket.auth.driverId}`);
      if (socket.auth.isOnline && socket.auth.kycStatus === 'APPROVED') {
        socket.join('drivers:online');
      }
    } else if (socket.auth?.role === 'ADMIN') {
      socket.join('admin:room');
    }

    // Room join handlers strictly enforce ownership/authorization
    socket.on('join_user', (userId) => {
      if (socket.auth?.role === 'CUSTOMER' && Number(userId) === socket.auth.userId) {
        socket.join(`user:${socket.auth.userId}`);
      }
    });

    socket.on('join_admin', () => {
      if (socket.auth?.role === 'ADMIN') {
        socket.join('admin:room');
      }
    });

    socket.on('join_order', async (orderId) => {
      if (!orderId || !socket.auth?.authenticated) return;
      const numOrderId = Number(orderId);
      const order = await Order.findOne({ id: numOrderId }).lean();
      if (!order) return;
      const allowed =
        socket.auth.role === 'ADMIN' ||
        (socket.auth.role === 'CUSTOMER' && order.userId === socket.auth.userId) ||
        (socket.auth.role === 'DRIVER' && order.driverId === socket.auth.driverId);
      if (allowed) {
        socket.join(`order:${numOrderId}`);
      }
    });

    socket.on('leave_order', (orderId) => {
      if (orderId) socket.leave(`order:${Number(orderId)}`);
    });

    socket.on('join_driver', async (driverId) => {
      if (socket.auth?.role !== 'DRIVER' || Number(driverId) !== socket.auth.driverId) return;
      socket.join(`driver:${socket.auth.driverId}`);
      const drv = await Driver.findOne({ id: socket.auth.driverId }).lean();
      if (drv && drv.isOnline && drv.kycStatus === 'APPROVED') {
        socket.join('drivers:online');
      }
    });

    socket.on('driver_online', async () => {
      if (socket.auth?.role !== 'DRIVER') return;
      const drv = await Driver.findOne({ id: socket.auth.driverId }).lean();
      if (drv && drv.isOnline && drv.kycStatus === 'APPROVED') {
        socket.join('drivers:online');
      }
    });

    socket.on('driver_offline', () => {
      if (socket.auth?.role === 'DRIVER') {
        socket.leave('drivers:online');
      }
    });

    // Real driver GPS update from authenticated driver socket
    socket.on('driver:gps_update', async ({ lat, lng, orderId, progress, eta_minutes, accuracy, speed }) => {
      try {
        if (socket.auth?.role !== 'DRIVER') return;
        const id = socket.auth.driverId;
        if (!id || lat === undefined || lng === undefined) return;
        const numLat = Number(lat);
        const numLng = Number(lng);
        if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) return;

        await Driver.updateOne(
          { id },
          { $set: { currentLat: numLat, currentLng: numLng, lastLocationAt: new Date() } }
        );

        const activeOrder = orderId
          ? await Order.findOne({ id: Number(orderId), driverId: id }).lean()
          : await Order.findOne({ driverId: id, status: { $nin: ['DELIVERED', 'CANCELLED'] } })
              .sort({ id: -1 })
              .lean();

        await DriverLocation.create({
          id: await nextSequence('driverLocations'),
          driverId: id,
          orderId: activeOrder ? activeOrder.id : null,
          lat: numLat,
          lng: numLng,
          accuracy: accuracy !== undefined ? Number(accuracy) : null,
          speed: speed !== undefined ? Number(speed) : null,
          progress: progress !== undefined ? Number(progress) : null,
          etaMinutes: eta_minutes !== undefined ? Number(eta_minutes) : null,
          recordedAt: new Date(),
        });

        const payload = {
          driverId: id,
          orderId: activeOrder ? activeOrder.id : null,
          lat: numLat,
          lng: numLng,
          location: { lat: numLat, lng: numLng },
          progress: progress ?? null,
          eta_minutes: eta_minutes ?? activeOrder?.etaMinutes ?? null,
          timestamp: new Date().toISOString(),
        };

        emitToAdmin('admin:driver_location', payload);
        emitToDriver(id, 'driver:location_update', payload);

        if (activeOrder) {
          emitToOrderAndUser(activeOrder.id, activeOrder.userId, 'driver:location_updated', payload);
          emitToOrderAndUser(activeOrder.id, activeOrder.userId, 'order:location', payload);
        }
      } catch (err) {
        console.error('[Socket driver:gps_update Error]', err.message);
      }
    });
  });

  return io;
}

function getIO() {
  return ioInstance;
}

function emitToOrderAndUser(orderId, userId, event, payload) {
  if (!ioInstance) return;
  if (orderId) ioInstance.to(`order:${orderId}`).emit(event, payload);
  if (userId) ioInstance.to(`user:${userId}`).emit(event, payload);
}

function emitOrderLifecycleEvent(order, extra = {}) {
  if (!ioInstance || !order) return;
  const eventName = ORDER_STATUS_EVENT_MAP[order.status] || 'order:updated';
  const payload = {
    orderId: order.id,
    order_number: order.order_number || order.orderNumber,
    status: order.status,
    eta_minutes: order.eta_minutes ?? order.etaMinutes,
    order,
    ...extra,
  };
  emitToOrderAndUser(order.id, order.user_id ?? order.userId, eventName, payload);
  emitToOrderAndUser(order.id, order.user_id ?? order.userId, 'order:status', payload);
  emitToAdmin('admin:order_updated', payload);
}

function emitNewOrderToOnlineDrivers(orderPayload) {
  if (!ioInstance || !orderPayload) return;
  ioInstance.to('drivers:online').emit('driver:order_request', orderPayload);
  ioInstance.to('drivers:online').emit('driver:new_order', orderPayload);
}

function emitToDriver(driverId, event, payload) {
  if (!ioInstance || !driverId) return;
  ioInstance.to(`driver:${driverId}`).emit(event, payload);
}

function emitToAdmin(event, payload) {
  if (!ioInstance) return;
  ioInstance.to('admin:room').emit(event, payload);
}

function emitPublicCatalogEvent(event, payload) {
  if (!ioInstance) return;
  ioInstance.to('public:catalog').emit(event, payload);
}

module.exports = {
  initSocket,
  getIO,
  emitToOrderAndUser,
  emitOrderLifecycleEvent,
  emitNewOrderToOnlineDrivers,
  emitToDriver,
  emitToAdmin,
  emitPublicCatalogEvent,
};
