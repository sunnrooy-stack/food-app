import React from 'react';
import { Clock, CheckCircle2, AlertTriangle, RefreshCw, ArrowRight } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import StatusPill from '@components/StatusPill';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function AdminApprovalStatusScreen() {
  const { driver, kyc, refreshProfile } = useDriverAuth();
  const { navigate, resetTo } = useNavigation();

  const status = driver?.kyc_status || 'NOT_SUBMITTED';

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader
        title="Admin Approval Status"
        rightAction={
          <button
            type="button"
            onClick={refreshProfile}
            aria-label="Refresh status"
            className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-700"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        }
      />

      <div className="p-5 space-y-5">
        <div className="bg-white rounded-3xl p-6 border border-neutral-100 shadow-sm text-center">
          <div
            className={`w-20 h-20 rounded-3xl mx-auto flex items-center justify-center mb-4 ${
              status === 'APPROVED'
                ? 'bg-emerald-50 text-emerald-600'
                : status === 'REJECTED'
                ? 'bg-red-100 text-[#B71C1C]'
                : 'crimson-gradient-soft text-[#E53935]'
            }`}
          >
            {status === 'APPROVED' ? (
              <CheckCircle2 className="w-10 h-10" />
            ) : status === 'REJECTED' ? (
              <AlertTriangle className="w-10 h-10" />
            ) : (
              <Clock className="w-10 h-10" />
            )}
          </div>

          <StatusPill status={status} />

          <h2 className="font-display font-extrabold text-xl text-[#171717] mt-3">
            {status === 'APPROVED'
              ? 'You Are Approved to Deliver!'
              : status === 'REJECTED'
              ? 'Document Resubmission Needed'
              : status === 'PENDING'
              ? 'Verification Under Admin Review'
              : 'Complete Your KYC First'}
          </h2>

          <p className="text-xs text-neutral-500 mt-2 leading-relaxed max-w-xs mx-auto">
            {status === 'APPROVED'
              ? 'Your documents are verified by Admin Panel. Go Online from your dashboard to start receiving live customer orders.'
              : status === 'REJECTED'
              ? kyc.rejection_reason || 'One or more documents were rejected by Admin. Please re-upload clearly.'
              : status === 'PENDING'
              ? 'Your KYC is queued in Admin Panel. Once reviewed and approved by an Administrator, this screen updates live via Socket.IO.'
              : 'Upload Driving Licence, Bike RC, Profile Photo, and Bank Account details to submit for Admin approval.'}
          </p>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-neutral-100 space-y-2.5">
          <h3 className="font-display font-bold text-sm text-[#171717]">Document Checklist</h3>
          {kyc.checklist.map((doc) => (
            <div key={doc.type} className="flex items-center justify-between text-xs py-1.5 border-b border-neutral-100 last:border-0">
              <span className="font-semibold text-[#171717]">{doc.title}</span>
              <StatusPill status={doc.status} />
            </div>
          ))}
        </div>

        {status === 'APPROVED' ? (
          <button
            type="button"
            onClick={() => resetTo(SCREENS.HOME_DASHBOARD)}
            className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2"
          >
            Go to Driver Dashboard
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate(SCREENS.KYC_VERIFICATION)}
            className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30"
          >
            {status === 'REJECTED' ? 'Re-upload Rejected Documents' : 'Update / Review KYC Documents'}
          </button>
        )}
      </div>
    </div>
  );
}
