import React from 'react';
import { Navigation, Compass, KeyRound, Radio, AlertCircle } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import LiveMapCard from '@components/LiveMapCard';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { useDriverLocation } from '@hooks/useDriverLocation';
import { locationService } from '@services/locationService';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function LiveGpsNavigationScreen() {
  const { activeOrder } = useOrderRequests();
  const { coords, gpsStatus, gpsError, syncCurrentPosition } = useDriverLocation(activeOrder);
  const { navigate } = useNavigation();

  if (!activeOrder) return null;

  const hasCoords = coords.lat !== null && coords.lng !== null;

  return (
    <div className="min-h-screen bg-neutral-50 pb-28">
      <MobileHeader
        title="Live GPS Navigation"
        subtitle={`Real GPS tracking to ${activeOrder.customer_name}`}
        dark
      />

      <div className="p-4 space-y-4">
        <LiveMapCard
          originLabel={activeOrder.restaurant_name}
          destLabel={activeOrder.customer_name}
          destLat={activeOrder.customer_lat}
          destLng={activeOrder.customer_lng}
          destAddress={activeOrder.customer_address}
          gpsMode={gpsStatus}
          etaMinutes={activeOrder.eta_minutes || 14}
        />

        <div className="bg-white rounded-3xl p-4 border border-neutral-100 space-y-3">
          <div className="flex items-center justify-between">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                gpsStatus === 'GPS_ACTIVE'
                  ? 'text-emerald-700 bg-emerald-50'
                  : 'text-amber-800 bg-amber-50'
              }`}
            >
              {gpsStatus === 'GPS_ACTIVE' ? (
                <>
                  <Radio className="w-3.5 h-3.5 animate-pulse" /> Live Device GPS Active
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5" /> {gpsStatus}
                </>
              )}
            </span>
            <span className="font-mono text-xs font-bold text-neutral-600">
              {hasCoords ? `${Number(coords.lat).toFixed(4)}, ${Number(coords.lng).toFixed(4)}` : 'No GPS signal'}
            </span>
          </div>

          {gpsError && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {gpsError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={syncCurrentPosition}
              className="py-3 rounded-xl bg-red-50 text-[#B71C1C] font-bold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Compass className="w-4 h-4" /> Sync Current GPS
            </button>
            <button
              type="button"
              onClick={() =>
                locationService.openGoogleMaps(
                  activeOrder.customer_lat,
                  activeOrder.customer_lng,
                  activeOrder.customer_address
                )
              }
              className="py-3 rounded-xl bg-[#171717] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Navigation className="w-4 h-4 text-[#E53935]" /> Google Maps
            </button>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 z-30">
        <button
          type="button"
          onClick={() => navigate(SCREENS.DELIVERY_OTP_VERIFICATION)}
          className="w-full py-4 rounded-2xl crimson-gradient text-white font-bold text-sm shadow-lg shadow-[#E53935]/30 inline-flex items-center justify-center gap-2"
        >
          <KeyRound className="w-5 h-5" /> Arrived • Verify Delivery OTP
        </button>
      </div>
    </div>
  );
}
