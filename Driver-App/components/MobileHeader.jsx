import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigation } from '@navigation/NavigationContext';

export default function MobileHeader({ title, subtitle, rightAction, onBack, dark = false }) {
  const { goBack } = useNavigation();

  return (
    <header
      className={`sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3.5 ${
        dark
          ? 'crimson-gradient text-white shadow-md'
          : 'bg-white/95 backdrop-blur-md border-b border-neutral-100 text-[#171717]'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onBack || goBack}
          aria-label="Go back"
          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition active:scale-95 ${
            dark
              ? 'bg-white/20 text-white hover:bg-white/30'
              : 'bg-neutral-100 text-[#171717] hover:bg-neutral-200'
          }`}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        {(title || subtitle) && (
          <div className="min-w-0">
            {title && <h1 className="font-display font-bold text-base truncate leading-tight">{title}</h1>}
            {subtitle && (
              <p className={`text-xs truncate ${dark ? 'text-red-100' : 'text-neutral-500'}`}>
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

