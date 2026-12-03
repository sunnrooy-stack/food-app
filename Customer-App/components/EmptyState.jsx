import React from 'react';
import { UtensilsCrossed } from 'lucide-react';

export default function EmptyState({
  icon: Icon = UtensilsCrossed,
  title = 'Nothing here yet',
  description = 'Try exploring other categories or restaurants.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white rounded-3xl border border-neutral-100">
      <div className="w-16 h-16 rounded-3xl crimson-gradient-soft flex items-center justify-center text-[#E53935] mb-4">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="font-display font-bold text-lg text-[#171717]">{title}</h3>
      <p className="text-sm text-neutral-500 mt-1.5 max-w-xs leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 crimson-gradient text-white font-bold text-sm px-6 py-3 rounded-2xl shadow-md shadow-[#E53935]/25 active:scale-95 transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

