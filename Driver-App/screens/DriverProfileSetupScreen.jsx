import React, { useState } from 'react';
import { User, Mail, MapPin, ArrowRight } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import { driverApi } from '@api/driverApi';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { SCREENS } from '@utils/constants';
import { isValidEmail } from '@utils/validators';
import { useNavigation } from '@navigation/NavigationContext';

export default function DriverProfileSetupScreen() {
  const { driver, setDriver } = useDriverAuth();
  const { showToast } = useNetworkStatus();
  const { navigate } = useNavigation();

  const [fullName, setFullName] = useState(driver?.full_name || '');
  const [email, setEmail] = useState(driver?.email || '');
  const [city, setCity] = useState(driver?.city || 'Bengaluru');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast('Please enter your full name', 'error');
      return;
    }
    if (!isValidEmail(email)) {
      showToast('Please enter a valid email address', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await driverApi.updateProfile({ full_name: fullName, email, city });
      setDriver(res.driver);
      showToast('Profile saved! Let’s complete your KYC.', 'success');
      navigate(SCREENS.KYC_VERIFICATION);
    } catch (err) {
      showToast(err.message || 'Could not save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <MobileHeader title="Partner Profile Setup" subtitle="Step 1 of 3 • Personal Details" />

      <form onSubmit={handleSave} className="p-6 space-y-5 flex-1">
        <div className="bg-red-50/50 border border-red-100 rounded-3xl p-4 flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl crimson-gradient text-white flex items-center justify-center font-display font-extrabold text-xl">
            {fullName?.[0]?.toUpperCase() || 'D'}
          </div>
          <div>
            <h2 className="font-display font-bold text-sm text-[#171717]">Welcome Partner!</h2>
            <p className="text-xs text-neutral-500">Phone: +91 {driver?.phone}</p>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1.5">
            Full Name (As per ID) *
          </label>
          <div className="flex items-center gap-2.5 border-2 border-neutral-200 focus-within:border-[#E53935] rounded-2xl px-3.5 py-3">
            <User className="w-4 h-4 text-[#E53935]" />
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter full name"
              className="flex-1 text-sm font-semibold focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1.5">
            Email Address (For payout statements)
          </label>
          <div className="flex items-center gap-2.5 border-2 border-neutral-200 focus-within:border-[#E53935] rounded-2xl px-3.5 py-3">
            <Mail className="w-4 h-4 text-[#E53935]" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="partner@email.com"
              className="flex-1 text-sm font-semibold focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1.5">
            Delivery Zone / City
          </label>
          <div className="flex items-center gap-2.5 border-2 border-neutral-200 focus-within:border-[#E53935] rounded-2xl px-3.5 py-3">
            <MapPin className="w-4 h-4 text-[#E53935]" />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="flex-1 text-sm font-semibold focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save & Proceed to KYC'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

