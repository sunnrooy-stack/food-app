import React from 'react';
import { Bike } from 'lucide-react';

export default function EmptyState({ icon: Icon = Bike, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 bg-white rounded-3xl border border-neutral-100">
      <div className="w-16 h-16 rounded-3xl crimson-gradient-soft text-[#E53935] flex items-center justify-center mb-4">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="font-display font-bold text-base text-[#171717]">{title}</h3>
      <p className="text-xs text-neutral-500 mt-1.5 max-w-xs leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 crimson-gradient text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-md shadow-[#E53935]/25 active:scale-95 transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

