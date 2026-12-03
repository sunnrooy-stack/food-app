import React from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { useCart } from '@frontend/context/CartContext';

export default function ConflictModal() {
  const { conflictPrompt, setConflictPrompt, confirmReplaceCart } = useCart();
  if (!conflictPrompt) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-[420px] bg-white rounded-3xl p-6 shadow-2xl animate-slide-up">
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-2xl crimson-gradient-soft text-[#E53935] flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <button
            type="button"
            onClick={() => setConflictPrompt(null)}
            className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3 className="font-display font-bold text-lg text-[#171717] mt-4">
          Replace cart items?
        </h3>
        <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">
          Your cart currently has dishes from{' '}
          <span className="font-semibold text-[#171717]">{conflictPrompt.currentRestaurantName}</span>.
          Do you want to clear it and add{' '}
          <span className="font-semibold text-[#171717]">{conflictPrompt.pendingItem?.name}</span> instead?
        </p>

        <div className="grid grid-cols-2 gap-3 mt-6">
          <button
            type="button"
            onClick={() => setConflictPrompt(null)}
            className="py-3 rounded-2xl border border-neutral-200 font-bold text-sm text-[#171717] hover:bg-neutral-50 transition"
          >
            Keep Current
          </button>
          <button
            type="button"
            onClick={confirmReplaceCart}
            className="py-3 rounded-2xl crimson-gradient text-white font-bold text-sm shadow-md shadow-[#E53935]/25 active:scale-95 transition"
          >
            Yes, Replace
          </button>
        </div>
      </div>
    </div>
  );
}

