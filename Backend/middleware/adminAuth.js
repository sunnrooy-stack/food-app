const jwt = require('jsonwebtoken');
const { AdminUser } = require('../models/mongoSchemas');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'crimson_bite_dev_jwt_secret';
}

function formatAdmin(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    _id: String(doc._id),
    email: doc.email,
    name: doc.name,
    role: doc.role,
    phone: doc.phone || '',
    is_active: Boolean(doc.isActive),
    last_login_at: doc.lastLoginAt,
    created_at: doc.createdAt,
  };
}

function signAdminToken(admin) {
  return jwt.sign(
    { adminId: admin.id, email: admin.email, adminRole: admin.role, role: 'ADMIN' },
    getJwtSecret(),
    { expiresIn: '12h' }
  );
}

async function authenticateAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Admin authentication required.' });
    }
    const payload = jwt.verify(token, getJwtSecret());
    if (payload.role !== 'ADMIN' || !payload.adminId) {
      return res.status(401).json({ success: false, message: 'Invalid admin token.' });
    }
    const adminDoc = await AdminUser.findOne({ id: Number(payload.adminId) }).lean();
    if (!adminDoc || !adminDoc.isActive) {
      return res.status(401).json({ success: false, message: 'Admin account disabled or not found.' });
    }
    req.admin = formatAdmin(adminDoc);
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired admin session.' });
  }
}

function requireSuperAdmin(req, res, next) {
  if (!req.admin || req.admin.role !== 'SUPER_ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Super Admin privileges required for this action.',
    });
  }
  next();
}

module.exports = {
  signAdminToken,
  authenticateAdmin,
  requireSuperAdmin,
  formatAdmin,
};
