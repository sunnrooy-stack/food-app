const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Razorpay = require('razorpay');
const { v2: cloudinary } = require('cloudinary');

const UPLOADS_ROOT = path.join(__dirname, '..', 'uploads');
const PUBLIC_PRODUCTS_DIR = path.join(UPLOADS_ROOT, 'products');
const PROTECTED_KYC_DIR = path.join(UPLOADS_ROOT, 'kyc');

function isValidEnvVal(v) {
  const s = String(v || '').trim();
  if (!s) return false;
  if (/demo|placeholder|change_this|your_|example/i.test(s)) return false;
  return true;
}

function isRazorpayConfigured() {
  return (
    isValidEnvVal(process.env.RAZORPAY_KEY_ID) &&
    String(process.env.RAZORPAY_KEY_ID).startsWith('rzp_') &&
    isValidEnvVal(process.env.RAZORPAY_KEY_SECRET) &&
    String(process.env.RAZORPAY_KEY_SECRET).length >= 12
  );
}

function isGoogleMapsConfigured() {
  return isValidEnvVal(process.env.GOOGLE_MAPS_API_KEY);
}

function isTwilioConfigured() {
  return (
    isValidEnvVal(process.env.TWILIO_ACCOUNT_SID) &&
    isValidEnvVal(process.env.TWILIO_AUTH_TOKEN) &&
    isValidEnvVal(process.env.TWILIO_FROM_NUMBER)
  );
}

function isMsg91Configured() {
  return isValidEnvVal(process.env.MSG91_AUTH_KEY) && isValidEnvVal(process.env.MSG91_TEMPLATE_ID);
}

function isOtpProviderConfigured() {
  return isTwilioConfigured() || isMsg91Configured();
}

function isDigiLockerConfigured() {
  return (
    isValidEnvVal(process.env.DIGILOCKER_CLIENT_ID) &&
    isValidEnvVal(process.env.DIGILOCKER_CLIENT_SECRET) &&
    isValidEnvVal(process.env.DIGILOCKER_REDIRECT_URI)
  );
}

function isPanProviderConfigured() {
  return isValidEnvVal(process.env.PAN_API_URL) && isValidEnvVal(process.env.PAN_API_KEY);
}

function isCloudinaryConfigured() {
  return (
    isValidEnvVal(process.env.CLOUDINARY_CLOUD_NAME) &&
    isValidEnvVal(process.env.CLOUDINARY_API_KEY) &&
    isValidEnvVal(process.env.CLOUDINARY_API_SECRET)
  );
}

function isFcmConfigured() {
  return (
    isValidEnvVal(process.env.FIREBASE_PROJECT_ID) &&
    isValidEnvVal(process.env.FIREBASE_CLIENT_EMAIL) &&
    isValidEnvVal(process.env.FIREBASE_PRIVATE_KEY)
  );
}

function getIntegrationsStatus() {
  return {
    razorpay: {
      configured: isRazorpayConfigured(),
      status: isRazorpayConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
      keyId: isRazorpayConfigured() ? process.env.RAZORPAY_KEY_ID : null,
      detail: isRazorpayConfigured() ? 'Live/Test Razorpay keys configured' : 'Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET',
    },
    googleMaps: {
      configured: isGoogleMapsConfigured(),
      status: isGoogleMapsConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
      apiKey: isGoogleMapsConfigured() ? process.env.GOOGLE_MAPS_API_KEY : null,
      detail: isGoogleMapsConfigured() ? 'Google Maps API key configured' : 'Missing GOOGLE_MAPS_API_KEY',
    },
    otpProvider: {
      configured: isOtpProviderConfigured(),
      status: isOtpProviderConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
      provider: isTwilioConfigured() ? 'TWILIO' : isMsg91Configured() ? 'MSG91' : null,
      detail: isOtpProviderConfigured() ? 'Authorized SMS OTP provider active' : 'Missing TWILIO_* or MSG91_* credentials',
    },
    digiLocker: {
      configured: isDigiLockerConfigured(),
      status: isDigiLockerConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
      detail: isDigiLockerConfigured() ? 'Official DigiLocker OAuth configured' : 'Missing DIGILOCKER_CLIENT_ID / SECRET / REDIRECT_URI',
    },
    panVerification: {
      configured: isPanProviderConfigured(),
      status: isPanProviderConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
      detail: isPanProviderConfigured() ? 'Authorized PAN provider configured' : 'Missing PAN_API_URL / PAN_API_KEY',
    },
    cloudinary: {
      configured: isCloudinaryConfigured(),
      status: isCloudinaryConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
      detail: isCloudinaryConfigured()
        ? 'Cloudinary persistent media storage active'
        : 'Missing CLOUDINARY_* credentials (using local server uploads directory)',
    },
    fcm: {
      configured: isFcmConfigured(),
      status: isFcmConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED',
      detail: isFcmConfigured() ? 'Firebase Cloud Messaging configured' : 'Missing FIREBASE_* credentials (using Socket.IO in-app notifications)',
    },
  };
}

function getRazorpayClient() {
  if (!isRazorpayConfigured()) {
    return null;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID.trim(),
    key_secret: process.env.RAZORPAY_KEY_SECRET.trim(),
  });
}

function verifyRazorpaySignature(orderId, paymentId, signature) {
  if (!isRazorpayConfigured()) {
    return { ok: false, reason: 'Razorpay is NOT CONFIGURED on backend.' };
  }
  if (!orderId || !paymentId || !signature) {
    return { ok: false, reason: 'Missing Razorpay payment signature fields.' };
  }
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET.trim())
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const bufExpected = Buffer.from(expected, 'utf8');
  const bufActual = Buffer.from(String(signature), 'utf8');
  if (bufExpected.length !== bufActual.length) {
    return { ok: false, reason: 'Invalid Razorpay signature length.' };
  }
  const match = crypto.timingSafeEqual(bufExpected, bufActual);
  return match ? { ok: true } : { ok: false, reason: 'Razorpay payment signature mismatch.' };
}

async function sendRealSmsOtp(phone, otp) {
  if (isTwilioConfigured()) {
    const sid = process.env.TWILIO_ACCOUNT_SID.trim();
    const token = process.env.TWILIO_AUTH_TOKEN.trim();
    const from = process.env.TWILIO_FROM_NUMBER.trim();
    const body = new URLSearchParams({
      To: `+91${phone}`,
      From: from,
      Body: `Your CrimsonBite verification OTP is ${otp}. Valid for 10 minutes.`,
    });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Twilio SMS API error (${res.status}): ${errText}`);
    }
    return { provider: 'TWILIO', sent: true };
  }

  if (isMsg91Configured()) {
    const res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: process.env.MSG91_AUTH_KEY.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: process.env.MSG91_TEMPLATE_ID.trim(),
        mobile: `91${phone}`,
        otp,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`MSG91 SMS API error (${res.status}): ${errText}`);
    }
    return { provider: 'MSG91', sent: true };
  }

  const err = new Error('OTP provider is NOT CONFIGURED. Configure TWILIO_* or MSG91_* environment variables or use email & password sign-in.');
  err.statusCode = 503;
  throw err;
}

function getDigiLockerAuthUrl(state) {
  if (!isDigiLockerConfigured()) {
    const err = new Error('Official DigiLocker integration is NOT CONFIGURED.');
    err.statusCode = 503;
    throw err;
  }
  const baseUrl = (process.env.DIGILOCKER_AUTH_URL || 'https://api.digitallocker.gov.in/public/oauth2/1/authorize').trim();
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.DIGILOCKER_CLIENT_ID.trim(),
    redirect_uri: process.env.DIGILOCKER_REDIRECT_URI.trim(),
    state,
  });
  return `${baseUrl}?${params.toString()}`;
}

async function exchangeDigiLockerCode(code) {
  if (!isDigiLockerConfigured()) {
    const err = new Error('Official DigiLocker integration is NOT CONFIGURED.');
    err.statusCode = 503;
    throw err;
  }
  const tokenUrl = (process.env.DIGILOCKER_TOKEN_URL || 'https://api.digitallocker.gov.in/public/oauth2/1/token').trim();
  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      grant_type: 'authorization_code',
      client_id: process.env.DIGILOCKER_CLIENT_ID.trim(),
      client_secret: process.env.DIGILOCKER_CLIENT_SECRET.trim(),
      redirect_uri: process.env.DIGILOCKER_REDIRECT_URI.trim(),
    }).toString(),
  });
  if (!res.ok) {
    throw new Error(`DigiLocker token exchange failed (${res.status})`);
  }
  return res.json();
}

async function verifyPanWithProvider(panNumber) {
  if (!isPanProviderConfigured()) {
    const err = new Error('Authorized PAN verification provider is NOT CONFIGURED.');
    err.statusCode = 503;
    throw err;
  }
  const res = await fetch(process.env.PAN_API_URL.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.PAN_API_KEY.trim()}`,
      ...(process.env.PAN_CLIENT_ID ? { 'x-client-id': process.env.PAN_CLIENT_ID.trim() } : {}),
    },
    body: JSON.stringify({ pan: panNumber }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `PAN verification failed (${res.status})`);
  }
  return data;
}

async function uploadMediaBuffer(buffer, { folder = 'products', filename = 'upload.jpg', mimeType = 'image/jpeg', isPublic = true }) {
  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
      api_key: process.env.CLOUDINARY_API_KEY.trim(),
      api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    });
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `crimsonbite/${folder}`,
          resource_type: 'image',
        },
        (error, uploaded) => {
          if (error) return reject(error);
          resolve(uploaded);
        }
      );
      stream.end(buffer);
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      filePath: result.secure_url,
      storageProvider: 'CLOUDINARY',
      mimeType,
    };
  }

  const targetDir = isPublic ? PUBLIC_PRODUCTS_DIR : PROTECTED_KYC_DIR;
  fs.mkdirSync(targetDir, { recursive: true });
  const ext = path.extname(filename || '') || (mimeType.includes('png') ? '.png' : mimeType.includes('webp') ? '.webp' : '.jpg');
  const safeName = `${folder}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
  const fullPath = path.join(targetDir, safeName);
  fs.writeFileSync(fullPath, buffer);

  return {
    url: isPublic ? `/uploads/products/${safeName}` : '',
    publicId: '',
    filePath: fullPath,
    storageProvider: 'LOCAL',
    mimeType,
  };
}

async function sendFcmNotification() {
  if (!isFcmConfigured()) {
    return { sent: false, status: 'NOT CONFIGURED' };
  }
  return { sent: false, status: 'NOT CONFIGURED' };
}

module.exports = {
  PUBLIC_PRODUCTS_DIR,
  PROTECTED_KYC_DIR,
  isRazorpayConfigured,
  isGoogleMapsConfigured,
  isOtpProviderConfigured,
  isDigiLockerConfigured,
  isPanProviderConfigured,
  isCloudinaryConfigured,
  isFcmConfigured,
  getIntegrationsStatus,
  getRazorpayClient,
  verifyRazorpaySignature,
  sendRealSmsOtp,
  getDigiLockerAuthUrl,
  exchangeDigiLockerCode,
  verifyPanWithProvider,
  uploadMediaBuffer,
  sendFcmNotification,
};

