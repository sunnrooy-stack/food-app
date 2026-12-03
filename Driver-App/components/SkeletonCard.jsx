import React from 'react';

export default function SkeletonCard() {
  return (
    <div className="bg-white rounded-3xl p-4 border border-neutral-100 space-y-3">
      <div className="h-4 w-1/3 rounded-lg skeleton-shimmer" />
      <div className="h-6 w-2/3 rounded-lg skeleton-shimmer" />
      <div className="h-3 w-full rounded-lg skeleton-shimmer" />
    </div>
  );
}

