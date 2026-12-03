const jwt = require('jsonwebtoken');
const { Driver } = require('../models/mongoSchemas');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'crimson_bite_dev_jwt_secret';
}

function formatDriver(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    _id: String(doc._id),
    phone: doc.phone || '',
    email: doc.email || '',
    full_name: doc.fullName || '',
    city: doc.city || '',
    profile_photo: doc.profilePhoto || '',
    vehicle_type: doc.vehicleType || 'Bike',
    vehicle_model: doc.vehicleModel || '',
    vehicle_number: doc.vehicleNumber || '',
    rc_number: doc.rcNumber || '',
    license_number: doc.licenseNumber || '',
    kyc_status: doc.kycStatus || 'NOT_SUBMITTED',
    is_online: Boolean(doc.isOnline),
    current_lat: doc.currentLat ?? null,
    current_lng: doc.currentLng ?? null,
    rating: doc.rating ?? 5.0,
    total_deliveries: doc.totalDeliveries ?? 0,
    created_at: doc.createdAt,
    updated_at: doc.updatedAt,
  };
}

function signDriverToken(driver) {
  return jwt.sign(
    { driverId: driver.id, phone: driver.phone || '', email: driver.email || '', role: 'DRIVER' },
    getJwtSecret(),
    { expiresIn: '30d' }
  );
}

async function authenticateDriver(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Driver authentication required.' });
    }

    const payload = jwt.verify(token, getJwtSecret());
    if (payload.role !== 'DRIVER' || !payload.driverId) {
      return res.status(401).json({ success: false, message: 'Invalid driver session token.' });
    }

    const driverDoc = await Driver.findOne({ id: Number(payload.driverId) }).lean();
    if (!driverDoc) {
      return res.status(401).json({ success: false, message: 'Driver account not found.' });
    }

    req.driver = formatDriver(driverDoc);
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired driver token.' });
  }
}

module.exports = {
  signDriverToken,
  authenticateDriver,
  formatDriver,
};
