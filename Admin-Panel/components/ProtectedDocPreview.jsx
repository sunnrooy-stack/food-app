import React, { useState, useEffect } from 'react';
import { FileImage, Lock } from 'lucide-react';
import { adminApi } from '@api/adminApi';

export default function ProtectedDocPreview({ driverId, docType, fileName }) {
  const [blobUrl, setBlobUrl] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let url = '';
    if (!driverId || !docType) return;

    adminApi
      .fetchProtectedDocBlobUrl(driverId, docType)
      .then((resUrl) => {
        if (active) {
          url = resUrl;
          setBlobUrl(resUrl);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [driverId, docType]);

  if (error || !blobUrl) {
    return (
      <div className="h-36 rounded-2xl bg-neutral-50 border border-dashed border-neutral-200 flex flex-col items-center justify-center text-neutral-400 text-xs gap-1.5 p-3">
        <FileImage className="w-6 h-6" />
        <span>{fileName || (error ? 'No stored photo file (seeded sample)' : 'Loading protected image...')}</span>
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-50">
      <img src={blobUrl} alt={docType} className="w-full h-44 object-contain" />
      <span className="absolute top-2 right-2 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
        <Lock className="w-3 h-3" /> Protected
      </span>
    </div>
  );
}

