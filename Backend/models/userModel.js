const crypto = require('node:crypto');
const { User, Customer, OtpSession, nextSequence } = require('./mongoSchemas');
const { formatUser } = require('../middleware/auth');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, key] = storedHash.split(':');
  try {
    const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
  } catch {
    return false;
  }
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;

exports.findById = async (id) => {
  const doc = await User.findOne({ id: Number(id) }).lean();
  return formatUser(doc);
};

exports.findByPhone = async (phone) => {
  const doc = await User.findOne({ phone: String(phone).trim() }).lean();
  return formatUser(doc);
};

exports.findByEmail = async (email) => {
  return User.findOne({ email: String(email || '').trim().toLowerCase() }).lean();
};

exports.createOtpSession = async (key, otp) => {
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await OtpSession.deleteMany({ key });
  await OtpSession.create({
    key,
    otpHash: hashOtp(otp),
    expiresAt,
    attempts: 0,
    verified: false,
  });
  return { expiresAt: expiresAt.toISOString() };
};

exports.verifyOtpSession = async (key, otp) => {
  const session = await OtpSession.findOne({ key }).sort({ createdAt: -1 });
  if (!session) {
    return { ok: false, reason: 'No active OTP session found. Please request a new OTP.' };
  }
  if (session.expiresAt.getTime() < Date.now()) {
    return { ok: false, reason: 'OTP has expired. Please request a new one.' };
  }
  if (session.attempts >= 5) {
    return { ok: false, reason: 'Too many invalid attempts. Please request a new OTP.' };
  }
  if (session.otpHash !== hashOtp(otp)) {
    await OtpSession.updateOne({ _id: session._id }, { $inc: { attempts: 1 } });
    return { ok: false, reason: 'Incorrect OTP. Please verify and try again.' };
  }
  await OtpSession.deleteMany({ key });
  return { ok: true };
};

async function ensureCustomerProfile(userDoc) {
  const existing = await Customer.findOne({ userId: userDoc.id }).lean();
  if (!existing) {
    await Customer.create({
      id: await nextSequence('customers'),
      userId: userDoc.id,
      userRef: userDoc._id,
      phone: userDoc.phone || '',
      email: userDoc.email || '',
      name: userDoc.name || '',
      preferredCity: userDoc.defaultCity || '',
    });
  }
}

exports.createOrGetByPhone = async (phone) => {
  let userDoc = await User.findOne({ phone: String(phone).trim() });
  let isNew = false;
  if (!userDoc) {
    isNew = true;
    userDoc = await User.create({
      id: await nextSequence('users'),
      phone: String(phone).trim(),
      name: `Customer ${String(phone).slice(-4)}`,
      role: 'CUSTOMER',
      lastLoginAt: new Date(),
    });
  } else {
    userDoc.lastLoginAt = new Date();
    await userDoc.save();
  }
  await ensureCustomerProfile(userDoc);
  return { user: formatUser(userDoc), isNew };
};

exports.registerWithPassword = async ({ name, email, phone, password, city }) => {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').trim();
  if (cleanEmail) {
    const byEmail = await User.findOne({ email: cleanEmail }).lean();
    if (byEmail) return { conflict: 'An account with this email already exists.' };
  }
  if (cleanPhone) {
    const byPhone = await User.findOne({ phone: cleanPhone }).lean();
    if (byPhone) return { conflict: 'An account with this phone number already exists.' };
  }

  const userDoc = await User.create({
    id: await nextSequence('users'),
    email: cleanEmail || undefined,
    phone: cleanPhone || undefined,
    passwordHash: hashPassword(password),
    name: String(name || '').trim(),
    role: 'CUSTOMER',
    defaultCity: String(city || '').trim(),
    lastLoginAt: new Date(),
  });
  await ensureCustomerProfile(userDoc);
  return { user: formatUser(userDoc), isNew: true };
};

exports.updateProfile = async (userId, { name, email, default_city, avatar_url }) => {
  const userDoc = await User.findOne({ id: Number(userId) });
  if (!userDoc) return null;
  if (name !== undefined) userDoc.name = String(name).trim();
  if (email !== undefined) userDoc.email = email ? String(email).trim().toLowerCase() : undefined;
  if (default_city !== undefined) userDoc.defaultCity = String(default_city).trim();
  if (avatar_url !== undefined) userDoc.avatarUrl = String(avatar_url).trim();
  await userDoc.save();

  await Customer.updateOne(
    { userId: Number(userId) },
    {
      $set: {
        name: userDoc.name,
        email: userDoc.email || '',
        preferredCity: userDoc.defaultCity || '',
      },
    }
  );
  return formatUser(userDoc);
};
