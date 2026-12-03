import React from 'react';
import { CheckCircle2, Bike, Home, Clock, ReceiptText } from 'lucide-react';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function OrderSuccessScreen() {
  const { params, resetTo, navigate } = useNavigation();
  const order = params.order;

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between px-6 py-10">
      <div className="h-4" />

      <div className="text-center animate-fade-in-up">
        <div className="relative mx-auto w-28 h-28 flex items-center justify-center mb-6">
          <span className="absolute inset-0 rounded-full bg-emerald-400/20 animate-pulse-ring" />
          <div className="w-24 h-24 rounded-full crimson-gradient text-white flex items-center justify-center shadow-2xl shadow-[#E53935]/35">
            <CheckCircle2 className="w-12 h-12" />
          </div>
        </div>

        <span className="inline-block bg-red-50 text-[#B71C1C] text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider mb-3">
          Order Confirmed
        </span>

        <h1 className="font-display font-extrabold text-2xl text-[#171717]">
          Hurray! Your Feast is On!
        </h1>
        <p className="text-sm text-neutral-500 mt-2 max-w-xs mx-auto leading-relaxed">
          {order?.restaurant_name || 'The kitchen'} has received your order and will start preparing it right away.
        </p>

        {order && (
          <div className="mt-7 bg-neutral-50 rounded-3xl p-5 border border-neutral-100 text-left space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-500 flex items-center gap-1.5">
                <ReceiptText className="w-4 h-4 text-[#E53935]" /> Order ID
              </span>
              <span className="font-mono font-extrabold text-[#171717]">{order.order_number}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-500 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#E53935]" /> Estimated Arrival
              </span>
              <span className="font-bold text-[#B71C1C]">{order.eta_minutes} mins</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-neutral-200">
              <span className="font-bold text-[#171717]">Total Paid ({order.payment_method})</span>
              <span className="font-display font-extrabold text-base text-[#171717]">
                ₹{order.total_amount}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {order && (
          <button
            type="button"
            onClick={() => navigate(SCREENS.LIVE_TRACKING, { orderId: order.id })}
            className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <Bike className="w-5 h-5" />
            Track Live Order
          </button>
        )}

        <button
          type="button"
          onClick={() => resetTo(SCREENS.HOME)}
          className="w-full py-3.5 rounded-2xl border border-neutral-200 font-bold text-sm text-[#171717] flex items-center justify-center gap-2 hover:bg-neutral-50 transition"
        >
          <Home className="w-4 h-4 text-[#E53935]" />
          Back to Home
        </button>
      </div>
    </div>
  );
}

