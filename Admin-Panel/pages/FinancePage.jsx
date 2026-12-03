import React, { useState, useEffect, useCallback } from 'react';
import { Wallet, CreditCard, Banknote, RotateCcw, Building2 } from 'lucide-react';
import KpiCard from '@components/KpiCard';
import StatusBadge from '@components/StatusBadge';
import { adminApi } from '@api/adminApi';
import { useToast } from '@hooks/useToast';
import { formatCurrency, formatDateTime } from '@utils/formatters';

export default function FinancePage() {
  const { showToast } = useToast();
  const [finance, setFinance] = useState(null);

  const load = useCallback(async () => {
    const res = await adminApi.getFinance();
    setFinance(res.finance);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSettleRestaurant = async (s) => {
    try {
      const res = await adminApi.createRestaurantPayout({
        restaurant_id: s.restaurant_id,
        gross_amount: s.gross_sales,
        commission_amount: s.commission_amount,
        net_amount: s.net_payable,
      });
      setFinance(res.finance);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (!finance) return <div className="text-xs text-neutral-400">Loading finance ledger...</div>;

  const s = finance.summary;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard highlight title="Total Revenue" value={formatCurrency(s.totalRevenue)} icon={Wallet} />
        <KpiCard title="Online Payments (UPI/Card)" value={formatCurrency(s.onlinePayments)} subtitle={`Razorpay: ${formatCurrency(s.razorpayRevenue)}`} icon={CreditCard} />
        <KpiCard title="Cash on Delivery" value={formatCurrency(s.codPayments)} icon={Banknote} />
        <KpiCard title="Total Refunds" value={formatCurrency(s.totalRefunds)} icon={RotateCcw} />
      </div>

      {/* Restaurant Settlements & Commission */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-[#E53935]" />
          <h3 className="font-display font-bold text-sm text-[#171717]">Restaurant Settlements & Commission</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Restaurant</th>
                <th className="px-4 py-3">Gross Delivered Sales</th>
                <th className="px-4 py-3">Commission</th>
                <th className="px-4 py-3">Net Payable</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {finance.restaurantSettlements.map((row) => (
                <tr key={row.restaurant_id}>
                  <td className="px-4 py-3 font-bold text-[#171717]">{row.name}</td>
                  <td className="px-4 py-3">{formatCurrency(row.gross_sales)}</td>
                  <td className="px-4 py-3 text-neutral-600">{formatCurrency(row.commission_amount)} ({row.commission_pct}%)</td>
                  <td className="px-4 py-3 font-extrabold text-[#B71C1C]">{formatCurrency(row.net_payable)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={row.net_payable <= 0}
                      onClick={() => handleSettleRestaurant(row)}
                      className="px-3 py-1.5 rounded-xl crimson-gradient text-white font-bold disabled:opacity-40"
                    >
                      Settle Payout
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transactions & Driver Payouts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-neutral-100">
            <h3 className="font-display font-bold text-sm text-[#171717]">Transaction History</h3>
          </div>
          <div className="divide-y divide-neutral-100 max-h-80 overflow-y-auto text-xs">
            {finance.transactions.map((t) => (
              <div key={t.id} className="p-3.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono font-bold text-[#171717]">{t.order_number} • {t.payment_method}</p>
                  <p className="text-[11px] text-neutral-500">{t.customer_name} → {t.restaurant_name}</p>
                  {t.razorpay_payment_id && <p className="text-[10px] font-mono text-neutral-400">RZP: {t.razorpay_payment_id}</p>}
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-[#B71C1C]">{formatCurrency(t.total_amount)}</p>
                  <StatusBadge status={t.payment_status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-neutral-100">
            <h3 className="font-display font-bold text-sm text-[#171717]">Driver Settlements</h3>
          </div>
          <div className="divide-y divide-neutral-100 max-h-80 overflow-y-auto text-xs">
            {finance.driverPayouts.map((dp) => (
              <div key={dp.id} className="p-3.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#171717]">{dp.driver_name} ({dp.payout_ref})</p>
                  <p className="text-[11px] text-neutral-500">{dp.method} •••• {dp.bank_last4}</p>
                  <p className="text-[10px] text-neutral-400">{formatDateTime(dp.created_at)}</p>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-[#171717]">{formatCurrency(dp.amount)}</p>
                  <StatusBadge status={dp.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

