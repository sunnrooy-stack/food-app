import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load data right now. Please check your connection and retry.',
  onRetry,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 bg-red-50/50 rounded-3xl border border-red-100">
      <div className="w-14 h-14 rounded-2xl bg-red-100 text-[#B71C1C] flex items-center justify-center mb-3.5">
        <AlertTriangle className="w-7 h-7" />
      </div>
      <h3 className="font-display font-bold text-base text-[#171717]">{title}</h3>
      <p className="text-xs text-neutral-600 mt-1 max-w-xs leading-relaxed">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 crimson-gradient text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-sm active:scale-95 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Try Again
        </button>
      )}
    </div>
  );
}

