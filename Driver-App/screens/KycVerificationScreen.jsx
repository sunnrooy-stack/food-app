import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Bike, Landmark, ChevronRight, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import DocumentUploadCard from '@components/DocumentUploadCard';
import StatusPill from '@components/StatusPill';
import { driverApi } from '@api/driverApi';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { SCREENS } from '@utils/constants';
import { isValidIfsc } from '@utils/validators';
import { useNavigation } from '@navigation/NavigationContext';

export default function KycVerificationScreen() {
  const { kyc, setKyc, setDriver, refreshProfile } = useDriverAuth();
  const { showToast } = useNetworkStatus();
  const { navigate } = useNavigation();

  const [showBankForm, setShowBankForm] = useState(false);
  const [bankForm, setBankForm] = useState({
    account_holder: kyc.bankAccount?.account_holder || '',
    bank_name: kyc.bankAccount?.bank_name || '',
    account_number: '',
    ifsc_code: kyc.bankAccount?.ifsc_code || '',
    upi_id: kyc.bankAccount?.upi_id || '',
  });
  const [savingBank, setSavingBank] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadKyc = useCallback(async () => {
    try {
      const res = await driverApi.getKyc();
      setKyc(res.kyc);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadKyc();
  }, [loadKyc]);

  const handleSaveBank = async (e) => {
    e.preventDefault();
    if (!isValidIfsc(bankForm.ifsc_code)) {
      showToast('Enter a valid 11-character IFSC code (e.g. HDFC0001240)', 'error');
      return;
    }
    setSavingBank(true);
    try {
      const res = await driverApi.saveBankAccount(bankForm);
      setKyc(res.kyc);
      setShowBankForm(false);
      showToast('Bank details saved securely', 'success');
    } catch (err) {
      showToast(err.message || 'Could not save bank account', 'error');
    } finally {
      setSavingBank(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!kyc.allFourVerified) {
      showToast('Complete all 4 verifications to continue', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await driverApi.submitKyc();
      setKyc(res.kyc);
      if (res.driver) setDriver(res.driver);
      await refreshProfile();
      showToast('KYC submitted for Admin Approval!', 'success');
      navigate(SCREENS.ADMIN_APPROVAL_STATUS);
    } catch (err) {
      showToast(err.message || 'Complete all required verifications first', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-28">
      <MobileHeader
        title="KYC Verification"
        subtitle={`${kyc.verifiedCount}/${kyc.totalRequired} verifications completed`}
        rightAction={<StatusPill status={kyc.kyc_status} />}
      />

      <div className="p-4 space-y-4">
        {/* Progress Indicator Card */}
        <div className="crimson-gradient text-white rounded-3xl p-4 shadow-md shadow-[#E53935]/20 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display font-bold text-sm">KYC Progress Indicator</h2>
                <p className="text-xs text-red-100 mt-0.5">
                  {kyc.allFourVerified
                    ? 'All 4 verifications complete! Tap Continue below.'
                    : `${kyc.verifiedCount} of ${kyc.totalRequired} steps verified`}
                </p>
              </div>
            </div>
            <span className="font-display font-extrabold text-base bg-white/20 px-3 py-1 rounded-xl">
              {kyc.progressPct}%
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-white/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-500"
              style={{ width: `${kyc.progressPct}%` }}
            />
          </div>

          <div className="grid grid-cols-4 gap-1.5 pt-0.5">
            {kyc.checklist.map((step) => (
              <div
                key={step.type}
                className={`text-[10px] font-bold px-2 py-1 rounded-lg text-center truncate flex items-center justify-center gap-1 ${
                  step.isVerified ? 'bg-white text-[#B71C1C]' : 'bg-white/15 text-red-100'
                }`}
              >
                {step.isVerified && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                <span className="truncate">
                  {step.type === 'AADHAAR'
                    ? 'Aadhaar'
                    : step.type === 'PAN'
                    ? 'PAN'
                    : step.type === 'DRIVING_LICENSE'
                    ? 'DL'
                    : 'RC'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 4 KYC Verification Steps */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-sm text-[#171717] px-1">
            4 Mandatory KYC Verifications
          </h3>
          {kyc.checklist.map((doc) => (
            <DocumentUploadCard
              key={doc.type}
              docMeta={doc}
              record={doc.record}
              onSelect={(meta) => navigate(SCREENS.DOCUMENT_UPLOAD, { docMeta: meta, record: doc.record })}
            />
          ))}
        </div>

        {/* Vehicle Details Card */}
        <button
          type="button"
          onClick={() => navigate(SCREENS.VEHICLE_DETAILS)}
          className="w-full bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center shrink-0">
              <Bike className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-sm text-[#171717]">Vehicle Details</h3>
              <p className="text-xs text-neutral-500 truncate">
                {kyc.vehicle?.vehicle_number
                  ? `${kyc.vehicle.vehicle_model || kyc.vehicle.vehicle_type} • ${kyc.vehicle.vehicle_number}`
                  : 'Optional: add vehicle plate & model'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
        </button>

        {/* Bank Account Details */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center shrink-0">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-[#171717]">Bank Account for Payouts</h3>
                <p className="text-xs text-neutral-500">
                  {kyc.bankAccount
                    ? `${kyc.bankAccount.bank_name || 'Bank'} •••• ${kyc.bankAccount.account_last4} (${kyc.bankAccount.ifsc_code})`
                    : 'Link bank account for instant settlements'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowBankForm((s) => !s)}
              className="text-xs font-bold text-[#E53935]"
            >
              {showBankForm ? 'Close' : kyc.bankAccount ? 'Edit' : 'Add Bank'}
            </button>
          </div>

          {showBankForm && (
            <form onSubmit={handleSaveBank} className="pt-3 border-t border-neutral-100 space-y-3">
              <input
                type="text"
                required
                placeholder="Account Holder Name"
                value={bankForm.account_holder}
                onChange={(e) => setBankForm((b) => ({ ...b, account_holder: e.target.value }))}
                className="w-full text-sm bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#E53935]"
              />
              <input
                type="text"
                placeholder="Bank Name (e.g. HDFC Bank)"
                value={bankForm.bank_name}
                onChange={(e) => setBankForm((b) => ({ ...b, bank_name: e.target.value }))}
                className="w-full text-sm bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#E53935]"
              />
              <input
                type="password"
                required
                placeholder="Bank Account Number"
                value={bankForm.account_number}
                onChange={(e) => setBankForm((b) => ({ ...b, account_number: e.target.value }))}
                className="w-full text-sm bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#E53935]"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="IFSC Code"
                  value={bankForm.ifsc_code}
                  onChange={(e) => setBankForm((b) => ({ ...b, ifsc_code: e.target.value.toUpperCase() }))}
                  className="text-sm font-mono uppercase bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#E53935]"
                />
                <input
                  type="text"
                  placeholder="UPI ID (Optional)"
                  value={bankForm.upi_id}
                  onChange={(e) => setBankForm((b) => ({ ...b, upi_id: e.target.value }))}
                  className="text-sm bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#E53935]"
                />
              </div>
              <button
                type="submit"
                disabled={savingBank}
                className="w-full crimson-gradient text-white font-bold text-xs py-3 rounded-xl inline-flex items-center justify-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                {savingBank ? 'Saving...' : 'Save Bank Account'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Fixed Continue Footer — enabled ONLY when all 4 verifications succeed */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 z-30 space-y-2">
        <button
          type="button"
          disabled={!kyc.allFourVerified || submitting}
          onClick={handleSubmitForReview}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed transition"
        >
          {submitting
            ? 'Submitting...'
            : kyc.allFourVerified
            ? 'CONTINUE'
            : `Complete All 4 Verifications (${kyc.verifiedCount}/4)`}
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={async () => {
            setSubmitting(true);
            try {
              const res = await driverApi.bypassKyc();
              if (res.driver) setDriver(res.driver);
              if (res.kyc) setKyc(res.kyc);
              showToast(res.message || 'Temporary KYC bypass enabled!', 'success');
              navigate(SCREENS.HOME_DASHBOARD);
            } catch (err) {
              showToast(err.message || 'Bypass failed', 'error');
            } finally {
              setSubmitting(false);
            }
          }}
          className="w-full py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-bold text-xs"
        >
          Bypass KYC (Temporary Testing) → Go to Dashboard
        </button>
      </div>
    </div>
  );
}
