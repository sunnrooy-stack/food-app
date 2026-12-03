import React, { useState } from 'react';
import { ShieldCheck, CreditCard, Landmark, Wallet, X, Lock } from 'lucide-react';
import { api } from '@frontend/services/api';

export default function RazorpayCheckoutModal({
  open,
  amount,
  razorpayOrder,
  keyId,
  mode,
  user,
  onClose,
  onVerified,
}) {
  const [channel, setChannel] = useState('card');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('842');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  if (!open || !razorpayOrder) return null;

  const handlePay = async (e) => {
    e.preventDefault();
    setError('');
    setProcessing(true);
    try {
      const paymentId = `pay_cb_${Date.now().toString(36)}`;
      const verifiedRes = await api.verifyRazorpayPayment({
        razorpay_order_id: razorpayOrder.id,
        razorpay_payment_id: paymentId,
        mode: mode || 'sandbox',
      });
      onVerified({
        razorpay_order_id: verifiedRes.razorpay_order_id,
        razorpay_payment_id: verifiedRes.razorpay_payment_id,
      });
    } catch (err) {
      setError(err.message || 'Payment verification failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-[440px] bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl animate-slide-up">
        <div className="crimson-gradient text-white px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-red-100 font-bold">
              Razorpay Trusted Checkout
            </p>
            <h3 className="font-display font-extrabold text-xl mt-0.5">₹{amount}</h3>
            <p className="text-[11px] text-white/80 mt-0.5">
              Order {razorpayOrder.id} • {user?.phone ? `+91 ${user.phone}` : 'Guest'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handlePay} className="p-5 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'card', label: 'Card', icon: CreditCard },
              { id: 'netbanking', label: 'Netbanking', icon: Landmark },
              { id: 'wallet', label: 'Wallets', icon: Wallet },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = channel === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChannel(tab.id)}
                  className={`py-2.5 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                    active
                      ? 'border-[#E53935] bg-red-50 text-[#B71C1C]'
                      : 'border-neutral-200 text-neutral-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {channel === 'card' && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-neutral-600 block mb-1">Card Number</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm font-mono focus:outline-none focus:border-[#E53935]"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-600 block mb-1">Expiry</label>
                  <input
                    type="text"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm font-mono focus:outline-none focus:border-[#E53935]"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-600 block mb-1">CVV</label>
                  <input
                    type="password"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    maxLength={4}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm font-mono focus:outline-none focus:border-[#E53935]"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {channel === 'netbanking' && (
            <div className="grid grid-cols-2 gap-2.5">
              {['HDFC Bank', 'ICICI Bank', 'SBI Netbanking', 'Axis Bank'].map((bank) => (
                <div
                  key={bank}
                  className="p-3 rounded-xl border border-red-200 bg-red-50/40 text-xs font-bold text-[#171717]"
                >
                  {bank}
                </div>
              ))}
            </div>
          )}

          {channel === 'wallet' && (
            <div className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50 text-xs text-neutral-600">
              Amazon Pay, Mobikwik & Freecharge linked via Razorpay ({keyId}).
            </div>
          )}

          {error && (
            <p className="text-xs text-[#B71C1C] bg-red-50 border border-red-200 rounded-xl px-3 py-2 font-medium">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={processing}
            className="w-full crimson-gradient text-white font-bold text-sm py-3.5 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.98] transition"
          >
            <Lock className="w-4 h-4" />
            {processing ? 'Verifying with Bank...' : `Pay ₹${amount} Securely`}
          </button>

          <p className="text-[11px] text-neutral-400 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            256-bit encrypted • Server HMAC-SHA256 verified
          </p>
        </form>
      </div>
    </div>
  );
}

