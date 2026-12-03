import React from 'react';
import { ShieldCheck, CheckCircle2, AlertTriangle, Camera, CreditCard, ArrowRight } from 'lucide-react';
import StatusPill from './StatusPill';

export default function DocumentUploadCard({ docMeta, record, onSelect }) {
  const status = record?.status || 'MISSING';
  const isVerified = status === 'VERIFIED' || status === 'APPROVED';
  const isFailed = status === 'REJECTED' || status === 'FAILED';

  const Icon =
    docMeta.mode === 'DIGILOCKER'
      ? ShieldCheck
      : docMeta.mode === 'PAN_NUMBER'
      ? CreditCard
      : Camera;

  const actionLabel = (() => {
    if (isFailed) return docMeta.mode === 'PHOTO_ONLY' ? 'Re-upload' : 'Retry';
    if (isVerified) return docMeta.mode === 'PHOTO_ONLY' ? 'Update' : 'View';
    if (docMeta.mode === 'DIGILOCKER') return 'DigiLocker';
    if (docMeta.mode === 'PAN_NUMBER') return 'Verify PAN';
    return 'Upload Photo';
  })();

  return (
    <div
      className={`bg-white rounded-3xl p-4 border transition shadow-xs ${
        isFailed
          ? 'border-[#E53935] bg-red-50/30'
          : isVerified
          ? 'border-emerald-200 bg-emerald-50/15'
          : 'border-neutral-100'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              isVerified
                ? 'bg-emerald-50 text-emerald-600'
                : isFailed
                ? 'bg-red-100 text-[#B71C1C]'
                : 'bg-red-50 text-[#E53935]'
            }`}
          >
            {isVerified ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : isFailed ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <Icon className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display font-bold text-sm text-[#171717]">
                {docMeta.stepNumber}. {docMeta.title}
              </h3>
              <StatusPill status={status} />
            </div>
            <p className="text-xs text-neutral-500 mt-0.5">{docMeta.subtitle}</p>
            {record?.doc_number_masked && (
              <p className="text-[11px] font-mono font-bold text-neutral-700 mt-1">
                {record.doc_number_masked}
                {record.reference_id ? ` • Ref: ${record.reference_id}` : ''}
              </p>
            )}
            {isFailed && record?.rejection_note && (
              <p className="text-xs font-semibold text-[#B71C1C] mt-1.5">
                {record.rejection_note}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(docMeta)}
          className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 shrink-0 transition ${
            !isVerified || isFailed
              ? 'crimson-gradient text-white shadow-sm'
              : 'bg-neutral-100 text-[#171717] hover:bg-neutral-200'
          }`}
        >
          {actionLabel}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
