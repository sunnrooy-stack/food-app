import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, RotateCcw } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import { useAuth } from '@frontend/context/AuthContext';
import { useLocation } from '@frontend/context/LocationContext';
import { useCart } from '@frontend/context/CartContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function OtpVerificationScreen() {
  const { params, resetTo } = useNavigation();
  const { verifyOtp, sendOtp } = useAuth();
  const { refreshAddresses } = useLocation();
  const { refreshCart, refreshActiveOrderAndNotifs } = useCart();
  const { showToast } = useNetwork();

  const phone = params.phone || '';
  const [devOtp, setDevOtp] = useState(params.devOtp || '');
  const [digits, setDigits] = useState(['', '', '', '']);
  const [countdown, setCountdown] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRefs = useRef([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleChange = (index, val) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      // Handle paste
      const pasted = clean.slice(0, 4).split('');
      const next = ['', '', '', ''];
      pasted.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setDigits(next);
      inputRefs.current[Math.min(3, pasted.length - 1)]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const otpValue = digits.join('');

  const handleVerify = async (e) => {
    e?.preventDefault();
    if (otpValue.length !== 4) {
      setError('Please enter all 4 digits.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await verifyOtp(phone, otpValue);
      await Promise.all([refreshAddresses(), refreshCart(), refreshActiveOrderAndNotifs()]);
      showToast('Welcome to CrimsonBite!', 'success');
      const locationDone = localStorage.getItem('cb_location_configured') === 'true';
      resetTo(locationDone ? SCREENS.HOME : SCREENS.LOCATION_PERMISSION);
    } catch (err) {
      setError(err.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    setError('');
    try {
      const res = await sendOtp(phone);
      setDevOtp(res.devOtp || '');
      setCountdown(30);
      setDigits(['', '', '', '']);
      inputRefs.current[0]?.focus();
      showToast('New OTP sent!', 'info');
    } catch (err) {
      setError(err.message || 'Could not resend OTP');
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <MobileHeader title="Verify Mobile Number" />

      <div className="px-6 pt-8 flex-1 flex flex-col">
        <div className="w-14 h-14 rounded-2xl crimson-gradient-soft text-[#E53935] flex items-center justify-center mb-5">
          <ShieldCheck className="w-7 h-7" />
        </div>

        <h2 className="font-display font-extrabold text-2xl text-[#171717]">
          Enter the 4-digit OTP
        </h2>
        <p className="text-sm text-neutral-500 mt-1.5">
          Sent via SMS to <span className="font-bold text-[#171717]">+91 {phone}</span>
        </p>

        {devOtp && (
          <div className="mt-4 px-3.5 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs">
            <span className="text-amber-900 font-medium">
              Bypass OTP (SMS NOT CONFIGURED): <strong className="font-mono text-sm">{devOtp}</strong>
            </span>
            <button
              type="button"
              onClick={() => setDigits(devOtp.split('').slice(0, 4))}
              className="font-bold text-[#E53935] underline shrink-0"
            >
              Auto-fill
            </button>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-8 space-y-6">
          <div className="grid grid-cols-4 gap-3.5 max-w-xs">
            {digits.map((d, idx) => (
              <input
                key={idx}
                ref={(el) => (inputRefs.current[idx] = el)}
                type="tel"
                inputMode="numeric"
                maxLength={4}
                value={d}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="h-14 text-center text-2xl font-extrabold rounded-2xl border-2 border-neutral-200 focus:border-[#E53935] bg-neutral-50/70 focus:bg-white focus:outline-none transition"
              />
            ))}
          </div>

          {error && (
            <p className="text-xs font-semibold text-[#B71C1C] bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between text-sm">
            <span className="text-neutral-500">Didn&apos;t receive the code?</span>
            <button
              type="button"
              disabled={countdown > 0}
              onClick={handleResend}
              className={`inline-flex items-center gap-1.5 font-bold ${
                countdown > 0 ? 'text-neutral-400' : 'text-[#E53935]'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || otpValue.length !== 4}
            className="w-full crimson-gradient text-white font-bold text-base py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 disabled:opacity-50 active:scale-[0.98] transition"
          >
            {loading ? 'Verifying...' : 'Verify & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}

