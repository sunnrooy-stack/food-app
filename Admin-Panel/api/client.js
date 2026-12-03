const API_BASE =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('.onrender.com')
    ? 'https://tubemartbackend.onrender.com/api'
    : '/api');

export function getAdminToken() {
  return localStorage.getItem('cb_admin_token') || '';
}

export function setAdminToken(token) {
  if (token) localStorage.setItem('cb_admin_token', token);
  else localStorage.removeItem('cb_admin_token');
}

export class AdminApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function adminRequest(path, options = {}) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new AdminApiError('No internet connection. Please check your network and retry.', 0, { offline: true });
  }

  const token = getAdminToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new AdminApiError(
      navigator.onLine ? 'Unable to reach server.' : 'You appear to be offline.',
      0
    );
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new AdminApiError(data?.message || `Request failed (${res.status})`, res.status, data);
  }
  if (!data) {
    throw new AdminApiError('Server returned an unexpected non-JSON response.', res.status);
  }
  return data;
}

