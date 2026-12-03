let loadPromise = null;

export async function loadGoogleMapsPlaces(apiKey) {
  if (typeof window === 'undefined' || !apiKey) return null;
  if (window.google?.maps?.places) return window.google.maps;
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google?.maps || null);
    script.onerror = () => {
      loadPromise = null;
      reject(new Error('Failed to load Google Maps JavaScript API.'));
    };
    document.head.appendChild(script);
  });
  return loadPromise;
}

