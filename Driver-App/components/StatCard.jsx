import React from 'react';

export default function StatCard({ icon: Icon, label, value, sublabel, highlight = false, onClick }) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left rounded-3xl p-4 border transition ${
        highlight
          ? 'crimson-gradient text-white border-transparent shadow-lg shadow-[#E53935]/25'
          : 'bg-white text-[#171717] border-neutral-100 shadow-xs hover:border-red-200'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span
          className={`text-[11px] font-bold uppercase tracking-wider ${
            highlight ? 'text-red-100' : 'text-neutral-500'
          }`}
        >
          {label}
        </span>
        {Icon && (
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              highlight ? 'bg-white/20 text-white' : 'bg-red-50 text-[#E53935]'
            }`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <p className="font-display font-extrabold text-xl leading-tight">{value}</p>
      {sublabel && (
        <p className={`text-[11px] mt-1 ${highlight ? 'text-red-100' : 'text-neutral-400'}`}>
          {sublabel}
        </p>
      )}
    </Wrapper>
  );
}

