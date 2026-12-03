const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getDriverToken() {
  return localStorage.getItem('cb_driver_token') || '';
}

export function setDriverToken(token) {
  if (token) {
    localStorage.setItem('cb_driver_token', token);
  } else {
    localStorage.removeItem('cb_driver_token');
  }
}

export class DriverApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function driverRequest(path, options = {}) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new DriverApiError('No internet connection. Please check your network and retry.', 0, { offline: true });
  }

  const token = getDriverToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new DriverApiError(
      navigator.onLine
        ? 'Unable to connect to CrimsonBite server. Retrying...'
        : 'No internet connection. Please check your network.',
      0,
      { offline: !navigator.onLine }
    );
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new DriverApiError(data?.message || `Request failed (${res.status})`, res.status, data);
  }

  return data;
}

