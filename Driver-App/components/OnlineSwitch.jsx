import React, { useState } from 'react';
import { Power, ShieldAlert } from 'lucide-react';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { androidPermissionsService } from '@services/androidPermissionsService';
import { locationService } from '@services/locationService';
import { getDriverToken } from '@api/client';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function OnlineSwitch({ compact = false }) {
  const { driver, toggleOnline } = useDriverAuth();
  const { showToast } = useNetworkStatus();
  const { navigate } = useNavigation();
  const [busy, setBusy] = useState(false);

  const isApproved = driver?.kyc_status === 'APPROVED';
  const isOnline = Boolean(driver?.is_online);

  const handleToggle = async () => {
    if (!isApproved) {
      showToast('Admin approval required before going online.', 'error');
      navigate(SCREENS.ADMIN_APPROVAL_STATUS);
      return;
    }
    setBusy(true);
    try {
      let locationPayload = null;
      if (!isOnline) {
        try {
          await androidPermissionsService.requestLocationPermission();
          await androidPermissionsService.requestNotificationPermission().catch(() => null);
          const pos = await locationService.getCurrentPosition();
          if (!pos || !Number.isFinite(Number(pos.lat)) || !Number.isFinite(Number(pos.lng))) {
            throw new Error('Unable to get your current location. Please try again.');
          }
          locationPayload = {
            lat: Number(pos.lat),
            lng: Number(pos.lng),
            accuracy: Number(pos.accuracy || 0),
            timestamp: Date.now(),
          };
        } catch (locErr) {
          showToast(
            locErr?.message || 'Location is required to receive delivery orders. Please turn on your device location.',
            'error'
          );
          setBusy(false);
          return;
        }
      }

      const res = await toggleOnline(!isOnline, locationPayload);
      if (!isOnline) {
        await androidPermissionsService
          .startLocationService({
            driverId: driver?.id || 0,
            authToken: getDriverToken(),
            apiBaseUrl: `${window.location.origin}/api`,
          })
          .catch(() => null);
      } else {
        await androidPermissionsService.stopLocationService().catch(() => null);
      }
      showToast(res.message, !isOnline ? 'success' : 'info');
    } catch (err) {
      showToast(err.message || 'Unable to update availability.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={handleToggle}
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-extrabold transition shadow-sm active:scale-95 ${
          !isApproved
            ? 'bg-amber-50 text-amber-800 border border-amber-200'
            : isOnline
            ? 'bg-emerald-600 text-white shadow-emerald-600/30'
            : 'bg-neutral-200 text-neutral-700'
        }`}
      >
        <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-white animate-pulse' : 'bg-neutral-500'}`} />
        {busy ? 'Updating...' : !isApproved ? 'KYC Pending' : isOnline ? 'ONLINE' : 'OFFLINE'}
      </button>
    );
  }

  return (
    <div
      className={`rounded-3xl p-4 border shadow-xs transition ${
        isOnline
          ? 'bg-emerald-50 border-emerald-200'
          : !isApproved
          ? 'bg-amber-50 border-amber-200'
          : 'bg-white border-neutral-200'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              isOnline
                ? 'bg-emerald-600 text-white'
                : !isApproved
                ? 'bg-amber-500 text-white'
                : 'bg-neutral-100 text-neutral-600'
            }`}
          >
            {isApproved ? <Power className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm text-[#171717]">
              {!isApproved
                ? 'Approval Required'
                : isOnline
                ? 'You are Online & Receiving Orders'
                : 'You are Offline'}
            </h3>
            <p className="text-xs text-neutral-500">
              {!isApproved
                ? 'Complete KYC & await admin approval to go online'
                : isOnline
                ? 'Live GPS active • Nearby orders will ring automatically'
                : 'Switch online to start accepting delivery requests'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleToggle}
          aria-label="Toggle Online Status"
          className={`w-14 h-8 rounded-full p-1 transition flex items-center shrink-0 ${
            isOnline ? 'bg-emerald-600 justify-end' : 'bg-neutral-300 justify-start'
          }`}
        >
          <span className="w-6 h-6 rounded-full bg-white shadow-md" />
        </button>
      </div>
    </div>
  );
}

