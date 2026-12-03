import React from 'react';
import { CheckCircle2, Wallet, LayoutDashboard } from 'lucide-react';
import { SCREENS } from '@utils/constants';
import { formatCurrency, formatDistance } from '@utils/formatters';
import { useNavigation } from '@navigation/NavigationContext';

export default function OrderCompletedScreen() {
  const { params, resetTo } = useNavigation();
  const order = params.order;
  const earning = params.earning || {};

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between px-6 py-10">
      <div className="h-4" />

      <div className="text-center animate-fade-in-up">
        <div className="relative mx-auto w-28 h-28 flex items-center justify-center mb-6">
          <span className="absolute inset-0 rounded-full bg-emerald-400/20 animate-pulse-ring" />
          <div className="w-24 h-24 rounded-full crimson-gradient text-white flex items-center justify-center shadow-2xl shadow-[#E53935]/30">
            <CheckCircle2 className="w-12 h-12" />
          </div>
        </div>

        <span className="inline-block bg-emerald-50 text-emerald-700 text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider mb-3">
          Trip Completed
        </span>

        <h1 className="font-display font-extrabold text-2xl text-[#171717]">
          Great Job, Partner!
        </h1>
        <p className="text-sm text-neutral-500 mt-1.5">
          Order {order?.order_number} delivered & verified via customer OTP.
        </p>

        <div className="mt-7 bg-neutral-50 rounded-3xl p-5 border border-neutral-100 text-left space-y-2.5 text-xs">
          <div className="flex justify-between text-neutral-600">
            <span>Base Delivery Pay</span>
            <span className="font-bold text-[#171717]">{formatCurrency(earning.base_pay || 35)}</span>
          </div>
          <div className="flex justify-between text-neutral-600">
            <span>Distance Bonus ({formatDistance(earning.distance_km || 2.5)})</span>
            <span className="font-bold text-[#171717]">{formatCurrency(earning.distance_bonus || 30)}</span>
          </div>
          {earning.incentive_amount > 0 && (
            <div className="flex justify-between text-emerald-700 font-bold">
              <span>High-Value Order Bonus</span>
              <span>+{formatCurrency(earning.incentive_amount)}</span>
            </div>
          )}
          <div className="pt-2.5 border-t border-neutral-200 flex justify-between items-center">
            <span className="font-display font-extrabold text-sm text-[#171717]">Total Earned</span>
            <span className="font-display font-extrabold text-xl text-[#B71C1C]">
              {formatCurrency(earning.total_earning || order?.driver_earning || 65)}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => resetTo(SCREENS.HOME_DASHBOARD)}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 inline-flex items-center justify-center gap-2"
        >
          <LayoutDashboard className="w-4 h-4" /> Back to Home Dashboard
        </button>
        <button
          type="button"
          onClick={() => resetTo(SCREENS.EARNINGS_DASHBOARD)}
          className="w-full py-3.5 rounded-2xl border border-neutral-200 font-bold text-sm text-[#171717] inline-flex items-center justify-center gap-2"
        >
          <Wallet className="w-4 h-4 text-[#E53935]" /> View Earnings
        </button>
      </div>
    </div>
  );
}

