import React from 'react';
import { MapPin, Phone, Navigation, KeyRound, MessageSquare, Banknote } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import LiveMapCard from '@components/LiveMapCard';
import EmptyState from '@components/EmptyState';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { useDriverLocation } from '@hooks/useDriverLocation';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { androidPermissionsService } from '@services/androidPermissionsService';
import { SCREENS } from '@utils/constants';
import { formatCurrency } from '@utils/formatters';
import { useNavigation } from '@navigation/NavigationContext';

export default function CustomerDeliveryLocationScreen() {
  const { activeOrder } = useOrderRequests();
  const { gpsStatus } = useDriverLocation(activeOrder);
  const { showToast } = useNetworkStatus();
  const { navigate } = useNavigation();

  if (!activeOrder) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <MobileHeader title="Customer Location" />
        <div className="p-4">
          <EmptyState
            title="No active delivery"
            description="Accept and pick up an order to view customer delivery details."
            actionLabel="Go to Dashboard"
            onAction={() => navigate(SCREENS.HOME_DASHBOARD)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 pb-28">
      <MobileHeader
        title="Customer Drop Location"
        subtitle={`Order ${activeOrder.order_number}`}
      />

      <div className="p-4 space-y-4">
        <LiveMapCard
          originLabel={activeOrder.restaurant_name}
          destLabel={activeOrder.customer_name}
          destLat={activeOrder.customer_lat}
          destLng={activeOrder.customer_lng}
          destAddress={activeOrder.customer_address}
          gpsMode={gpsStatus}
          etaMinutes={activeOrder.eta_minutes}
          mapHeightClass="h-[52vh] min-h-[340px]"
        />

        <div className="bg-white rounded-3xl p-5 border border-neutral-100 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl crimson-gradient text-white flex items-center justify-center shrink-0 font-display font-extrabold">
                {activeOrder.customer_name?.[0]?.toUpperCase() || 'C'}
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-base text-[#171717] truncate uppercase">
                  {activeOrder.customer_name}
                </h2>
                <p className="text-xs text-neutral-600 mt-0.5 flex items-start gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#E53935] shrink-0 mt-0.5" />
                  <span>{activeOrder.customer_address}</span>
                </p>
                {activeOrder.customer_landmark && (
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Landmark: {activeOrder.customer_landmark}
                  </p>
                )}
              </div>
            </div>

            {activeOrder.customer_phone && (
              <button
                type="button"
                onClick={() =>
                  androidPermissionsService
                    .dialPhone(activeOrder.customer_phone)
                    .catch((e) => showToast(e.message, 'error'))
                }
                className="px-3 py-2 rounded-2xl bg-red-50 text-[#E53935] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                aria-label="Call Customer"
              >
                <Phone className="w-3.5 h-3.5" /> Call Customer
              </button>
            )}
          </div>

          {activeOrder.delivery_instructions && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-start gap-2 text-xs text-amber-900">
              <MessageSquare className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Note: {activeOrder.delivery_instructions}</span>
            </div>
          )}

          <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-neutral-600">
              <Banknote className="w-4 h-4 text-[#E53935]" /> Payment: {activeOrder.payment_method}
            </span>
            <span className="font-extrabold text-[#B71C1C]">
              {activeOrder.payment_method === 'COD'
                ? `Collect ${formatCurrency(activeOrder.total_amount)}`
                : 'Prepaid Online'}
            </span>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 grid grid-cols-2 gap-3 z-30">
        <button
          type="button"
          onClick={() => navigate(SCREENS.LIVE_GPS_NAVIGATION)}
          className="py-3.5 rounded-2xl border border-[#E53935] text-[#E53935] font-bold text-xs inline-flex items-center justify-center gap-1.5"
        >
          <Navigation className="w-4 h-4" /> Live GPS
        </button>
        <button
          type="button"
          onClick={() => navigate(SCREENS.DELIVERY_OTP_VERIFICATION)}
          className="py-3.5 rounded-2xl crimson-gradient text-white font-bold text-xs shadow-lg shadow-[#E53935]/25 inline-flex items-center justify-center gap-1.5"
        >
          <KeyRound className="w-4 h-4" /> Enter Delivery OTP
        </button>
      </div>
    </div>
  );
}

