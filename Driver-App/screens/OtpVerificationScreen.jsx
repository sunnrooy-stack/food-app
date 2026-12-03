import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, RotateCcw } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { androidPermissionsService } from '@services/androidPermissionsService';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function OtpVerificationScreen() {
  const { params, resetTo } = useNavigation();
  const { verifyOtp, sendOtp } = useDriverAuth();
  const { showToast } = useNetworkStatus();

  const phone = params.phone || '';
  const registrationData = params.registrationData || {};
  const [devOtp, setDevOtp] = useState(params.devOtp || '');
  const [digits, setDigits] = useState(['', '', '', '']);
  const [countdown, setCountdown] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const refs = useRef([]);

  useEffect(() => {
    refs.current[0]?.focus();
    androidPermissionsService
      .startSmsConsent()
      .then((res) => {
        if (res?.supported && res.otp) {
          const arr = String(res.otp).replace(/\D/g, '').slice(0, 4).split('');
          if (arr.length === 4) {
            setDigits(arr);
            showToast('OTP auto-detected via Google SMS User Consent', 'success');
          }
        }
      })
      .catch(() => null);
  }, [showToast]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleChange = (idx, val) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[idx] = '';
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      const arr = clean.slice(0, 4).split('');
      const next = ['', '', '', ''];
      arr.forEach((ch, i) => (next[i] = ch));
      setDigits(next);
      refs.current[Math.min(3, arr.length - 1)]?.focus();
      return;
    }
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (idx < 3) refs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  const otpValue = digits.join('');

  const handleVerify = async (e) => {
    e?.preventDefault();
    if (otpValue.length !== 4) {
      setError('Please enter the 4-digit OTP.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await verifyOtp({ phone, otp: otpValue, ...registrationData });
      showToast(res.message || 'Verified!', 'success');
      if (res.driver.kyc_status === 'APPROVED') {
        resetTo(SCREENS.HOME_DASHBOARD);
      } else if (res.isNew) {
        resetTo(SCREENS.PROFILE_SETUP);
      } else if (res.driver.kyc_status === 'PENDING' || res.driver.kyc_status === 'REJECTED') {
        resetTo(SCREENS.ADMIN_APPROVAL_STATUS);
      } else {
        resetTo(SCREENS.KYC_VERIFICATION);
      }
    } catch (err) {
      setError(err.message || 'Invalid OTP.');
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
      refs.current[0]?.focus();
      showToast('New OTP sent!', 'info');
    } catch (err) {
      setError(err.message || 'Could not resend OTP');
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <MobileHeader title="OTP Verification" />

      <div className="px-6 pt-8 flex-1">
        <div className="w-14 h-14 rounded-2xl crimson-gradient-soft text-[#E53935] flex items-center justify-center mb-5">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h2 className="font-display font-extrabold text-2xl text-[#171717]">Enter 4-Digit Code</h2>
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
                ref={(el) => (refs.current[idx] = el)}
                type="tel"
                inputMode="numeric"
                maxLength={4}
                value={d}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="h-14 text-center text-2xl font-extrabold rounded-2xl border-2 border-neutral-200 focus:border-[#E53935] bg-neutral-50/70 focus:bg-white focus:outline-none"
              />
            ))}
          </div>

          {error && (
            <p className="text-xs font-semibold text-[#B71C1C] bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between text-sm">
            <span className="text-neutral-500">Didn&apos;t get the OTP?</span>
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
            className="w-full crimson-gradient text-white font-bold text-base py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Verify & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}

