import React from 'react';

export default function BrandLogo({ size = 'md', light = false }) {
  const sizes = {
    sm: { box: 'w-8 h-8 rounded-xl', text: 'text-base' },
    md: { box: 'w-10 h-10 rounded-2xl', text: 'text-xl' },
    lg: { box: 'w-16 h-16 rounded-3xl', text: 'text-2xl' },
  }[size] || { box: 'w-10 h-10 rounded-2xl', text: 'text-xl' };

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${sizes.box} ${
          light ? 'bg-white text-[#E53935]' : 'crimson-gradient text-white'
        } flex items-center justify-center shadow-md shadow-[#E53935]/20`}
      >
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none">
          <path d="M5 20L12 10H22L27 20H5Z" fill="currentColor" opacity="0.9" />
          <circle cx="10" cy="22" r="3.5" fill="currentColor" />
          <circle cx="22" cy="22" r="3.5" fill="currentColor" />
        </svg>
      </div>
      <div className="leading-none">
        <span
          className={`font-display font-extrabold tracking-tight block ${sizes.text} ${
            light ? 'text-white' : 'text-[#171717]'
          }`}
        >
          Crimson<span className={light ? 'text-red-100' : 'text-[#E53935]'}>Partner</span>
        </span>
      </div>
    </div>
  );
}

