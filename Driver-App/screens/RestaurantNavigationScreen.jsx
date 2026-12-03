import React from 'react';
import { Navigation, PackageCheck, Compass } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import LiveMapCard from '@components/LiveMapCard';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { useDriverLocation } from '@hooks/useDriverLocation';
import { locationService } from '@services/locationService';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function RestaurantNavigationScreen() {
  const { activeOrder } = useOrderRequests();
  const { coords, gpsStatus, syncCurrentPosition } = useDriverLocation(activeOrder);
  const { navigate } = useNavigation();

  if (!activeOrder) return null;

  const hasCoords = coords.lat !== null && coords.lng !== null;

  return (
    <div className="min-h-screen bg-neutral-50 pb-28">
      <MobileHeader
        title="Restaurant Navigation"
        subtitle={`Heading to ${activeOrder.restaurant_name}`}
        dark
      />

      <div className="p-4 space-y-4">
        <LiveMapCard
          originLabel="Your Location"
          destLabel={activeOrder.restaurant_name}
          destLat={activeOrder.restaurant_lat}
          destLng={activeOrder.restaurant_lng}
          destAddress={activeOrder.restaurant_address}
          gpsMode={gpsStatus}
          etaMinutes={activeOrder.eta_minutes || 10}
        />

        <div className="bg-white rounded-3xl p-4 border border-neutral-100 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-500">Current Device GPS</span>
            <span className="font-mono font-bold text-[#171717]">
              {hasCoords ? `${Number(coords.lat).toFixed(4)}, ${Number(coords.lng).toFixed(4)}` : 'Waiting for GPS'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={syncCurrentPosition}
              className="py-2.5 rounded-xl bg-red-50 text-[#B71C1C] font-bold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Compass className="w-4 h-4" /> Sync Real GPS
            </button>
            <button
              type="button"
              onClick={() =>
                locationService.openGoogleMaps(
                  activeOrder.restaurant_lat,
                  activeOrder.restaurant_lng,
                  activeOrder.restaurant_address
                )
              }
              className="py-2.5 rounded-xl bg-[#171717] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Navigation className="w-4 h-4 text-[#E53935]" /> Google Maps
            </button>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 z-30">
        <button
          type="button"
          onClick={() => navigate(SCREENS.ORDER_PICKUP_CONFIRMATION)}
          className="w-full py-4 rounded-2xl crimson-gradient text-white font-bold text-sm shadow-lg shadow-[#E53935]/30 inline-flex items-center justify-center gap-2"
        >
          <PackageCheck className="w-5 h-5" /> Arrived • Confirm Pickup
        </button>
      </div>
    </div>
  );
}
