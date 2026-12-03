import React from 'react';

export default function StatusPill({ status }) {
  const styles = {
    APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    SETTLED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ONLINE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    OUT_FOR_DELIVERY: 'bg-red-50 text-[#B71C1C] border-red-200',
    CONFIRMED: 'bg-red-50 text-[#B71C1C] border-red-200',
    REJECTED: 'bg-red-100 text-[#B71C1C] border-red-300',
    FAILED: 'bg-red-100 text-[#B71C1C] border-red-300',
    MISSING: 'bg-neutral-100 text-neutral-600 border-neutral-200',
    NOT_SUBMITTED: 'bg-neutral-100 text-neutral-600 border-neutral-200',
    OFFLINE: 'bg-neutral-100 text-neutral-600 border-neutral-200',
  };

  const labelMap = {
    VERIFIED: 'Verified',
    FAILED: 'Verification Failed',
    PENDING: 'Verification Pending',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
        styles[status] || 'bg-neutral-100 text-neutral-600 border-neutral-200'
      }`}
    >
      {labelMap[status] || String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

