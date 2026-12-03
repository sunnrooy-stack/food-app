import React from 'react';
import { CheckCircle2, ShoppingBag, ArrowRight, Plus } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import SmartImage from '@components/SmartImage';
import VegBadge from '@components/VegBadge';
import { useCart } from '@frontend/context/CartContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function AddToCartScreen() {
  const { params, navigate, goBack } = useNavigation();
  const { cart } = useCart();

  const addedItem = params.item || cart.items[cart.items.length - 1];
  const qty = params.quantity || addedItem?.quantity || 1;
  const totalPrice = params.totalPrice || addedItem?.line_total || 0;

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col justify-between">
      <div>
        <MobileHeader title="Added to Cart" />

        <div className="p-5 space-y-5">
          <div className="bg-white rounded-3xl p-6 border border-red-100 shadow-sm text-center animate-fade-in-up">
            <div className="w-16 h-16 rounded-full crimson-gradient text-white flex items-center justify-center mx-auto shadow-lg shadow-[#E53935]/30 mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="font-display font-extrabold text-xl text-[#171717]">
              Item Added to Your Bag!
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Saved securely in your CrimsonBite cart
            </p>

            {addedItem && (
              <div className="mt-5 p-3.5 rounded-2xl bg-neutral-50 border border-neutral-100 flex items-center gap-3 text-left">
                <SmartImage
                  src={addedItem.image_url}
                  alt={addedItem.name}
                  className="w-16 h-16 rounded-2xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <VegBadge isVeg={addedItem.is_veg} />
                    <h3 className="font-display font-bold text-sm text-[#171717] truncate">
                      {addedItem.name}
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5">Quantity: {qty}</p>
                  {totalPrice > 0 && (
                    <p className="text-sm font-extrabold text-[#B71C1C] mt-1">₹{totalPrice}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-4 border border-neutral-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Cart Summary</p>
              <p className="font-display font-extrabold text-base text-[#171717] mt-0.5">
                {cart.summary.totalCount} {cart.summary.totalCount === 1 ? 'item' : 'items'} • ₹{cart.summary.grandTotal}
              </p>
            </div>
            <span className="text-xs font-bold text-[#E53935] bg-red-50 px-3 py-1.5 rounded-full">
              {cart.restaurant?.name || 'Ready'}
            </span>
          </div>
        </div>
      </div>

      <div className="p-5 bg-white border-t border-neutral-100 space-y-3">
        <button
          type="button"
          onClick={() => navigate(SCREENS.CART)}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <ShoppingBag className="w-4 h-4" />
          Go to Cart & Checkout
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={goBack}
          className="w-full py-3.5 rounded-2xl border border-neutral-200 font-bold text-sm text-[#171717] flex items-center justify-center gap-1.5 hover:bg-neutral-50 transition"
        >
          <Plus className="w-4 h-4 text-[#E53935]" />
          Add More Dishes
        </button>
      </div>
    </div>
  );
}

