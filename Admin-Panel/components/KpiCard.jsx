import React from 'react';

export default function KpiCard({ title, value, subtitle, icon: Icon, highlight = false, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left rounded-2xl p-4 border transition w-full ${
        highlight
          ? 'crimson-gradient text-white border-transparent shadow-lg shadow-[#E53935]/20'
          : 'bg-white text-[#171717] border-neutral-200/80 shadow-xs hover:border-red-200'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={`text-[11px] font-bold uppercase tracking-wider truncate ${highlight ? 'text-red-100' : 'text-neutral-500'}`}>
            {title}
          </p>
          <p className="font-display font-extrabold text-2xl mt-1 leading-tight truncate">{value}</p>
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              highlight ? 'bg-white/20 text-white' : 'bg-red-50 text-[#E53935]'
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {subtitle && (
        <p className={`text-xs mt-2 truncate ${highlight ? 'text-red-100' : 'text-neutral-500'}`}>
          {subtitle}
        </p>
      )}
    </Tag>
  );
}

