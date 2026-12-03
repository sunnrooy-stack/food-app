import React, { useState } from 'react';
import { Phone, ArrowRight, ShieldCheck } from 'lucide-react';
import BrandLogo from '@components/BrandLogo';
import { useAuth } from '@frontend/context/AuthContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function LoginScreen() {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { sendOtp } = useAuth();
  const { showToast } = useNetwork();
  const { navigate, resetTo } = useNavigation();

  const cleanDigits = phone.replace(/\D/g, '').slice(0, 10);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (cleanDigits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      const res = await sendOtp(cleanDigits);
      showToast(res.message || `OTP sent to +91 ${cleanDigits}`, 'success');
      navigate(SCREENS.OTP, { phone: cleanDigits, devOtp: res.devOtp || '' });
    } catch (err) {
      setError(err.message || 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between">
      <div>
        <div className="crimson-gradient text-white px-6 pt-12 pb-14 rounded-b-[36px] shadow-xl shadow-[#E53935]/20 relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10" />
          <div className="flex items-center justify-between mb-8">
            <BrandLogo size="md" light />
            <button
              type="button"
              onClick={() => resetTo(SCREENS.HOME)}
              className="text-xs font-bold bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full transition"
            >
              Browse Guest
            </button>
          </div>
          <h1 className="font-display font-extrabold text-2xl leading-snug">
            Hungry? Let&apos;s get you signed in.
          </h1>
          <p className="text-red-100 text-sm mt-1.5">
            Enter your mobile number for instant OTP login.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pt-8 space-y-5">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-2">
              Mobile Number
            </label>
            <div className="flex items-center gap-2.5 border-2 border-neutral-200 focus-within:border-[#E53935] rounded-2xl px-4 py-3.5 bg-neutral-50/60 transition">
              <div className="flex items-center gap-1.5 pr-3 border-r border-neutral-200 text-sm font-bold text-[#171717]">
                <span>+91</span>
              </div>
              <input
                type="tel"
                inputMode="numeric"
                placeholder="98765 43210"
                value={cleanDigits}
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 bg-transparent text-base font-semibold tracking-wide text-[#171717] placeholder:text-neutral-400 focus:outline-none"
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
            disabled={loading || cleanDigits.length !== 10}
            className="w-full crimson-gradient text-white font-bold text-base py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition"
          >
            {loading ? 'Sending OTP...' : 'Send Verification OTP'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>

      <div className="px-6 py-6 text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500">
          <ShieldCheck className="w-4 h-4 text-[#E53935]" />
          Your number is used only for order updates &amp; security.
        </div>
      </div>
    </div>
  );
}
