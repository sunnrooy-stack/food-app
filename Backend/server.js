require('dotenv').config();
const fs = require('node:fs');
const http = require('node:http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const { connectMongo, getMongoStatus } = require('./config/mongo');
const { bootstrapPlatform } = require('./config/bootstrap');
const { initSocket } = require('./config/socket');
const { PUBLIC_PRODUCTS_DIR, getIntegrationsStatus } = require('./services/integrationsService');
const { generalLimiter, orderLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const catalogRoutes = require('./routes/catalogRoutes');
const customerRoutes = require('./routes/customerRoutes');
const cartRoutes = require('./routes/cartRoutes');
const addressRoutes = require('./routes/addressRoutes');
const couponRoutes = require('./routes/couponRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const orderRoutes = require('./routes/orderRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const supportRoutes = require('./routes/supportRoutes');
const driverRoutes = require('./routes/driverRoutes');
const adminRoutes = require('./routes/adminRoutes');

fs.mkdirSync(PUBLIC_PRODUCTS_DIR, { recursive: true });

const app = express();
const server = http.createServer(app);

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://localhost:5174,http://localhost:5175')
  .split(',')
  .map((s) => s.trim());

app.use(
  cors({
    origin: (origin, cb) => {
      if (
        !origin ||
        origin === 'null' ||
        allowedOrigins.includes(origin) ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:') ||
        origin.endsWith('.onrender.com')
      ) {
        return cb(null, true);
      }
      return cb(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '8mb' }));
app.use('/api', generalLimiter);
app.use('/uploads/products', express.static(PUBLIC_PRODUCTS_DIR));

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});
initSocket(io);

app.get('/api/health', (_req, res) => {
  const dbStatus = getMongoStatus();
  res.json({
    success: dbStatus.connected,
    service: 'CrimsonBite Food Delivery API',
    database: dbStatus,
    integrations: getIntegrationsStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/public', catalogRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/orders', orderLimiter, orderRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectMongo();
  await bootstrapPlatform();
  return new Promise((resolve) => {
    server.listen(PORT, () => {
      console.log(`CrimsonBite MongoDB Backend listening on http://localhost:${PORT}`);
      resolve(server);
    });
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[FATAL] Failed to start backend:', err);
    process.exit(1);
  });
}

module.exports = { app, server, io, startServer };
