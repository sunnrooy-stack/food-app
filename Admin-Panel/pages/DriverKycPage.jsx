import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, CreditCard, Camera, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import StatusBadge from '@components/StatusBadge';
import ProtectedDocPreview from '@components/ProtectedDocPreview';
import { adminApi } from '@api/adminApi';
import { useToast } from '@hooks/useToast';
import { formatDateTime } from '@utils/formatters';

export default function DriverKycPage({ initialDriverId = null }) {
  const { showToast } = useToast();
  const [drivers, setDrivers] = useState([]);
  const [selectedId, setSelectedId] = useState(initialDriverId);
  const [details, setDetails] = useState(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadDrivers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listDrivers({});
      const list = res.drivers || [];
      setDrivers(list);
      if (!selectedId && list.length > 0) {
        const pendingFirst = list.find((d) => d.kyc_status !== 'APPROVED') || list[0];
        setSelectedId(pendingFirst.id);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  const loadSelected = useCallback(async () => {
    if (!selectedId) return;
    try {
      const res = await adminApi.getDriverDetails(selectedId);
      setDetails(res);
    } catch {
      setDetails(null);
    }
  }, [selectedId]);

  useEffect(() => {
    loadDrivers();
  }, [loadDrivers]);

  useEffect(() => {
    loadSelected();
  }, [loadSelected]);

  const docByType = {};
  (details?.documents || []).forEach((d) => {
    docByType[d.doc_type] = d;
  });

  const handleReview = async (kycStatus, docUpdates = []) => {
    if (!selectedId) return;
    setSubmitting(true);
    try {
      const res = await adminApi.reviewDriverKyc(selectedId, {
        kycStatus,
        docUpdates,
        reason: reason.trim(),
      });
      setDetails(res);
      setReason('');
      showToast(`Driver KYC marked ${kycStatus.replace(/_/g, ' ')}!`, 'success');
      loadDrivers();
    } catch (err) {
      showToast(err.message || 'Review failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Queue of Drivers */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden flex flex-col max-h-[78vh]">
        <div className="px-4 py-3.5 border-b border-neutral-100">
          <h3 className="font-display font-bold text-sm text-[#171717]">
            Driver KYC Queue ({drivers.length})
          </h3>
          <p className="text-[11px] text-neutral-500">Select a partner to inspect DigiLocker, PAN & photos</p>
        </div>
        <div className="overflow-y-auto divide-y divide-neutral-100">
          {loading ? (
            <p className="p-4 text-xs text-neutral-400">Loading queue...</p>
          ) : (
            drivers.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedId(d.id)}
                className={`w-full text-left p-4 transition flex items-center justify-between gap-2 ${
                  Number(selectedId) === d.id ? 'bg-red-50/70 border-l-4 border-[#E53935]' : 'hover:bg-neutral-50'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-[#171717] truncate">{d.full_name}</p>
                  <p className="text-xs text-neutral-500">+91 {d.phone} • {d.city}</p>
                </div>
                <StatusBadge status={d.kyc_status} />
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right Inspection Panel */}
      <div className="lg:col-span-2 space-y-5">
        {!details ? (
          <div className="bg-white rounded-2xl p-10 border border-neutral-200/80 text-center text-sm text-neutral-400">
            Select a driver from the left queue to inspect KYC records.
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-display font-extrabold text-xl text-[#171717]">
                    {details.driver.full_name}
                  </h3>
                  <StatusBadge status={details.driver.kyc_status} />
                </div>
                <p className="text-xs text-neutral-500 mt-1">
                  +91 {details.driver.phone} • {details.driver.vehicle_model || details.driver.vehicle_type} ({details.driver.vehicle_number || 'Pending'})
                </p>
              </div>
              {details.bankAccount && (
                <div className="text-xs bg-neutral-50 px-3.5 py-2 rounded-xl border border-neutral-100">
                  <p className="font-bold text-[#171717]">Bank: {details.bankAccount.bank_name || 'Verified'}</p>
                  <p className="font-mono text-neutral-500">•••• {details.bankAccount.account_last4} ({details.bankAccount.ifsc_code})</p>
                </div>
              )}
            </div>

            {/* 4 KYC Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Aadhaar — DigiLocker (NO Photo Upload) */}
              <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-[#171717] inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#E53935]" /> 1. Aadhaar (DigiLocker)
                  </span>
                  <StatusBadge status={docByType.AADHAAR?.status || 'MISSING'} />
                </div>
                <p className="text-[11px] text-neutral-500">Consent-based DigiLocker verification (no photo stored).</p>
                {docByType.AADHAAR ? (
                  <div className="bg-neutral-50 rounded-xl p-3 space-y-1 border border-neutral-100">
                    <p><strong>Masked ID:</strong> <span className="font-mono">{docByType.AADHAAR.doc_number_masked}</span></p>
                    <p><strong>Verified Name:</strong> {docByType.AADHAAR.verified_name || details.driver.full_name}</p>
                    <p><strong>Consent:</strong> {docByType.AADHAAR.consent_given ? 'Authorized by User' : 'Pending'}</p>
                    <p><strong>Reference ID:</strong> <span className="font-mono">{docByType.AADHAAR.reference_id || '—'}</span></p>
                    <p className="text-[10px] text-neutral-400">Timestamp: {formatDateTime(docByType.AADHAAR.consent_at || docByType.AADHAAR.updated_at)}</p>
                  </div>
                ) : (
                  <p className="text-neutral-400 italic">DigiLocker verification not completed yet.</p>
                )}
              </div>

              {/* 2. PAN — Provider Verification (NO Photo Upload) */}
              <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-[#171717] inline-flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-[#E53935]" /> 2. PAN Card (Provider)
                  </span>
                  <StatusBadge status={docByType.PAN?.status || 'MISSING'} />
                </div>
                <p className="text-[11px] text-neutral-500">Number-based verification matched with partner name.</p>
                {docByType.PAN ? (
                  <div className="bg-neutral-50 rounded-xl p-3 space-y-1 border border-neutral-100">
                    <p><strong>Masked PAN:</strong> <span className="font-mono">{docByType.PAN.doc_number_masked}</span></p>
                    <p><strong>Name Match:</strong> {docByType.PAN.name_match ? 'Matched' : 'Mismatch / Pending'}</p>
                    <p><strong>Reference ID:</strong> <span className="font-mono">{docByType.PAN.reference_id || '—'}</span></p>
                    <p className="text-[10px] text-neutral-400">Verified: {formatDateTime(docByType.PAN.updated_at)}</p>
                  </div>
                ) : (
                  <p className="text-neutral-400 italic">PAN verification not completed yet.</p>
                )}
              </div>

              {/* 3. Driving Licence Photo */}
              <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-[#171717] inline-flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#E53935]" /> 3. Driving Licence Photo
                  </span>
                  <StatusBadge status={docByType.DRIVING_LICENSE?.status || 'MISSING'} />
                </div>
                <ProtectedDocPreview
                  driverId={details.driver.id}
                  docType="DRIVING_LICENSE"
                  fileName={docByType.DRIVING_LICENSE?.file_name}
                />
                {docByType.DRIVING_LICENSE && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleReview(details.driver.kyc_status, [{ doc_type: 'DRIVING_LICENSE', status: 'APPROVED' }])
                      }
                      className="flex-1 py-2 rounded-xl bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-600 hover:text-white transition"
                    >
                      Approve DL
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleReview('RESUBMISSION_REQUIRED', [
                          { doc_type: 'DRIVING_LICENSE', status: 'REJECTED', note: reason || 'DL photo unclear. Please re-upload.' },
                        ])
                      }
                      className="flex-1 py-2 rounded-xl bg-red-50 text-[#B71C1C] font-bold hover:bg-[#E53935] hover:text-white transition"
                    >
                      Reject DL
                    </button>
                  </div>
                )}
              </div>

              {/* 4. Bike RC Photo */}
              <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-[#171717] inline-flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#E53935]" /> 4. Bike RC Photo
                  </span>
                  <StatusBadge status={docByType.VEHICLE_RC?.status || 'MISSING'} />
                </div>
                <ProtectedDocPreview
                  driverId={details.driver.id}
                  docType="VEHICLE_RC"
                  fileName={docByType.VEHICLE_RC?.file_name}
                />
                {docByType.VEHICLE_RC && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleReview(details.driver.kyc_status, [{ doc_type: 'VEHICLE_RC', status: 'APPROVED' }])
                      }
                      className="flex-1 py-2 rounded-xl bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-600 hover:text-white transition"
                    >
                      Approve RC
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleReview('RESUBMISSION_REQUIRED', [
                          { doc_type: 'VEHICLE_RC', status: 'REJECTED', note: reason || 'Bike RC photo unclear. Please re-upload.' },
                        ])
                      }
                      className="flex-1 py-2 rounded-xl bg-red-50 text-[#B71C1C] font-bold hover:bg-[#E53935] hover:text-white transition"
                    >
                      Reject RC
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Final Admin KYC Decision Bar */}
            <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-3">
              <label className="text-xs font-bold text-[#171717] block">
                Review Note / Rejection Reason
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Optional note for approval or reason for rejection/resubmission..."
                className="w-full text-xs border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#E53935]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleReview('APPROVED')}
                  className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve Driver KYC
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleReview('RESUBMISSION_REQUIRED')}
                  className="py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" /> Request Resubmission
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleReview('REJECTED')}
                  className="py-3 rounded-xl crimson-gradient text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" /> Reject KYC
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

