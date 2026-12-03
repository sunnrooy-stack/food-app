import React from 'react';
import { ShoppingBag, ChevronRight } from 'lucide-react';
import { useCart } from '@frontend/context/CartContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function FloatingCartBar({ hasBottomNav = true }) {
  const { cart, finalPayable } = useCart();
  const { navigate, screen } = useNavigation();

  if (!cart.items.length) return null;
  if (
    [
      SCREENS.CART,
      SCREENS.CHECKOUT,
      SCREENS.PAYMENT_METHODS,
      SCREENS.ORDER_SUCCESS,
      SCREENS.LIVE_TRACKING,
      SCREENS.ADD_TO_CART,
    ].includes(screen)
  ) {
    return null;
  }

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 w-full max-w-[480px] px-4 z-30 pointer-events-none ${
        hasBottomNav ? 'bottom-[74px]' : 'bottom-4'
      }`}
    >
      <button
        type="button"
        onClick={() => navigate(SCREENS.CART)}
        className="pointer-events-auto w-full crimson-gradient text-white rounded-2xl px-4 py-3 shadow-xl shadow-[#E53935]/30 flex items-center justify-between transition transform active:scale-[0.98] animate-slide-up"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-4 h-4 text-white" />
          </div>
          <div className="text-left min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-red-100">
              {cart.summary.totalCount} {cart.summary.totalCount === 1 ? 'Item' : 'Items'} • ₹{finalPayable}
            </p>
            <p className="text-xs text-white/95 truncate font-medium">
              From {cart.restaurant?.name}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-white text-[#B71C1C] font-bold text-xs px-3 py-1.5 rounded-xl shrink-0">
          View Cart
          <ChevronRight className="w-3.5 h-3.5" />
        </div>
      </button>
    </div>
  );
}

