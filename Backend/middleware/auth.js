const jwt = require('jsonwebtoken');
const { User } = require('../models/mongoSchemas');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'crimson_bite_dev_jwt_secret';
}

function formatUser(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    _id: String(doc._id),
    phone: doc.phone || '',
    email: doc.email || '',
    name: doc.name || '',
    role: doc.role || 'CUSTOMER',
    default_city: doc.defaultCity || '',
    avatar_url: doc.avatarUrl || '',
    is_blocked: Boolean(doc.isBlocked),
    block_reason: doc.blockReason || '',
    created_at: doc.createdAt,
  };
}

function signToken(user, sessionId = '') {
  return jwt.sign(
    {
      userId: user.id,
      phone: user.phone || '',
      email: user.email || '',
      role: 'CUSTOMER',
      sessionId: sessionId || '',
    },
    getJwtSecret(),
    { expiresIn: '30d' }
  );
}

function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
    }

    const payload = verifyToken(token);
    if (!payload.userId) {
      return res.status(401).json({ success: false, message: 'Invalid session token.' });
    }

    const userDoc = await User.findOne({ id: Number(payload.userId) }).lean();
    if (!userDoc) {
      return res.status(401).json({ success: false, message: 'Session user no longer exists.' });
    }
    if (userDoc.isBlocked) {
      return res.status(403).json({
        success: false,
        message: userDoc.blockReason || 'Your account has been restricted by Administrator.',
      });
    }
    if (userDoc.activeSessionId && payload.sessionId !== userDoc.activeSessionId) {
      return res.status(401).json({
        success: false,
        code: 'SESSION_INVALIDATED',
        message: 'Your account has been logged in on another device. Please log in again.',
      });
    }

    req.user = formatUser(userDoc);
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (token) {
      const payload = verifyToken(token);
      if (payload.userId) {
        const userDoc = await User.findOne({ id: Number(payload.userId) }).lean();
        if (userDoc && !userDoc.isBlocked) {
          req.user = formatUser(userDoc);
        }
      }
    }
  } catch {
    // Public fallback without user
  }
  next();
}

module.exports = {
  signToken,
  verifyToken,
  authenticateToken,
  optionalAuth,
  formatUser,
};
