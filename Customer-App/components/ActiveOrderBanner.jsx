import React from 'react';
import { Bike, ChevronRight } from 'lucide-react';
import { useCart } from '@frontend/context/CartContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

const STATUS_LABELS = {
  PLACED: 'Order Placed',
  CONFIRMED: 'Restaurant Confirmed',
  PREPARING: 'Preparing Your Meal',
  OUT_FOR_DELIVERY: 'Rider On The Way',
};

export default function ActiveOrderBanner() {
  const { activeOrder, cart } = useCart();
  const { navigate, screen } = useNavigation();

  if (!activeOrder || activeOrder.status === 'DELIVERED' || activeOrder.status === 'CANCELLED') {
    return null;
  }
  if (screen === SCREENS.LIVE_TRACKING || screen === SCREENS.ORDER_SUCCESS) {
    return null;
  }

  const bottomOffset = cart.items.length > 0 ? 'bottom-[138px]' : 'bottom-[74px]';

  return (
    <div className={`fixed left-1/2 -translate-x-1/2 w-full max-w-[480px] px-4 z-30 pointer-events-none ${bottomOffset}`}>
      <button
        type="button"
        onClick={() => navigate(SCREENS.LIVE_TRACKING, { orderId: activeOrder.id })}
        className="pointer-events-auto w-full bg-[#171717] text-white rounded-2xl px-4 py-2.5 shadow-lg flex items-center justify-between border border-neutral-800 active:scale-[0.98] transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-8 h-8 rounded-xl bg-[#E53935]/20 text-[#E53935] flex items-center justify-center shrink-0">
            <span className="absolute inset-0 rounded-xl bg-[#E53935]/40 animate-ping" />
            <Bike className="w-4 h-4 relative z-10 text-red-400" />
          </div>
          <div className="text-left min-w-0">
            <p className="text-xs font-bold text-white truncate">
              {STATUS_LABELS[activeOrder.status] || 'Live Order'} • {activeOrder.eta_minutes} min
            </p>
            <p className="text-[11px] text-neutral-400 truncate">
              {activeOrder.restaurant_name} • {activeOrder.order_number}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-400 shrink-0">
          Track
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </button>
    </div>
  );
}

