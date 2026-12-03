export function cleanPhone(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 10);
}

export function isValidPhone(phone) {
  return /^\d{10}$/.test(cleanPhone(phone));
}

export function isValidOtp(otp) {
  return /^\d{4}$/.test(String(otp || '').trim());
}

export function isValidIfsc(ifsc) {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/i.test(String(ifsc || '').trim());
}

export function isValidEmail(email) {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

export function validateKycDocNumber(docType, value) {
  const val = String(value || '').trim().toUpperCase();
  if (docType === 'PHOTO') return true;
  if (docType === 'AADHAAR') return /^\d{12}$/.test(val.replace(/\s+/g, ''));
  if (docType === 'PAN') return /^[A-Z]{5}\d{4}[A-Z]$/.test(val);
  return val.length >= 6;
}

