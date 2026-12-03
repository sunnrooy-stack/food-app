// Real Android Capacitor Plugin + Web Permissions Service
// Zero fake permission states, zero fake GPS, zero READ_SMS / READ_CONTACTS.

function getNativePlugin() {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android') {
    return cap.Plugins?.DriverPermissions || null;
  }
  return null;
}

function mapBrowserState(state) {
  if (state === 'granted') return 'ALLOWED';
  if (state === 'denied') return 'DENIED';
  if (state === 'prompt') return 'PROMPT';
  return 'UNKNOWN';
}

let activeWebTracking = false;

export const androidPermissionsService = {
  isNativeAndroid() {
    return Boolean(getNativePlugin());
  },

  setWebTrackingActive(active) {
    activeWebTracking = Boolean(active);
  },

  async getPermissionStatus({ driverOnline = false, hasActiveOrder = false } = {}) {
    const plugin = getNativePlugin();
    if (plugin) {
      try {
        return await plugin.getPermissionStatus();
      } catch (err) {
        return {
          platform: 'ANDROID',
          error: err.message || 'Unable to query Android permissions',
          location: 'UNKNOWN',
          backgroundLocation: 'NOT_REQUIRED',
          notifications: 'UNKNOWN',
          camera: 'UNKNOWN',
          backgroundTracking: 'INACTIVE',
          batteryRestrictions: 'UNKNOWN',
        };
      }
    }

    // Genuine browser runtime inspection (never simulates Android OS states)
    let location = 'PROMPT';
    let notifications = 'PROMPT';
    let camera = 'PROMPT';

    try {
      if (navigator.permissions?.query) {
        const [locPerm, camPerm] = await Promise.all([
          navigator.permissions.query({ name: 'geolocation' }).catch(() => null),
          navigator.permissions.query({ name: 'camera' }).catch(() => null),
        ]);
        if (locPerm) location = mapBrowserState(locPerm.state);
        if (camPerm) camera = mapBrowserState(camPerm.state);
      }
    } catch {
      // Safe fallback if browser blocks Permissions API
    }

    if (typeof Notification !== 'undefined') {
      notifications =
        Notification.permission === 'granted'
          ? 'ALLOWED'
          : Notification.permission === 'denied'
          ? 'DENIED'
          : 'PROMPT';
    } else {
      notifications = 'NOT_SUPPORTED';
    }

    const bgRequired = Boolean(driverOnline || hasActiveOrder);

    return {
      platform: 'WEB',
      sdkInt: null,
      manufacturer: 'Web Browser',
      location,
      backgroundLocation: bgRequired ? 'WEB_FOREGROUND_ONLY' : 'NOT_REQUIRED',
      notifications,
      camera,
      backgroundTracking: activeWebTracking ? 'ACTIVE' : 'INACTIVE',
      batteryRestrictions: 'NOT_SUPPORTED_WEB',
    };
  },

  async requestLocationPermission() {
    const plugin = getNativePlugin();
    if (plugin) {
      return plugin.requestLocationPermission();
    }
    if (!navigator.geolocation) {
      throw new Error('Geolocation API is unavailable on this browser.');
    }
    await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        () => resolve(true),
        (err) => reject(new Error(err.message || 'Location permission denied.')),
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });
    return this.getPermissionStatus();
  },

  async requestBackgroundLocationPermission() {
    const plugin = getNativePlugin();
    if (plugin) {
      return plugin.requestBackgroundLocationPermission();
    }
    throw new Error('Android "Allow all the time" background location is only available inside the Android app.');
  },

  async requestNotificationPermission() {
    const plugin = getNativePlugin();
    if (plugin) {
      return plugin.requestNotificationPermission();
    }
    if (typeof Notification === 'undefined') {
      throw new Error('Notifications are not supported in this browser.');
    }
    await Notification.requestPermission();
    return this.getPermissionStatus();
  },

  async requestCameraPermission() {
    const plugin = getNativePlugin();
    if (plugin) {
      return plugin.requestCameraPermission();
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      return this.getPermissionStatus();
    }
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    } finally {
      stream?.getTracks().forEach((t) => t.stop());
    }
    return this.getPermissionStatus();
  },

  async startLocationService({ driverId, orderId = 0, authToken = '', apiBaseUrl = '' }) {
    const plugin = getNativePlugin();
    if (plugin) {
      return plugin.startLocationService({ driverId, orderId, authToken, apiBaseUrl });
    }
    activeWebTracking = true;
    return { active: true, mode: 'WEB_GEOLOCATION' };
  },

  async stopLocationService() {
    const plugin = getNativePlugin();
    if (plugin) {
      return plugin.stopLocationService();
    }
    activeWebTracking = false;
    return { active: false };
  },

  addNativeLocationListener(callback) {
    const plugin = getNativePlugin();
    if (!plugin?.addListener) return () => {};
    let handle = null;
    const promise = plugin.addListener('locationUpdate', callback);
    promise.then((h) => {
      handle = h;
    });
    return () => {
      handle?.remove?.();
    };
  },

  async dialPhone(phone) {
    const clean = String(phone || '').replace(/[^\d+]/g, '');
    if (!clean) {
      throw new Error('Phone number is unavailable for this contact.');
    }
    const plugin = getNativePlugin();
    if (plugin) {
      return plugin.dialPhone({ phone: clean });
    }
    window.location.href = `tel:${clean}`;
    return { dialed: true };
  },

  async startSmsConsent() {
    const plugin = getNativePlugin();
    if (!plugin) {
      return { supported: false };
    }
    const res = await plugin.startSmsConsent();
    return { supported: true, otp: res?.otp || '' };
  },

  async enqueueBackgroundSync(reason = 'SYNC') {
    const plugin = getNativePlugin();
    if (!plugin) return { queued: false, mode: 'WEB' };
    return plugin.enqueueBackgroundSync({ reason });
  },

  async openAppSettings() {
    const plugin = getNativePlugin();
    if (plugin) {
      return plugin.openAppSettings();
    }
    throw new Error('Open your browser Site Settings to modify permissions.');
  },

  async openBatterySettings() {
    const plugin = getNativePlugin();
    if (plugin) {
      return plugin.openBatteryOptimizationSettings();
    }
    throw new Error('Android battery optimization settings are only available on Android devices.');
  },
};

