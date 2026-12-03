import React, { useState, useEffect, useCallback, useRef } from 'react';
import { RefreshCw, MapPin, Bike, Store } from 'lucide-react';
import StatusBadge from '@components/StatusBadge';
import { adminApi } from '@api/adminApi';
import { getAdminSocket } from '@services/socket';
import { loadGoogleMaps } from '@services/googleMaps';

function projectCoord(lat, lng) {
  // Normalize Bengaluru city bounds (~12.90-13.02 lat, ~77.56-77.67 lng) onto 600x340 SVG
  const x = Math.max(30, Math.min(570, ((Number(lng) - 77.56) / 0.11) * 540 + 30));
  const y = Math.max(30, Math.min(310, 310 - ((Number(lat) - 12.90) / 0.12) * 280));
  return { x, y };
}

export default function LiveMapPage() {
  const [drivers, setDrivers] = useState([]);
  const [activeOrders, setActiveOrders] = useState([]);
  const mapRef = useRef(null);
  const [mapsReady, setMapsReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadGoogleMaps()
      .then((maps) => {
        if (!active || !maps || !mapRef.current) return;
        const firstDriver = drivers.find((d) => d.current_lat && d.current_lng);
        const center = firstDriver
          ? { lat: Number(firstDriver.current_lat), lng: Number(firstDriver.current_lng) }
          : { lat: 12.9716, lng: 77.5946 };
        const map = new maps.Map(mapRef.current, { center, zoom: 12 });
        drivers.forEach((d) => {
          if (d.current_lat && d.current_lng) {
            new maps.Marker({
              position: { lat: Number(d.current_lat), lng: Number(d.current_lng) },
              map,
              title: d.full_name,
            });
          }
        });
        setMapsReady(true);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [drivers]);

  const load = useCallback(async () => {
    const res = await adminApi.getLiveMap();
    setDrivers(res.drivers || []);
    setActiveOrders(res.activeOrders || []);
  }, []);

  useEffect(() => {
    load();
    const sock = getAdminSocket();
    const onLoc = ({ driverId, location }) => {
      if (!location) return;
      setDrivers((prev) =>
        prev.map((d) =>
          d.id === Number(driverId) ? { ...d, current_lat: location.lat, current_lng: location.lng } : d
        )
      );
    };
    const onOrderStatus = () => load();

    sock.on('admin:driver_location', onLoc);
    sock.on('admin:order_updated', onOrderStatus);
    sock.on('admin:new_order', onOrderStatus);
    sock.on('order:location', onLoc);
    sock.on('order:status', onOrderStatus);
    return () => {
      sock.off('admin:driver_location', onLoc);
      sock.off('admin:order_updated', onOrderStatus);
      sock.off('admin:new_order', onOrderStatus);
      sock.off('order:location', onLoc);
      sock.off('order:status', onOrderStatus);
    };
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-sm text-[#171717]">Live Fleet & Delivery Map</h3>
          <p className="text-xs text-neutral-500">
            {drivers.length} online drivers • {activeOrders.length} active deliveries
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="px-3.5 py-2 rounded-xl border border-neutral-200 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#E53935]" /> Sync GPS
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-neutral-200/80 overflow-hidden shadow-xs">
          <div className="bg-red-50/30 p-2">
            <div ref={mapRef} className={`w-full h-[360px] rounded-xl border border-neutral-100 ${mapsReady ? 'block' : 'hidden'}`} />
            {!mapsReady && (
            <svg viewBox="0 0 600 340" className="w-full h-[360px] rounded-xl bg-white border border-neutral-100">
              {/* Grid lines */}
              {[60, 120, 180, 240, 300].map((y) => (
                <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="#F5EAEA" strokeWidth="1" />
              ))}
              {[100, 200, 300, 400, 500].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="340" stroke="#F5EAEA" strokeWidth="1" />
              ))}

              {/* Active Order Routes */}
              {activeOrders.map((ord) => {
                const p1 = projectCoord(ord.restaurant_lat, ord.restaurant_lng);
                const p2 = projectCoord(ord.customer_lat, ord.customer_lng);
                return (
                  <g key={ord.id}>
                    <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#FCA5A5" strokeWidth="2.5" strokeDasharray="5 4" />
                    <circle cx={p1.x} cy={p1.y} r="7" fill="#171717" />
                    <circle cx={p2.x} cy={p2.y} r="7" fill="#B71C1C" />
                  </g>
                );
              })}

              {/* Online Drivers */}
              {drivers.map((drv) => {
                const pos = projectCoord(drv.current_lat, drv.current_lng);
                return (
                  <g key={drv.id} transform={`translate(${pos.x}, ${pos.y})`}>
                    <circle r="14" fill="#E53935" opacity="0.18" />
                    <circle r="9" fill="#E53935" stroke="#FFF" strokeWidth="2" />
                    <text y="3" textAnchor="middle" fontSize="8" fill="#FFF" fontWeight="bold">🛵</text>
                    <text y="20" textAnchor="middle" fontSize="9" fill="#171717" fontWeight="bold">
                      {drv.full_name.split(' ')[0]}
                    </text>
                  </g>
                );
              })}
            </svg>
            )}
          </div>
          <div className="px-4 py-3 border-t border-neutral-100 flex flex-wrap gap-4 text-xs text-neutral-600">
            <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#171717]" /> Restaurant Pickup</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#B71C1C]" /> Customer Drop</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#E53935]" /> Live Online Driver</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 space-y-3 max-h-[440px] overflow-y-auto">
          <h4 className="font-display font-bold text-sm text-[#171717]">Active Deliveries ({activeOrders.length})</h4>
          {activeOrders.length === 0 ? (
            <p className="text-xs text-neutral-400 py-8 text-center">No active orders in transit.</p>
          ) : (
            activeOrders.map((o) => (
              <div key={o.id} className="p-3 rounded-xl bg-neutral-50 border border-neutral-100 text-xs space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-mono font-bold">{o.order_number}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="font-semibold flex items-center gap-1"><Store className="w-3 h-3 text-[#E53935]" /> {o.restaurant_name}</p>
                <p className="text-neutral-500 truncate flex items-center gap-1"><MapPin className="w-3 h-3" /> {o.customer_address}</p>
                <p className="text-[11px] font-bold text-[#B71C1C] flex items-center gap-1">
                  <Bike className="w-3 h-3" /> {o.driver_name || 'Unassigned'} • ETA {o.eta_minutes}m
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

