import React, { useState } from 'react';
import { Phone, ArrowRight, ShieldCheck } from 'lucide-react';
import BrandLogo from '@components/BrandLogo';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { SCREENS } from '@utils/constants';
import { cleanPhone, isValidPhone } from '@utils/validators';
import { useNavigation } from '@navigation/NavigationContext';

export default function MobileLoginScreen() {
  const { sendOtp } = useDriverAuth();
  const { showToast } = useNetworkStatus();
  const { navigate } = useNavigation();

  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const digits = cleanPhone(phone);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isValidPhone(digits)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setLoading(true);
    try {
      const res = await sendOtp(digits);
      showToast(res.message || `OTP sent to +91 ${digits}`, 'success');
      navigate(SCREENS.OTP_VERIFICATION, {
        phone: digits,
        devOtp: res.devOtp || '',
      });
    } catch (err) {
      setError(err.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between">
      <div>
        <div className="crimson-gradient text-white px-6 pt-12 pb-14 rounded-b-[36px] shadow-xl shadow-[#E53935]/20 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/10" />
          <div className="flex items-center justify-between mb-8">
            <BrandLogo size="md" light />
          </div>
          <h1 className="font-display font-extrabold text-2xl leading-snug">
            Partner Sign In
          </h1>
          <p className="text-red-100 text-sm mt-1.5">
            Login with your mobile number &amp; OTP to go online.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pt-8 space-y-5">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-2">
              Partner Mobile Number
            </label>
            <div className="flex items-center gap-2.5 border-2 border-neutral-200 focus-within:border-[#E53935] rounded-2xl px-4 py-3.5 bg-neutral-50/60">
              <span className="text-sm font-bold text-[#171717] pr-3 border-r border-neutral-200">
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                placeholder="98765 43210"
                value={digits}
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 bg-transparent text-base font-semibold tracking-wide focus:outline-none"
                autoFocus
              />
              <Phone className="w-4 h-4 text-neutral-400" />
            </div>
          </div>

          {error && (
            <div className="text-xs font-semibold text-[#B71C1C] bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || digits.length !== 10}
            className="w-full crimson-gradient text-white font-bold text-base py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition"
          >
            {loading ? 'Sending OTP...' : 'Get Verification OTP'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>

      <div className="px-6 py-6 text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500">
          <ShieldCheck className="w-4 h-4 text-[#E53935]" />
          Authenticated against real MongoDB driver records.
        </div>
      </div>
    </div>
  );
}
