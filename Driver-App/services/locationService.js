import { buildGoogleMapsUrl } from '@utils/formatters';

export const locationService = {
  getCurrentPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported.'));
        return;
      }
      const onSuccess = (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });

      navigator.geolocation.getCurrentPosition(
        onSuccess,
        (err) => {
          if (err.code === 3 || err.code === 2) {
            navigator.geolocation.getCurrentPosition(
              onSuccess,
              (fallbackErr) => reject(new Error(fallbackErr.message || 'Location permission denied.')),
              { enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 }
            );
            return;
          }
          reject(new Error(err.message || 'Location permission denied.'));
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
      );
    });
  },

  watchPosition(onUpdate, onError) {
    if (!navigator.geolocation) return null;
    return navigator.geolocation.watchPosition(
      (pos) =>
        onUpdate({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          heading: pos.coords.heading || 0,
        }),
      (err) => onError?.(err),
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 8000 }
    );
  },

  clearWatch(watchId) {
    if (watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId);
    }
  },

  openGoogleMaps(lat, lng, label) {
    const url = buildGoogleMapsUrl(lat, lng, label);
    window.open(url, '_blank', 'noopener,noreferrer');
  },
};

