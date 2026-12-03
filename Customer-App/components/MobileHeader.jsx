import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigation } from '@frontend/context/NavigationContext';

export default function MobileHeader({ title, subtitle, rightAction, onBack, transparent = false }) {
  const { goBack } = useNavigation();

  return (
    <header
      className={`sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3.5 ${
        transparent
          ? 'bg-transparent text-white'
          : 'bg-white/95 backdrop-blur-md border-b border-neutral-100 text-[#171717]'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onBack || goBack}
          aria-label="Go back"
          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition active:scale-95 ${
            transparent
              ? 'bg-black/40 text-white backdrop-blur-md hover:bg-black/55'
              : 'bg-neutral-100 text-[#171717] hover:bg-neutral-200'
          }`}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        {(title || subtitle) && (
          <div className="min-w-0">
            {title && <h1 className="font-display font-bold text-base truncate leading-tight">{title}</h1>}
            {subtitle && (
              <p className={`text-xs truncate ${transparent ? 'text-white/80' : 'text-neutral-500'}`}>
                {subtitle}
              </p>
            )}
          </div>
        )}
      </div>
      {rightAction && <div className="shrink-0">{rightAction}</div>}
    </header>
  );
}

