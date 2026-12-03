import React from 'react';
import { formatCurrency } from '@utils/formatters';

export default function RevenueChart({ data = [], title = 'Revenue & Orders Trend' }) {
  const maxRev = Math.max(100, ...data.map((d) => Number(d.revenue) || 0));

  return (
    <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-sm text-[#171717]">{title}</h3>
        <span className="text-xs font-semibold text-neutral-500">{data.length} periods</span>
      </div>

      {data.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-xs text-neutral-400">
          No revenue records in this timeframe yet.
        </div>
      ) : (
        <div className="flex items-end gap-3 h-44 pt-4">
          {data.map((item) => {
            const rev = Number(item.revenue) || 0;
            const pct = Math.max(10, Math.round((rev / maxRev) * 100));
            return (
              <div key={item.label} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                <span className="text-[10px] font-bold text-[#B71C1C] truncate">
                  {formatCurrency(rev)}
                </span>
                <div className="w-full max-w-[44px] h-28 bg-red-50 rounded-t-xl flex items-end overflow-hidden">
                  <div
                    className="w-full crimson-gradient rounded-t-xl transition-all duration-500"
                    style={{ height: `${pct}%` }}
                    title={`${item.label}: ${formatCurrency(rev)} (${item.orders} orders)`}
                  />
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-semibold text-neutral-600 truncate">
                    {String(item.label).slice(-5)}
                  </p>
                  <p className="text-[9px] text-neutral-400">{item.orders} ord</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

