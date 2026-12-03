import React from 'react';

export function SkeletonCard({ variant = 'restaurant' }) {
  if (variant === 'row') {
    return (
      <div className="bg-white rounded-3xl p-4 border border-neutral-100 flex items-center justify-between gap-4">
        <div className="flex-1 space-y-2.5">
          <div className="h-3 w-16 rounded-full skeleton-shimmer" />
          <div className="h-4 w-3/4 rounded-lg skeleton-shimmer" />
          <div className="h-3 w-1/3 rounded-lg skeleton-shimmer" />
          <div className="h-3 w-full rounded-lg skeleton-shimmer" />
        </div>
        <div className="w-24 h-24 rounded-2xl skeleton-shimmer shrink-0" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-neutral-100">
      <div className="h-40 w-full skeleton-shimmer" />
      <div className="p-4 space-y-2.5">
        <div className="h-4 w-2/3 rounded-lg skeleton-shimmer" />
        <div className="h-3 w-1/2 rounded-lg skeleton-shimmer" />
        <div className="h-3 w-1/3 rounded-lg skeleton-shimmer" />
      </div>
    </div>
  );
}

export default SkeletonCard;

