import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { useNetworkStatus } from '@hooks/useNetworkStatus';

export default function OfflineBanner() {
  const { isOnline, retryConnection } = useNetworkStatus();
  if (isOnline) return null;

  return (
    <div className="sticky top-0 z-50 bg-[#171717] text-white text-xs font-medium px-4 py-2.5 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <WifiOff className="w-3.5 h-3.5 text-[#E53935] shrink-0" />
        <span>No internet connection. Live GPS &amp; API paused.</span>
      </div>
      <button
        type="button"
        onClick={retryConnection}
        className="px-2.5 py-1 rounded-lg bg-[#E53935] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
      >
        <RefreshCw className="w-3 h-3" /> Retry
      </button>
    </div>
  );
}
