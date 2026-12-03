import React, { useState, useEffect, useCallback } from 'react';
import { Percent, Copy, Check, Tag } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import SkeletonCard from '@components/SkeletonCard';
import ErrorState from '@components/ErrorState';
import EmptyState from '@components/EmptyState';
import { api } from '@frontend/services/api';
import { useCart } from '@frontend/context/CartContext';
import { useAuth } from '@frontend/context/AuthContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function OffersCouponsScreen() {
  const { cart, applyCoupon, appliedCoupon } = useCart();
  const { isAuthenticated } = useAuth();
  const { showToast } = useNetwork();
  const { params, goBack, navigate } = useNavigation();

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listCoupons();
      setCoupons(res.coupons || []);
    } catch (err) {
      setError(err.message || 'Unable to load offers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCopy = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    showToast(`Copied ${code}`, 'info');
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const handleApply = async (coupon) => {
    if (!isAuthenticated) {
      navigate(SCREENS.LOGIN);
      return;
    }
    if (cart.items.length === 0) {
      handleCopy(coupon.code);
      showToast('Add dishes to your cart first to apply this coupon', 'info');
      return;
    }
    try {
      const res = await applyCoupon(coupon.code);
      showToast(res.message, 'success');
      if (params.fromCart) {
        goBack();
      } else {
        navigate(SCREENS.CART);
      }
    } catch (err) {
      showToast(err.message || 'Coupon not eligible yet', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader title="Offers & Coupons" subtitle="Tap to apply instant savings" />

      <div className="p-4 space-y-3.5">
        {loading ? (
          <>
            <SkeletonCard variant="row" />
            <SkeletonCard variant="row" />
          </>
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : coupons.length === 0 ? (
          <EmptyState icon={Percent} title="No active coupons" description="Check back soon for fresh deals!" />
        ) : (
          coupons.map((c) => {
            const isApplied = appliedCoupon?.code === c.code;
            const eligible = cart.summary.itemTotal >= c.min_order_amount;
            return (
              <div
                key={c.id}
                className={`bg-white rounded-3xl p-4 border shadow-xs space-y-3 ${
                  isApplied ? 'border-emerald-400 bg-emerald-50/20' : 'border-neutral-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl crimson-gradient text-white flex items-center justify-center shrink-0">
                      <Tag className="w-5 h-5" />
                    </div>
                    <div>
                      {c.badge_text && (
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#B71C1C] bg-red-50 px-2 py-0.5 rounded-md">
                          {c.badge_text}
                        </span>
                      )}
                      <h3 className="font-display font-extrabold text-base text-[#171717] mt-0.5">
                        {c.title}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(c.code)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-dashed border-[#E53935] bg-red-50/50 text-xs font-mono font-extrabold text-[#B71C1C]"
                  >
                    {c.code}
                    {copiedCode === c.code ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>

                <p className="text-xs text-neutral-600 leading-relaxed">{c.description}</p>

                <div className="pt-2 border-t border-neutral-100 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-neutral-500">
                    Min order: ₹{c.min_order_amount}
                    {cart.items.length > 0 && !eligible && (
                      <span className="text-[#E53935] ml-1">
                        (Add ₹{Math.ceil(c.min_order_amount - cart.summary.itemTotal)} more)
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleApply(c)}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${
                      isApplied
                        ? 'bg-emerald-600 text-white'
                        : 'crimson-gradient text-white shadow-sm shadow-[#E53935]/20'
                    }`}
                  >
                    {isApplied ? 'Applied' : 'Apply Coupon'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

