import React, { useEffect, useRef, useState } from 'react';
import { Navigation, MapPin, Wifi } from 'lucide-react';
import { locationService } from '@services/locationService';
import { loadGoogleMaps } from '@services/googleMaps';

export default function LiveMapCard({
  originLabel = 'You',
  destLabel = 'Destination',
  destLat,
  destLng,
  destAddress,
  progress = 0.25,
  gpsMode = 'GPS',
  etaMinutes,
  mapHeightClass = 'h-44',
}) {
  const mapRef = useRef(null);
  const [mapsReady, setMapsReady] = useState(false);

  useEffect(() => {
    let active = true;
    const lat = Number(destLat);
    const lng = Number(destLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    loadGoogleMaps()
      .then((maps) => {
        if (!active || !maps || !mapRef.current) return;
        const map = new maps.Map(mapRef.current, {
          center: { lat, lng },
          zoom: 15,
          disableDefaultUI: true,
          zoomControl: true,
        });
        new maps.Marker({
          position: { lat, lng },
          map,
          title: destLabel,
        });
        setMapsReady(true);
      })
      .catch(() => null);

    return () => {
      active = false;
    };
  }, [destLat, destLng, destLabel]);
  const t = Math.max(0.06, Math.min(0.94, progress));
  const riderX = 48 + (312 - 48) * t;
  const riderY = 128 - Math.sin(t * Math.PI) * 52;

  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-neutral-100 shadow-sm">
      <div className="crimson-gradient text-white px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 shrink-0" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-red-100 font-bold">
              {etaMinutes ? `ETA ~${etaMinutes} mins` : 'Live Route'}
            </p>
            <p className="font-display font-bold text-sm truncate">{destLabel}</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 bg-white/20 px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0">
          <Wifi className="w-3 h-3" /> {gpsMode}
        </span>
      </div>

      <div className={`relative bg-red-50/35 ${mapHeightClass} w-full`}>
        <div ref={mapRef} className={`w-full h-full ${mapsReady ? 'block' : 'hidden'}`} />
        {!mapsReady && (
        <svg viewBox="0 0 360 170" className="w-full h-full">
          <path
            d="M0 40 H360 M0 90 H360 M0 140 H360 M60 0 V170 M140 0 V170 M220 0 V170 M300 0 V170"
            stroke="#F3E8E8"
            strokeWidth="1.5"
          />
          <path
            d="M 48 128 Q 180 24 312 128"
            fill="none"
            stroke="#FECACA"
            strokeWidth="5"
            strokeDasharray="8 6"
          />
          <path
            d="M 48 128 Q 180 24 312 128"
            fill="none"
            stroke="#E53935"
            strokeWidth="4"
            strokeDasharray="320"
            strokeDashoffset={320 * (1 - t)}
          />
          <circle cx="48" cy="128" r="13" fill="#171717" />
          <text x="48" y="132" textAnchor="middle" fontSize="10" fill="#FFF" fontWeight="bold">A</text>
          <text x="48" y="156" textAnchor="middle" fontSize="9" fill="#525252" fontWeight="bold">
            {originLabel.slice(0, 14)}
          </text>

          <circle cx="312" cy="128" r="13" fill="#B71C1C" />
          <text x="312" y="132" textAnchor="middle" fontSize="10" fill="#FFF" fontWeight="bold">B</text>
          <text x="312" y="156" textAnchor="middle" fontSize="9" fill="#525252" fontWeight="bold">
            {destLabel.slice(0, 14)}
          </text>

          <g transform={`translate(${riderX}, ${riderY})`} className="transition-all duration-700">
            <circle r="15" fill="#E53935" opacity="0.2" />
            <circle r="10" fill="#E53935" stroke="#FFFFFF" strokeWidth="2.5" />
            <text y="3.5" textAnchor="middle" fontSize="9" fill="#FFF">🛵</text>
          </g>
        </svg>
        )}

        <button
          type="button"
          onClick={() => locationService.openGoogleMaps(destLat, destLng, destAddress || destLabel)}
          className="absolute bottom-3 right-3 bg-[#171717] hover:bg-black text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-lg inline-flex items-center gap-1.5 active:scale-95 transition"
        >
          <Navigation className="w-3.5 h-3.5 text-[#E53935]" />
          Open Google Maps
        </button>
      </div>
    </div>
  );
}

