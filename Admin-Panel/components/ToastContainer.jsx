import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '@hooks/useToast';

export default function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  if (!toasts.length) return null;

  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const isErr = t.type === 'error';
        const isOk = t.type === 'success';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl shadow-xl text-sm font-medium animate-fade-in ${
              isErr
                ? 'bg-[#B71C1C] text-white'
                : isOk
                ? 'bg-[#171717] text-white'
                : 'bg-white text-[#171717] border border-red-100'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {isErr ? (
                <AlertCircle className="w-4 h-4 shrink-0 text-red-200" />
              ) : isOk ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <Info className="w-4 h-4 shrink-0 text-[#E53935]" />
              )}
              <span className="truncate">{t.message}</span>
            </div>
            <button type="button" onClick={() => dismissToast(t.id)} className="opacity-70 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

