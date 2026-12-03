import React from 'react';
import { Bike, ChevronRight } from 'lucide-react';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

const ACTIVE_FLOW_SCREENS = new Set([
  SCREENS.PICKUP_LOCATION,
  SCREENS.RESTAURANT_NAVIGATION,
  SCREENS.ORDER_PICKUP_CONFIRMATION,
  SCREENS.CUSTOMER_DELIVERY_LOCATION,
  SCREENS.LIVE_GPS_NAVIGATION,
  SCREENS.DELIVERY_OTP_VERIFICATION,
  SCREENS.ORDER_COMPLETED,
]);

export default function ActiveDeliveryBar() {
  const { activeOrder } = useOrderRequests();
  const { screen, navigate } = useNavigation();

  if (!activeOrder || activeOrder.status === 'DELIVERED') return null;
  if (ACTIVE_FLOW_SCREENS.has(screen)) return null;

  const isPickedUp = activeOrder.status === 'OUT_FOR_DELIVERY' || Boolean(activeOrder.picked_up_at);
  const targetScreen = isPickedUp ? SCREENS.CUSTOMER_DELIVERY_LOCATION : SCREENS.PICKUP_LOCATION;

  return (
    <div className="fixed bottom-[74px] left-1/2 -translate-x-1/2 w-full max-w-[480px] px-4 z-30 pointer-events-none">
      <button
        type="button"
        onClick={() => navigate(targetScreen, { orderId: activeOrder.id })}
        className="pointer-events-auto w-full bg-[#171717] text-white rounded-2xl px-4 py-3 shadow-xl flex items-center justify-between border border-neutral-800 active:scale-[0.98] transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-9 h-9 rounded-xl crimson-gradient text-white flex items-center justify-center shrink-0">
            <Bike className="w-4 h-4" />
          </div>
          <div className="text-left min-w-0">
            <p className="text-xs font-extrabold text-white truncate">
              {isPickedUp ? 'Delivering to Customer' : `Pickup at ${activeOrder.restaurant_name}`}
            </p>
            <p className="text-[11px] text-neutral-400 truncate">
              Order {activeOrder.order_number} • Earn ₹{activeOrder.driver_earning}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-400 shrink-0">
          Resume <ChevronRight className="w-4 h-4" />
        </span>
      </button>
    </div>
  );
}

