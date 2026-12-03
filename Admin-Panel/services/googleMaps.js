let loadPromise = null;

export async function loadGoogleMaps() {
  if (typeof window === 'undefined') return null;
  if (window.google?.maps) return window.google.maps;
  if (loadPromise) return loadPromise;

  loadPromise = fetch('/api/public/integrations')
    .then((r) => r.json())
    .then((res) => {
      const apiKey = res?.integrations?.googleMaps?.apiKey;
      if (!apiKey) return null;
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places`;
        script.async = true;
        script.defer = true;
        script.onload = () => resolve(window.google?.maps || null);
        script.onerror = () => {
          loadPromise = null;
          reject(new Error('Failed to load Google Maps API.'));
        };
        document.head.appendChild(script);
      });
    })
    .catch(() => {
      loadPromise = null;
      return null;
    });

  return loadPromise;
}

