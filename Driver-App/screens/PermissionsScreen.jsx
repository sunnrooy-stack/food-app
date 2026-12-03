import React, { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  Navigation,
  Bell,
  Camera,
  BatteryCharging,
  Radio,
  ShieldCheck,
  RefreshCw,
  Settings,
  AlertCircle,
} from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import { androidPermissionsService } from '@services/androidPermissionsService';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { useNetworkStatus } from '@hooks/useNetworkStatus';

function badgeStyle(state) {
  if (state === 'ALLOWED' || state === 'ACTIVE' || state === 'UNRESTRICTED') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (state === 'NOT_REQUIRED' || state === 'INACTIVE') {
    return 'bg-neutral-100 text-neutral-600 border-neutral-200';
  }
  if (state === 'PROMPT' || state === 'NOT_SUPPORTED_WEB' || state === 'WEB_FOREGROUND_ONLY' || state === 'RESTRICTED') {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  return 'bg-red-50 text-[#B71C1C] border-red-200';
}

function readableState(key, val) {
  if (key === 'batteryRestrictions') {
    if (val === 'UNRESTRICTED') return 'Unrestricted';
    if (val === 'RESTRICTED') return 'Restricted';
    return 'Browser Mode';
  }
  if (key === 'backgroundTracking') {
    return val === 'ACTIVE' ? 'Active' : 'Inactive';
  }
  if (val === 'ALLOWED') return 'Allowed';
  if (val === 'NOT_REQUIRED') return 'Not Required';
  if (val === 'WEB_FOREGROUND_ONLY') return 'Web (Foreground Only)';
  if (val === 'PROMPT') return 'Not Asked Yet';
  if (val === 'NOT_SUPPORTED_WEB') return 'Android Only';
  return 'Denied';
}

export default function PermissionsScreen() {
  const { driver } = useDriverAuth();
  const { activeOrder } = useOrderRequests();
  const { showToast } = useNetworkStatus();

  const [status, setStatus] = useState(null);
  const [busyKey, setBusyKey] = useState('');

  const isNative = androidPermissionsService.isNativeAndroid();

  const loadStatus = useCallback(async () => {
    const res = await androidPermissionsService.getPermissionStatus({
      driverOnline: Boolean(driver?.is_online),
      hasActiveOrder: Boolean(activeOrder),
    });
    setStatus(res);
  }, [driver?.is_online, activeOrder]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleAction = async (key, fn) => {
    setBusyKey(key);
    try {
      const next = await fn();
      if (next && typeof next === 'object' && 'location' in next) {
        setStatus(next);
      } else {
        await loadStatus();
      }
      showToast('Permission state refreshed.', 'success');
    } catch (err) {
      showToast(err.message || 'Action requires device settings.', 'info');
      await loadStatus();
    } finally {
      setBusyKey('');
    }
  };

  const rows = [
    {
      key: 'location',
      icon: MapPin,
      title: 'Location (Precise GPS)',
      state: status?.location || 'PROMPT',
      explanation: 'Required to match nearby restaurants, show turn-by-turn routes, and share genuine GPS while online.',
      onAllow: () => androidPermissionsService.requestLocationPermission(),
    },
    {
      key: 'backgroundLocation',
      icon: Navigation,
      title: 'Background Location (Always Allow)',
      state: status?.backgroundLocation || 'NOT_REQUIRED',
      explanation: 'Only needed when Online or actively delivering while minimized/screen locked. Stops automatically when Offline.',
      onAllow: () => androidPermissionsService.requestBackgroundLocationPermission(),
    },
    {
      key: 'notifications',
      icon: Bell,
      title: 'Notifications (Android 13+)',
      state: status?.notifications || 'PROMPT',
      explanation: 'Alerts you for new delivery requests, assignments, customer updates, cancellations, earnings, and admin notices.',
      onAllow: () => androidPermissionsService.requestNotificationPermission(),
    },
    {
      key: 'camera',
      icon: Camera,
      title: 'Camera Access',
      state: status?.camera || 'PROMPT',
      explanation: 'Used only when capturing your Driving Licence, Bike RC, or Profile photo. Never used for Aadhaar or PAN.',
      onAllow: () => androidPermissionsService.requestCameraPermission(),
    },
    {
      key: 'backgroundTracking',
      icon: Radio,
      title: 'Background Tracking Service',
      state: status?.backgroundTracking || 'INACTIVE',
      explanation: 'Disclosed Android foregroundServiceType="location" notification active only during Online shifts or deliveries.',
      onAllow: null,
    },
    {
      key: 'batteryRestrictions',
      icon: BatteryCharging,
      title: 'Battery Restrictions',
      state: status?.batteryRestrictions || 'NOT_SUPPORTED_WEB',
      explanation: 'If Restricted on Xiaomi, Samsung, OnePlus, Vivo, or Android, open Battery Settings and choose Unrestricted for reliable active deliveries.',
      onAllow: () => androidPermissionsService.openBatterySettings(),
      allowLabel: 'Battery Settings',
    },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader
        title="Permissions & Service"
        subtitle="Transparent delivery access controls"
        rightAction={
          <button
            type="button"
            onClick={loadStatus}
            aria-label="Retry permission checks"
            className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-700"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        }
      />

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl crimson-gradient text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-sm text-[#171717]">
                {isNative ? `Android Device (${status?.manufacturer || 'Native'})` : 'Web Browser Runtime'}
              </h2>
              <p className="text-[11px] text-neutral-500">
                {isNative
                  ? 'Displaying genuine Android OS runtime permission states.'
                  : 'Running in browser. Browser permissions are live; Android OS services require the native APK.'}
              </p>
            </div>
          </div>

          {!isNative && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-start gap-2 text-[11px] text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Native Android Foreground Service, WorkManager, and SMS Retriever run inside the packaged APK (`Driver-App/android`). Browser checks do not fake Android statuses.
              </span>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {rows.map((row) => {
            const Icon = row.icon;
            const busy = busyKey === row.key;
            return (
              <div key={row.key} className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-display font-bold text-sm text-[#171717] truncate">{row.title}</h3>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border shrink-0 ${badgeStyle(row.state)}`}>
                    {readableState(row.key, row.state)}
                  </span>
                </div>

                <p className="text-xs text-neutral-500 leading-relaxed">{row.explanation}</p>

                <div className="flex flex-wrap gap-2 pt-1">
                  {row.onAllow && row.state !== 'ALLOWED' && row.state !== 'UNRESTRICTED' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAction(row.key, row.onAllow)}
                      className="px-3.5 py-2 rounded-xl crimson-gradient text-white text-xs font-bold disabled:opacity-50"
                    >
                      {busy ? 'Checking...' : row.allowLabel || 'Allow Permission'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={loadStatus}
                    className="px-3.5 py-2 rounded-xl bg-neutral-100 text-[#171717] text-xs font-bold inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(`${row.key}_settings`, () => androidPermissionsService.openAppSettings())}
                    className="px-3.5 py-2 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Settings className="w-3 h-3" /> Open Settings
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

