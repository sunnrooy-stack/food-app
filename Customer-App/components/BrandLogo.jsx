import React from 'react';

export default function BrandLogo({ size = 'md', light = false }) {
  const sizes = {
    sm: { box: 'w-8 h-8 rounded-xl', text: 'text-lg' },
    md: { box: 'w-10 h-10 rounded-2xl', text: 'text-xl' },
    lg: { box: 'w-16 h-16 rounded-3xl', text: 'text-3xl' },
  }[size] || { box: 'w-10 h-10 rounded-2xl', text: 'text-xl' };

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${sizes.box} ${
          light ? 'bg-white text-[#E53935]' : 'crimson-gradient text-white'
        } flex items-center justify-center shadow-md shadow-[#E53935]/20`}
      >
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none">
          <path
            d="M6 19C6 13.477 10.477 9 16 9C21.523 9 26 13.477 26 19H6Z"
            fill="currentColor"
          />
          <circle cx="16" cy="7" r="2.2" fill="currentColor" />
          <rect x="4" y="21" width="24" height="3" rx="1.5" fill="currentColor" />
        </svg>
      </div>
      <span
        className={`font-display font-extrabold tracking-tight ${sizes.text} ${
          light ? 'text-white' : 'text-[#171717]'
        }`}
      >
        Crimson<span className={light ? 'text-red-100' : 'text-[#E53935]'}>Bite</span>
      </span>
    </div>
  );
}

