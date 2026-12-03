import React, { useState } from 'react';
import { MapPin, Clock, ShieldCheck, ArrowRight, MessageSquare, Tag } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import VegBadge from '@components/VegBadge';
import { api } from '@frontend/services/api';
import { useCart } from '@frontend/context/CartContext';
import { useLocation } from '@frontend/context/LocationContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

const QUICK_NOTES = ['Leave at door', 'Avoid ringing bell', 'Call on arrival'];

export default function CheckoutScreen() {
  const {
    cart,
    appliedCoupon,
    couponDiscount,
    finalPayable,
    deliveryInstructions,
    setDeliveryInstructions,
  } = useCart();
  const { selectedAddress, addresses, refreshAddresses, selectAddress } = useLocation();
  const { showToast } = useNetwork();
  const { navigate } = useNavigation();
  const [proceeding, setProceeding] = useState(false);

  const activeAddress = selectedAddress?.id
    ? selectedAddress
    : addresses.find((a) => a.is_default) || addresses[0] || selectedAddress;

  const handleContinueToPayment = async () => {
    if (!activeAddress?.id && !activeAddress?.full_address) {
      showToast('Please add a delivery address first', 'error');
      navigate(SCREENS.ADDRESS_MANAGEMENT, { selectMode: true });
      return;
    }

    let addressId = activeAddress?.id;
    if (!addressId && activeAddress?.full_address) {
      setProceeding(true);
      try {
        const res = await api.createAddress({
          label: activeAddress.label || 'Home',
          full_address: activeAddress.full_address,
          city: activeAddress.city || 'Bengaluru',
          pincode: activeAddress.pincode || '560001',
          lat: activeAddress.lat,
          lng: activeAddress.lng,
          is_default: true,
        });
        addressId = res.address.id;
        selectAddress(res.address);
        await refreshAddresses();
      } catch (err) {
        showToast(err.message || 'Please save a delivery address', 'error');
        setProceeding(false);
        return;
      }
      setProceeding(false);
    }

    navigate(SCREENS.PAYMENT_METHODS, { addressId });
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-32">
      <MobileHeader
        title="Checkout"
        subtitle={cart.restaurant ? `${cart.restaurant.name} • ₹${finalPayable}` : ''}
      />

      <div className="p-4 space-y-4">
        {/* Delivery Address */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Delivering To
            </span>
            <button
              type="button"
              onClick={() => navigate(SCREENS.ADDRESS_MANAGEMENT, { selectMode: true })}
              className="text-xs font-bold text-[#E53935]"
            >
              Change Address
            </button>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl crimson-gradient text-white flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-sm text-[#171717]">
                {activeAddress?.label || 'Set Address'}
              </h3>
              <p className="text-xs text-neutral-600 mt-0.5 leading-relaxed">
                {activeAddress?.full_address || 'Tap Change Address to add a saved delivery location.'}
              </p>
              {activeAddress?.city && (
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  {activeAddress.city} - {activeAddress.pincode}
                </p>
              )}
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center gap-2 text-xs font-semibold text-[#B71C1C]">
            <Clock className="w-4 h-4" />
            Estimated Delivery: {cart.restaurant?.delivery_time_min || 20}-
            {cart.restaurant?.delivery_time_max || 28} mins
          </div>
        </div>

        {/* Delivery Instructions */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#E53935]" />
            <h3 className="font-display font-bold text-sm text-[#171717]">Delivery Preferences</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_NOTES.map((note) => {
              const active = deliveryInstructions.includes(note);
              return (
                <button
                  key={note}
                  type="button"
                  onClick={() =>
                    setDeliveryInstructions((prev) =>
                      prev.includes(note) ? prev.replace(note, '').trim() : `${prev ? `${prev}, ` : ''}${note}`
                    )
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    active
                      ? 'bg-red-50 border-[#E53935] text-[#B71C1C]'
                      : 'bg-neutral-50 border-neutral-200 text-neutral-600'
                  }`}
                >
                  {note}
                </button>
              );
            })}
          </div>
        </div>

        {/* Order Items Preview */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-2.5">
          <h3 className="font-display font-bold text-sm text-[#171717]">
            Order Summary ({cart.summary.totalCount} items)
          </h3>
          {cart.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-xs py-1">
              <div className="flex items-center gap-2 min-w-0">
                <VegBadge isVeg={item.is_veg} />
                <span className="truncate font-medium text-[#171717]">
                  {item.quantity} × {item.name}
                </span>
              </div>
              <span className="font-bold text-[#171717] shrink-0">₹{item.line_total}</span>
            </div>
          ))}
        </div>

        {/* Applied Coupon & Total */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-2 text-xs">
          {appliedCoupon && (
            <div className="flex items-center justify-between text-emerald-700 font-bold pb-2 border-b border-neutral-100">
              <span className="inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" /> Coupon ({appliedCoupon.code})
              </span>
              <span>-₹{couponDiscount}</span>
            </div>
          )}
          <div className="flex justify-between text-neutral-600">
            <span>Subtotal + Fees + Taxes</span>
            <span>₹{cart.summary.grandTotal}</span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-neutral-100">
            <span className="font-display font-extrabold text-sm text-[#171717]">Net Payable</span>
            <span className="font-display font-extrabold text-lg text-[#B71C1C]">₹{finalPayable}</span>
          </div>
        </div>

        <p className="text-[11px] text-neutral-400 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          100% hygienic packaging & contactless delivery available
        </p>
      </div>

      {/* Fixed Bottom CTA */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 z-30 shadow-[0_-6px_24px_rgba(0,0,0,0.06)]">
        <button
          type="button"
          disabled={proceeding}
          onClick={handleContinueToPayment}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 px-5 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-between disabled:opacity-60 active:scale-[0.98] transition"
        >
          <span className="font-display font-extrabold text-base">₹{finalPayable}</span>
          <span className="inline-flex items-center gap-1.5 font-extrabold">
            {proceeding ? 'Saving Address...' : 'Choose Payment Method'} <ArrowRight className="w-4 h-4" />
          </span>
        </button>
      </div>
    </div>
  );
}

