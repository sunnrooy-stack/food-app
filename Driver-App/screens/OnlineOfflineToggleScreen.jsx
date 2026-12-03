import React from 'react';
import { ShieldCheck, Radio, Clock } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import OnlineSwitch from '@components/OnlineSwitch';
import StatusPill from '@components/StatusPill';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function OnlineOfflineToggleScreen() {
  const { driver } = useDriverAuth();
  const { dashboard } = useOrderRequests();
  const { navigate } = useNavigation();

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader title="Shift & Availability" subtitle="Manage your online status" />

      <div className="p-4 space-y-4">
        <OnlineSwitch />

        <div className="bg-white rounded-3xl p-5 border border-neutral-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-500">Account Verification</span>
            <StatusPill status={driver?.kyc_status || 'NOT_SUBMITTED'} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-500">Operating Zone</span>
            <span className="text-xs font-extrabold text-[#171717]">{driver?.city || 'Bengaluru'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-500">Today&apos;s Completed Trips</span>
            <span className="text-xs font-extrabold text-[#171717]">{dashboard?.today?.deliveries || 0}</span>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-neutral-100 space-y-3 text-xs text-neutral-600">
          <h3 className="font-display font-bold text-sm text-[#171717]">Partner Dispatch Rules</h3>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
            <p>Only admin-approved partners can go online and accept customer orders.</p>
          </div>
          <div className="flex items-start gap-2.5">
            <Radio className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
            <p>When online, real-time GPS broadcasts nearby pickup requests instantly.</p>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
            <p>Offline partners never receive order alerts or penalties.</p>
          </div>
        </div>

        {driver?.kyc_status !== 'APPROVED' && (
          <button
            type="button"
            onClick={() => navigate(SCREENS.ADMIN_APPROVAL_STATUS)}
            className="w-full crimson-gradient text-white font-bold text-sm py-3.5 rounded-2xl shadow"
          >
            Check Admin Approval Status
          </button>
        )}
      </div>
    </div>
  );
}

