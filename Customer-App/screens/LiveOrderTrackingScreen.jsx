import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bike,
  Phone,
  CheckCircle2,
  Clock,
  Store,
  ChefHat,
  Home,
  Wifi,
  HelpCircle,
} from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import VegBadge from '@components/VegBadge';
import SkeletonCard from '@components/SkeletonCard';
import ErrorState from '@components/ErrorState';
import { api } from '@frontend/services/api';
import { getSocket } from '@frontend/services/socket';
import { loadGoogleMapsPlaces } from '@frontend/services/googleMaps';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

const STEPS = [
  { key: 'PLACED', label: 'Order Placed', icon: CheckCircle2, sub: 'Sent to restaurant' },
  { key: 'CONFIRMED', label: 'Confirmed', icon: Store, sub: 'Restaurant accepted' },
  { key: 'PREPARING', label: 'Preparing Meal', icon: ChefHat, sub: 'Chef is cooking fresh' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', icon: Bike, sub: 'Rider on the way' },
  { key: 'DELIVERED', label: 'Delivered', icon: Home, sub: 'Enjoy your meal!' },
];

export default function LiveOrderTrackingScreen() {
  const { params, navigate, resetTo } = useNavigation();
  const orderId = params.orderId;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [riderProgress, setRiderProgress] = useState(0.1);
  const [socketConnected, setSocketConnected] = useState(false);
  const mapRef = useRef(null);
  const [mapsReady, setMapsReady] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/public/integrations')
      .then((r) => r.json())
      .then((data) => {
        const key = data?.googleMaps?.apiKey;
        if (!key) return null;
        return loadGoogleMapsPlaces(key);
      })
      .then((gmaps) => {
        if (!active || !gmaps || !mapRef.current || !order) return;
        const lat = Number(order.delivery_lat || order.restaurant_lat || 12.9716);
        const lng = Number(order.delivery_lng || order.restaurant_lng || 77.5946);
        const map = new gmaps.Map(mapRef.current, {
          center: { lat, lng },
          zoom: 14,
          disableDefaultUI: true,
          zoomControl: true,
        });
        new gmaps.Marker({
          position: { lat, lng },
          map,
          title: order.restaurant_name || 'Delivery Location',
        });
        setMapsReady(true);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [order?.id, order?.delivery_lat, order?.delivery_lng, order?.restaurant_lat, order?.restaurant_lng]);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getOrderById(orderId);
      setOrder(res.order);
      if (res.order.status === 'DELIVERED') setRiderProgress(1);
      else if (res.order.status === 'OUT_FOR_DELIVERY') setRiderProgress(0.55);
      else setRiderProgress(0.08);
    } catch (err) {
      setError(err.message || 'Unable to load order tracking.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (!orderId) return;
    const socket = getSocket();
    setSocketConnected(socket.connected);
    socket.emit('join_order', orderId);

    const onConnect = () => {
      setSocketConnected(true);
      socket.emit('join_order', orderId);
      loadOrder();
    };
    const onDisconnect = () => setSocketConnected(false);

    const onStatus = (payload) => {
      if (Number(payload.orderId) !== Number(orderId)) return;
      if (payload.order) {
        setOrder(payload.order);
      }
      if (payload.status === 'DELIVERED') setRiderProgress(1);
    };

    const onLocation = (payload) => {
      if (payload.orderId && Number(payload.orderId) !== Number(orderId)) return;
      if (typeof payload.progress === 'number') {
        setRiderProgress(payload.progress);
      }
      if (typeof payload.eta_minutes === 'number') {
        setOrder((prev) => (prev ? { ...prev, eta_minutes: payload.eta_minutes } : prev));
      }
    };

    const statusEvents = [
      'order:confirmed',
      'order:preparing',
      'order:ready',
      'order:picked_up',
      'order:out_for_delivery',
      'order:delivered',
      'order:cancelled',
      'order:status',
    ];

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    statusEvents.forEach((ev) => socket.on(ev, onStatus));
    socket.on('driver:location_updated', onLocation);
    socket.on('order:location', onLocation);

    return () => {
      socket.emit('leave_order', orderId);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      statusEvents.forEach((ev) => socket.off(ev, onStatus));
      socket.off('driver:location_updated', onLocation);
      socket.off('order:location', onLocation);
    };
  }, [orderId, loadOrder]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <MobileHeader title="Live Tracking" />
        <div className="p-4 space-y-4">
          <div className="h-56 rounded-3xl skeleton-shimmer" />
          <SkeletonCard variant="row" />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <MobileHeader title="Live Tracking" />
        <div className="p-4">
          <ErrorState message={error || 'Order not found.'} onRetry={loadOrder} />
        </div>
      </div>
    );
  }

  const currentIdx = Math.max(0, STEPS.findIndex((s) => s.key === order.status));

  // Interpolate rider marker along curved SVG path
  const t = Math.max(0.05, Math.min(0.95, riderProgress));
  const riderX = 48 + (312 - 48) * t;
  const riderY = 128 - Math.sin(t * Math.PI) * 52;

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader
        title={`Order ${order.order_number}`}
        subtitle={order.restaurant_name}
        rightAction={
          <button
            type="button"
            onClick={() => navigate(SCREENS.HELP_SUPPORT, { orderId: order.id })}
            className="text-xs font-bold text-[#E53935] inline-flex items-center gap-1 bg-red-50 px-2.5 py-1.5 rounded-xl"
          >
            <HelpCircle className="w-3.5 h-3.5" /> Help
          </button>
        }
      />

      <div className="p-4 space-y-4">
        {/* Live Interactive Route Map Card */}
        <div className="bg-white rounded-3xl overflow-hidden border border-neutral-100 shadow-sm">
          <div className="crimson-gradient text-white px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-red-100 font-bold">
                {order.status === 'DELIVERED' ? 'Delivered' : 'Live ETA'}
              </p>
              <h2 className="font-display font-extrabold text-xl">
                {order.status === 'DELIVERED'
                  ? 'Arrived at Doorstep'
                  : `${order.eta_minutes} mins remaining`}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 bg-white/20 px-2.5 py-1 rounded-full text-[11px] font-bold">
              <Wifi className="w-3.5 h-3.5" />
              {socketConnected ? 'LIVE' : 'SYNCING'}
            </span>
          </div>

          <div className="relative bg-red-50/40 h-52 w-full overflow-hidden">
            <div ref={mapRef} className={`w-full h-full ${mapsReady ? 'block' : 'hidden'}`} />
            {!mapsReady && (
            <svg viewBox="0 0 360 170" className="w-full h-full">
              {/* Subtle city street grid */}
              <path
                d="M0 40 H360 M0 90 H360 M0 140 H360 M60 0 V170 M140 0 V170 M220 0 V170 M300 0 V170"
                stroke="#F3E8E8"
                strokeWidth="1.5"
              />
              {/* Route curve */}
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
                strokeDashoffset={320 * (1 - t)}
                strokeDasharray="320"
              />

              {/* Restaurant Pin */}
              <circle cx="48" cy="128" r="14" fill="#171717" />
              <text x="48" y="132" textAnchor="middle" fontSize="11" fill="#FFFFFF" fontWeight="bold">
                K
              </text>
              <text x="48" y="156" textAnchor="middle" fontSize="9" fill="#525252" fontWeight="bold">
                Kitchen
              </text>

              {/* Customer Pin */}
              <circle cx="312" cy="128" r="14" fill="#B71C1C" />
              <text x="312" y="132" textAnchor="middle" fontSize="11" fill="#FFFFFF" fontWeight="bold">
                H
              </text>
              <text x="312" y="156" textAnchor="middle" fontSize="9" fill="#525252" fontWeight="bold">
                You
              </text>

              {/* Live Moving Rider */}
              <g transform={`translate(${riderX}, ${riderY})`} className="transition-all duration-700">
                <circle r="16" fill="#E53935" opacity="0.2" />
                <circle r="11" fill="#E53935" stroke="#FFFFFF" strokeWidth="2.5" />
                <text y="3.5" textAnchor="middle" fontSize="10" fill="#FFFFFF">
                  🛵
                </text>
              </g>
            </svg>
            )}
          </div>
        </div>

        {/* Rider Info */}
        {order.rider?.name && (
          <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl crimson-gradient text-white flex items-center justify-center shrink-0 font-display font-extrabold">
                {order.rider.name[0]}
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-sm text-[#171717] truncate">
                  {order.rider.name} • ★ {order.rider.rating}
                </h3>
                <p className="text-xs text-neutral-500 truncate">{order.rider.vehicle}</p>
              </div>
            </div>
            <a
              href={`tel:${order.rider.phone}`}
              className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center shrink-0 hover:bg-red-100 transition"
              aria-label="Call delivery partner"
            >
              <Phone className="w-4 h-4" />
            </a>
          </div>
        )}

        {/* 5-Step Status Timeline */}
        <div className="bg-white rounded-3xl p-5 border border-neutral-100 shadow-xs space-y-4">
          <h3 className="font-display font-bold text-sm text-[#171717]">Live Order Status</h3>
          <div className="space-y-4">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const completed = idx <= currentIdx;
              const active = idx === currentIdx;
              return (
                <div key={step.key} className="flex items-start gap-3.5 relative">
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`absolute left-[15px] top-8 w-0.5 h-7 ${
                        idx < currentIdx ? 'bg-[#E53935]' : 'bg-neutral-200'
                      }`}
                    />
                  )}
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition ${
                      completed
                        ? 'crimson-gradient text-white shadow-sm shadow-[#E53935]/30'
                        : 'bg-neutral-100 text-neutral-400'
                    } ${active ? 'ring-4 ring-red-100' : ''}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-sm font-bold ${
                          completed ? 'text-[#171717]' : 'text-neutral-400'
                        }`}
                      >
                        {step.label}
                      </p>
                      {active && order.status !== 'DELIVERED' && (
                        <span className="text-[10px] font-extrabold text-[#E53935] bg-red-50 px-2 py-0.5 rounded-full">
                          IN PROGRESS
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-500">{step.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Summary */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-2.5">
          <h3 className="font-display font-bold text-sm text-[#171717]">Items Ordered</h3>
          {order.items?.map((item, i) => (
            <div key={i} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <VegBadge isVeg={item.is_veg} />
                <span className="font-medium text-[#171717]">
                  {item.quantity} × {item.name}
                </span>
              </div>
              <span className="font-bold">₹{item.line_total}</span>
            </div>
          ))}
          <div className="pt-2.5 border-t border-neutral-100 flex justify-between text-sm font-extrabold">
            <span>Total ({order.payment_method})</span>
            <span className="text-[#B71C1C]">₹{order.total_amount}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => resetTo(SCREENS.HOME)}
          className="w-full py-3.5 rounded-2xl bg-white border border-neutral-200 font-bold text-sm text-[#171717] hover:bg-neutral-50 transition"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}

