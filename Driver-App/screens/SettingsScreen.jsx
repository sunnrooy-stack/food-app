import React, { useState, useEffect } from 'react';
import { Bell, Volume2, Navigation, Globe, ShieldCheck, ChevronRight } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import { driverApi } from '@api/driverApi';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function SettingsScreen() {
  const { settings, setSettings } = useDriverAuth();
  const { showToast } = useNetworkStatus();
  const { navigate } = useNavigation();
  const [form, setForm] = useState({
    push_alerts: settings?.push_alerts ?? true,
    sound_alerts: settings?.sound_alerts ?? true,
    auto_nav_app: settings?.auto_nav_app || 'Google Maps',
    language: settings?.language || 'English',
  });

  useEffect(() => {
    driverApi
      .getSettings()
      .then((res) => {
        if (res.settings) {
          setSettings(res.settings);
          setForm(res.settings);
        }
      })
      .catch(() => {});
  }, []);

  const updateField = async (patch) => {
    const next = { ...form, ...patch };
    setForm(next);
    try {
      const res = await driverApi.updateSettings(next);
      setSettings(res.settings);
      showToast('Settings saved', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update settings', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader title="Partner Settings" subtitle="Alerts, maps & preferences" />

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-3xl border border-neutral-100 divide-y divide-neutral-100 overflow-hidden">
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-bold text-sm text-[#171717]">Push Order Alerts</p>
                <p className="text-xs text-neutral-500">Receive real-time delivery popups</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateField({ push_alerts: !form.push_alerts })}
              className={`w-12 h-7 rounded-full p-1 transition flex items-center ${
                form.push_alerts ? 'crimson-gradient justify-end' : 'bg-neutral-300 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>

          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center">
                <Volume2 className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-bold text-sm text-[#171717]">Ringtone Alert Sound</p>
                <p className="text-xs text-neutral-500">Play sound on incoming requests</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateField({ sound_alerts: !form.sound_alerts })}
              className={`w-12 h-7 rounded-full p-1 transition flex items-center ${
                form.sound_alerts ? 'crimson-gradient justify-end' : 'bg-neutral-300 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center">
                <Navigation className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-bold text-sm text-[#171717]">Navigation App</p>
                <p className="text-xs text-neutral-500">Default turn-by-turn provider</p>
              </div>
            </div>
            <select
              value={form.auto_nav_app}
              onChange={(e) => updateField({ auto_nav_app: e.target.value })}
              className="text-xs font-bold bg-neutral-100 rounded-xl px-3 py-2 focus:outline-none"
            >
              <option value="Google Maps">Google Maps</option>
              <option value="In-App Map">In-App Map</option>
            </select>
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-bold text-sm text-[#171717]">Language</p>
                <p className="text-xs text-neutral-500">Preferred app language</p>
              </div>
            </div>
            <select
              value={form.language}
              onChange={(e) => updateField({ language: e.target.value })}
              className="text-xs font-bold bg-neutral-100 rounded-xl px-3 py-2 focus:outline-none"
            >
              <option value="English">English</option>
              <option value="Hindi">हिन्दी (Hindi)</option>
              <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(SCREENS.PERMISSIONS)}
          className="w-full bg-white rounded-3xl p-4 border border-neutral-100 flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-[#171717]">Permissions &amp; Background Service</p>
              <p className="text-xs text-neutral-500">Location, notifications, camera &amp; battery optimization</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </button>
      </div>
    </div>
  );
}

