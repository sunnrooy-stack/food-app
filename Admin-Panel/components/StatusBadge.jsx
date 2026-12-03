import React from 'react';

export default function StatusBadge({ status }) {
  const s = String(status || '').toUpperCase();
  const map = {
    APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    SETTLED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PROCESSED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ONLINE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    OPEN: 'bg-amber-50 text-amber-700 border-amber-200',
    PLACED: 'bg-amber-50 text-amber-700 border-amber-200',
    CONFIRMED: 'bg-blue-50 text-blue-700 border-blue-200',
    PREPARING: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    READY_FOR_PICKUP: 'bg-purple-50 text-purple-700 border-purple-200',
    PICKED_UP: 'bg-red-50 text-[#B71C1C] border-red-200',
    OUT_FOR_DELIVERY: 'bg-red-50 text-[#B71C1C] border-red-200',
    REJECTED: 'bg-red-100 text-[#B71C1C] border-red-300',
    FAILED: 'bg-red-100 text-[#B71C1C] border-red-300',
    CANCELLED: 'bg-red-100 text-[#B71C1C] border-red-300',
    SUSPENDED: 'bg-neutral-200 text-neutral-800 border-neutral-300',
    BLOCKED: 'bg-red-100 text-[#B71C1C] border-red-300',
    RESUBMISSION_REQUIRED: 'bg-orange-50 text-orange-700 border-orange-200',
    OFFLINE: 'bg-neutral-100 text-neutral-600 border-neutral-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide border whitespace-nowrap ${
        map[s] || 'bg-neutral-100 text-neutral-600 border-neutral-200'
      }`}
    >
      {s.replace(/_/g, ' ')}
    </span>
  );
}

