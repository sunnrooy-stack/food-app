import React from 'react';
import { Store, Navigation, PackageCheck, MapPin, Phone } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import LiveMapCard from '@components/LiveMapCard';
import EmptyState from '@components/EmptyState';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { useDriverLocation } from '@hooks/useDriverLocation';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { androidPermissionsService } from '@services/androidPermissionsService';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function PickupLocationScreen() {
  const { activeOrder } = useOrderRequests();
  const { gpsStatus } = useDriverLocation(activeOrder);
  const { showToast } = useNetworkStatus();
  const { navigate } = useNavigation();

  if (!activeOrder) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <MobileHeader title="Pickup Location" />
        <div className="p-4">
          <EmptyState
            title="No active pickup"
            description="Accept a delivery request from the dashboard first."
            actionLabel="Go to Dashboard"
            onAction={() => navigate(SCREENS.HOME_DASHBOARD)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 pb-28">
      <MobileHeader title="Pickup Location" subtitle={`Order ${activeOrder.order_number}`} />

      <div className="p-4 space-y-4">
        <LiveMapCard
          originLabel="You"
          destLabel={activeOrder.restaurant_name}
          destLat={activeOrder.restaurant_lat}
          destLng={activeOrder.restaurant_lng}
          destAddress={activeOrder.restaurant_address}
          gpsMode={gpsStatus}
          etaMinutes={8}
          progress={0.35}
          mapHeightClass="h-[52vh] min-h-[340px]"
        />

        <div className="bg-white rounded-3xl p-5 border border-neutral-100 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl crimson-gradient text-white flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase text-[#E53935]">Pickup Restaurant</p>
                <h2 className="font-display font-bold text-base text-[#171717]">
                  {activeOrder.restaurant_name}
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#E53935]" /> {activeOrder.restaurant_address}
                </p>
              </div>
            </div>

            {activeOrder.restaurant_phone && (
              <button
                type="button"
                onClick={() =>
                  androidPermissionsService
                    .dialPhone(activeOrder.restaurant_phone)
                    .catch((e) => showToast(e.message, 'error'))
                }
                className="px-3 py-2 rounded-2xl bg-red-50 text-[#E53935] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                aria-label="Call Restaurant"
              >
                <Phone className="w-3.5 h-3.5" /> Call Restaurant
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-neutral-100 space-y-1.5">
            <p className="text-xs font-bold text-neutral-500 uppercase">
              Items to Collect ({activeOrder.items_count})
            </p>
            {activeOrder.items?.map((item, i) => (
              <div key={i} className="text-xs font-medium text-[#171717] flex justify-between">
                <span>{item.quantity} × {item.name}</span>
                <span className="text-neutral-500">₹{item.line_total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 grid grid-cols-2 gap-3 z-30">
        <button
          type="button"
          onClick={() => navigate(SCREENS.RESTAURANT_NAVIGATION)}
          className="py-3.5 rounded-2xl border border-[#E53935] text-[#E53935] font-bold text-xs inline-flex items-center justify-center gap-1.5"
        >
          <Navigation className="w-4 h-4" /> Navigate
        </button>
        <button
          type="button"
          onClick={() => navigate(SCREENS.ORDER_PICKUP_CONFIRMATION)}
          className="py-3.5 rounded-2xl crimson-gradient text-white font-bold text-xs shadow-lg shadow-[#E53935]/25 inline-flex items-center justify-center gap-1.5"
        >
          <PackageCheck className="w-4 h-4" /> Reached Pickup
        </button>
      </div>
    </div>
  );
}

