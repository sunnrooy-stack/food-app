import React, { useState, useRef, useEffect } from 'react';
import { KeyRound, CheckCircle2, Banknote } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { SCREENS } from '@utils/constants';
import { formatCurrency } from '@utils/formatters';
import { useNavigation } from '@navigation/NavigationContext';

export default function DeliveryOtpVerificationScreen() {
  const { activeOrder, completeDelivery } = useOrderRequests();
  const { showToast } = useNetworkStatus();
  const { resetTo } = useNavigation();

  const [digits, setDigits] = useState(['', '', '', '']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const refs = useRef([]);

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  if (!activeOrder) return null;

  const handleChange = (idx, val) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[idx] = '';
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      const arr = clean.slice(0, 4).split('');
      const next = ['', '', '', ''];
      arr.forEach((ch, i) => (next[i] = ch));
      setDigits(next);
      refs.current[Math.min(3, arr.length - 1)]?.focus();
      return;
    }
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (idx < 3) refs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  const otpValue = digits.join('');

  const handleComplete = async (e) => {
    e.preventDefault();
    if (otpValue.length !== 4) {
      setError('Enter the 4-digit customer delivery OTP.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await completeDelivery(activeOrder.id, otpValue);
      showToast(res.message || 'Delivery completed!', 'success');
      resetTo(SCREENS.ORDER_COMPLETED, { order: res.order, earning: res.earning });
    } catch (err) {
      setError(err.message || 'Invalid Delivery OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <MobileHeader title="Delivery OTP Verification" subtitle={`Order ${activeOrder.order_number}`} />

      <div className="p-6 flex-1 space-y-6">
        <div className="w-14 h-14 rounded-2xl crimson-gradient-soft text-[#E53935] flex items-center justify-center">
          <KeyRound className="w-7 h-7" />
        </div>

        <div>
          <h2 className="font-display font-extrabold text-2xl text-[#171717]">
            Ask Customer for 4-Digit OTP
          </h2>
          <p className="text-xs text-neutral-500 mt-1.5">
            Verify the handover OTP from <strong className="text-[#171717]">{activeOrder.customer_name}</strong> to mark this order delivered.
          </p>
        </div>

        {activeOrder.payment_method === 'COD' && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
            <Banknote className="w-5 h-5 text-amber-700 shrink-0" />
            <div>
              <p className="text-xs font-extrabold text-amber-900">
                Collect Cash on Delivery: {formatCurrency(activeOrder.total_amount)}
              </p>
              <p className="text-[11px] text-amber-800">Confirm payment before handing over food.</p>
            </div>
          </div>
        )}

        {activeOrder.delivery_otp && (
          <div className="bg-red-50 border border-red-100 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="text-[#B71C1C]">
              Customer App OTP (Dev Hint): <strong className="font-mono text-sm">{activeOrder.delivery_otp}</strong>
            </span>
            <button
              type="button"
              onClick={() => setDigits(activeOrder.delivery_otp.split('').slice(0, 4))}
              className="font-bold text-[#E53935] underline"
            >
              Auto-fill
            </button>
          </div>
        )}

        <form onSubmit={handleComplete} className="space-y-6">
          <div className="grid grid-cols-4 gap-3.5 max-w-xs">
            {digits.map((d, idx) => (
              <input
                key={idx}
                ref={(el) => (refs.current[idx] = el)}
                type="tel"
                inputMode="numeric"
                maxLength={4}
                value={d}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="h-14 text-center text-2xl font-extrabold rounded-2xl border-2 border-neutral-200 focus:border-[#E53935] bg-neutral-50/70 focus:bg-white focus:outline-none"
              />
            ))}
          </div>

          {error && (
            <p className="text-xs font-semibold text-[#B71C1C] bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || otpValue.length !== 4}
            className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <CheckCircle2 className="w-5 h-5" />
            {submitting ? 'Completing Delivery...' : 'Verify OTP & Mark Delivered'}
          </button>
        </form>
      </div>
    </div>
  );
}

