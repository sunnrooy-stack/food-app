import React from 'react';

export default function VegBadge({ isVeg, size = 'sm' }) {
  const boxSize = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const dotSize = size === 'md' ? 'w-2 h-2' : 'w-1.5 h-1.5';

  return (
    <span
      title={isVeg ? 'Pure Veg' : 'Non-Veg'}
      className={`inline-flex items-center justify-center ${boxSize} rounded-[4px] border-[1.5px] shrink-0 bg-white ${
        isVeg ? 'border-emerald-600' : 'border-[#E53935]'
      }`}
    >
      {isVeg ? (
        <span className={`${dotSize} rounded-full bg-emerald-600`} />
      ) : (
        <span
          className="w-0 h-0 border-l-[3.5px] border-r-[3.5px] border-b-[6px] border-l-transparent border-r-transparent border-b-[#E53935]"
        />
      )}
    </span>
  );
}

