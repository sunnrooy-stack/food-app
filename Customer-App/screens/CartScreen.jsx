import React, { useState } from 'react';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Percent,
  ChevronRight,
  Tag,
  X,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import SmartImage from '@components/SmartImage';
import VegBadge from '@components/VegBadge';
import EmptyState from '@components/EmptyState';
import { useCart } from '@frontend/context/CartContext';
import { useAuth } from '@frontend/context/AuthContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function CartScreen() {
  const {
    cart,
    loadingCart,
    appliedCoupon,
    couponDiscount,
    finalPayable,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    deliveryInstructions,
    setDeliveryInstructions,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const { showToast } = useNetwork();
  const { navigate, resetTo } = useNavigation();

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      const res = await applyCoupon(couponInput.trim());
      showToast(res.message, 'success');
      setCouponInput('');
    } catch (err) {
      showToast(err.message || 'Invalid coupon code', 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <MobileHeader title="Your Cart" />
        <div className="p-4">
          <EmptyState
            icon={ShoppingBag}
            title="Login to view your cart"
            description="Sign in with your mobile number to save dishes and place orders."
            actionLabel="Login Now"
            onAction={() => navigate(SCREENS.LOGIN)}
          />
        </div>
      </div>
    );
  }

  if (!loadingCart && cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <MobileHeader title="Your Cart" />
        <div className="p-4">
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Add delicious dishes from top restaurants near you to get started."
            actionLabel="Explore Restaurants"
            onAction={() => resetTo(SCREENS.HOME)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 pb-36">
      <MobileHeader
        title="Your Cart"
        subtitle={cart.restaurant ? `${cart.restaurant.name} • ${cart.restaurant.delivery_time_min}-${cart.restaurant.delivery_time_max} min` : ''}
        rightAction={
          cart.items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-bold text-[#E53935] px-2 py-1 rounded-lg hover:bg-red-50 transition"
            >
              Clear
            </button>
          )
        }
      />

      <div className="p-4 space-y-4">
        {/* Restaurant Header Card */}
        {cart.restaurant && (
          <button
            type="button"
            onClick={() => navigate(SCREENS.RESTAURANT_DETAILS, { restaurantId: cart.restaurant.id })}
            className="w-full bg-white rounded-3xl p-3.5 border border-neutral-100 shadow-xs flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <SmartImage
                src={cart.restaurant.image_url}
                alt={cart.restaurant.name}
                className="w-12 h-12 rounded-2xl object-cover shrink-0"
              />
              <div className="min-w-0">
                <h2 className="font-display font-bold text-sm text-[#171717] truncate">
                  {cart.restaurant.name}
                </h2>
                <p className="text-xs text-neutral-500 truncate">{cart.restaurant.address}</p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#E53935] shrink-0">+ Add more</span>
          </button>
        )}

        {/* Cart Items */}
        <div className="bg-white rounded-3xl border border-neutral-100 divide-y divide-neutral-100 shadow-xs overflow-hidden">
          {cart.items.map((item) => (
            <div key={item.id} className="p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <div className="mt-1">
                  <VegBadge isVeg={item.is_veg} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display font-bold text-sm text-[#171717] leading-snug">
                    {item.name}
                  </h3>
                  {item.customizations?.length > 0 && (
                    <p className="text-[11px] text-neutral-500 mt-0.5 leading-relaxed">
                      {item.customizations.map((c) => c.name).join(', ')}
                    </p>
                  )}
                  <p className="text-xs font-bold text-neutral-700 mt-1">₹{item.unit_price} each</p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <div className="inline-flex items-center border border-red-200 bg-red-50/50 rounded-xl px-2 py-1 gap-2.5">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    aria-label="Decrease quantity"
                    className="text-[#B71C1C]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-extrabold text-[#171717] min-w-[14px] text-center">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    aria-label="Increase quantity"
                    className="text-[#E53935]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-[#171717]">₹{item.line_total}</span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Remove item"
                    className="text-neutral-400 hover:text-[#E53935] transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Cooking Instructions */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs">
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-2">
            Cooking / Delivery Instructions
          </label>
          <input
            type="text"
            value={deliveryInstructions}
            onChange={(e) => setDeliveryInstructions(e.target.value)}
            placeholder="E.g. Make it less spicy, send extra tissues..."
            className="w-full text-sm bg-neutral-50 border border-neutral-200 rounded-2xl px-3.5 py-2.5 focus:outline-none focus:border-[#E53935]"
          />
        </div>

        {/* Coupons Card */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-red-50 text-[#E53935] flex items-center justify-center">
                <Percent className="w-4 h-4" />
              </div>
              <span className="font-display font-bold text-sm text-[#171717]">Offers & Coupons</span>
            </div>
            <button
              type="button"
              onClick={() => navigate(SCREENS.OFFERS_COUPONS, { fromCart: true })}
              className="text-xs font-bold text-[#E53935] inline-flex items-center gap-0.5"
            >
              View Coupons <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {appliedCoupon ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-3.5 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-emerald-700" />
                <div>
                  <p className="text-xs font-extrabold text-emerald-800">
                    {appliedCoupon.code} applied!
                  </p>
                  <p className="text-[11px] text-emerald-700">You saved ₹{couponDiscount}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={removeCoupon}
                className="text-emerald-700 hover:text-emerald-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter coupon (e.g. CRAVE50)"
                className="flex-1 text-xs font-mono uppercase bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-[#E53935]"
              />
              <button
                type="submit"
                disabled={applyingCoupon || !couponInput.trim()}
                className="px-4 py-2.5 rounded-xl crimson-gradient text-white text-xs font-bold disabled:opacity-50"
              >
                {applyingCoupon ? '...' : 'Apply'}
              </button>
            </form>
          )}
        </div>

        {/* Bill Summary */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-2.5 text-sm">
          <h3 className="font-display font-bold text-sm text-[#171717] mb-1">Bill Details</h3>
          <div className="flex justify-between text-neutral-600 text-xs">
            <span>Item Total</span>
            <span className="font-semibold text-[#171717]">₹{cart.summary.itemTotal}</span>
          </div>
          <div className="flex justify-between text-neutral-600 text-xs">
            <span>Delivery Fee {cart.summary.itemTotal >= 499 && '(Free above ₹499!)'}</span>
            <span className="font-semibold text-[#171717]">
              {cart.summary.deliveryFee === 0 ? 'FREE' : `₹${cart.summary.deliveryFee}`}
            </span>
          </div>
          <div className="flex justify-between text-neutral-600 text-xs">
            <span>Platform Fee</span>
            <span className="font-semibold text-[#171717]">₹{cart.summary.platformFee}</span>
          </div>
          <div className="flex justify-between text-neutral-600 text-xs">
            <span>Taxes & Restaurant Charges (5%)</span>
            <span className="font-semibold text-[#171717]">₹{cart.summary.taxes}</span>
          </div>
          {couponDiscount > 0 && (
            <div className="flex justify-between text-emerald-700 text-xs font-bold">
              <span>Coupon Discount ({appliedCoupon?.code})</span>
              <span>-₹{couponDiscount}</span>
            </div>
          )}
          <div className="pt-2.5 border-t border-neutral-100 flex justify-between items-center">
            <span className="font-display font-extrabold text-base text-[#171717]">To Pay</span>
            <span className="font-display font-extrabold text-lg text-[#B71C1C]">₹{finalPayable}</span>
          </div>
          {couponDiscount > 0 && (
            <div className="bg-red-50 text-[#B71C1C] text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Total savings of ₹{couponDiscount} on this order!
            </div>
          )}
        </div>
      </div>

      {/* Fixed Checkout CTA */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 z-30 shadow-[0_-6px_24px_rgba(0,0,0,0.06)]">
        <button
          type="button"
          onClick={() => navigate(SCREENS.CHECKOUT)}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 px-5 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-between active:scale-[0.98] transition"
        >
          <div className="text-left">
            <p className="text-[11px] text-red-100 uppercase font-bold">Grand Total</p>
            <p className="font-display font-extrabold text-base">₹{finalPayable}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 font-extrabold text-sm">
            Proceed to Checkout <ArrowRight className="w-4 h-4" />
          </span>
        </button>
      </div>
    </div>
  );
}

