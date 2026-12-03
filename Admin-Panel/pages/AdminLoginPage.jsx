import React, { useState } from 'react';
import { Lock, Mail, ShieldCheck, ArrowRight, KeyRound } from 'lucide-react';
import adminLogo from '@assets/admin-logo.svg';
import { adminApi } from '@api/adminApi';
import { useAdminAuth } from '@hooks/useAdminAuth';
import { useToast } from '@hooks/useToast';

export default function AdminLoginPage() {
  const { completeLogin } = useAdminAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState('LOGIN'); // LOGIN | OTP | FORGOT | RESET
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminApi.login(email, password);
      if (res?.otpRequired) {
        setMode('OTP');
        showToast('Security OTP sent to your registered phone!', 'info');
      } else if (res?.token && res?.admin) {
        onSuccess(res);
      } else {
        showToast('Unexpected server response. Please try again.', 'error');
      }
        completeLogin(res.token, res.admin);
        showToast(
          res.otpStatus === 'NOT CONFIGURED'
            ? `Signed in (${res.admin.name}). SMS OTP integration: NOT CONFIGURED.`
            : `Welcome back, ${res.admin.name}`,
          'success'
        );
      }
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminApi.verifyOtp(email, otp);
      completeLogin(res.token, res.admin);
      showToast(`Welcome back, ${res.admin.name}`, 'success');
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminApi.forgotPassword(email);
      setMode('RESET');
      showToast('Password reset OTP sent', 'info');
    } catch (err) {
      setError(err.message || 'Account not found');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminApi.resetPassword({ email, otp, newPassword });
      showToast('Password updated! Please sign in.', 'success');
      setMode('LOGIN');
      setOtp('');
      setNewPassword('');
    } catch (err) {
      setError(err.message || 'Could not reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F8] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-neutral-200/70 overflow-hidden">
        <div className="crimson-gradient text-white p-7">
          <div className="flex items-center gap-3 mb-4">
            <img src={adminLogo} alt="CrimsonAdmin" className="w-11 h-11 rounded-2xl bg-white p-1" />
            <div>
              <h1 className="font-display font-extrabold text-xl">CrimsonBite Admin</h1>
              <p className="text-xs text-red-100">Enterprise Operations Control Center</p>
            </div>
          </div>
          <p className="text-xs text-red-100 leading-relaxed">
            Role-based access control with mandatory OTP security verification.
          </p>
        </div>

        <div className="p-7 space-y-5">
          {mode === 'LOGIN' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1.5">
                  Admin Email
                </label>
                <div className="flex items-center gap-2.5 border border-neutral-200 focus-within:border-[#E53935] rounded-xl px-3.5 py-2.5">
                  <Mail className="w-4 h-4 text-[#E53935]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="udyo@gmail.com"
                    className="flex-1 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1.5">
                  Password
                </label>
                <div className="flex items-center gap-2.5 border border-neutral-200 focus-within:border-[#E53935] rounded-xl px-3.5 py-2.5">
                  <Lock className="w-4 h-4 text-[#E53935]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="flex-1 text-sm focus:outline-none"
                  />
                </div>
              </div>

              {error && <p className="text-xs font-semibold text-[#B71C1C] bg-red-50 p-2.5 rounded-xl">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full crimson-gradient text-white font-bold text-sm py-3.5 rounded-xl shadow-lg shadow-[#E53935]/25 flex items-center justify-center gap-2"
              >
                {loading ? 'Authenticating...' : 'Sign In'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('FORGOT');
                }}
                className="w-full text-xs font-bold text-neutral-500 hover:text-[#E53935]"
              >
                Forgot Password?
              </button>
            </form>
          )}

          {mode === 'OTP' && (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-[#E53935] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base text-[#171717]">Security OTP</h2>
                  <p className="text-xs text-neutral-500">Sent for {email}</p>
                </div>
              </div>

              <input
                type="tel"
                maxLength={4}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="Enter 4-digit OTP"
                className="w-full text-center text-2xl font-mono font-extrabold tracking-widest border-2 border-neutral-200 focus:border-[#E53935] rounded-xl py-3 focus:outline-none"
                autoFocus
              />

              {error && <p className="text-xs font-semibold text-[#B71C1C] bg-red-50 p-2.5 rounded-xl">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full crimson-gradient text-white font-bold text-sm py-3.5 rounded-xl shadow-lg shadow-[#E53935]/25"
              >
                {loading ? 'Verifying...' : 'Verify & Enter Control Center'}
              </button>

              <button
                type="button"
                onClick={() => setMode('LOGIN')}
                className="w-full text-xs font-bold text-neutral-500"
              >
                ← Back to Login
              </button>
            </form>
          )}

          {mode === 'FORGOT' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <h2 className="font-display font-bold text-base text-[#171717]">Reset Admin Password</h2>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter admin email"
                className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#E53935]"
              />
              {error && <p className="text-xs font-semibold text-[#B71C1C] bg-red-50 p-2.5 rounded-xl">{error}</p>}
              <button type="submit" disabled={loading} className="w-full crimson-gradient text-white font-bold text-sm py-3 rounded-xl">
                Send Reset OTP
              </button>
              <button type="button" onClick={() => setMode('LOGIN')} className="w-full text-xs font-bold text-neutral-500">
                ← Back
              </button>
            </form>
          )}

          {mode === 'RESET' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#E53935]" />
                <h2 className="font-display font-bold text-base text-[#171717]">Enter OTP & New Password</h2>
              </div>
              <input
                type="tel"
                maxLength={4}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="4-digit OTP"
                className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 chars)"
                className="w-full text-sm border border-neutral-200 rounded-xl px-3.5 py-2.5"
              />
              {error && <p className="text-xs font-semibold text-[#B71C1C] bg-red-50 p-2.5 rounded-xl">{error}</p>}
              <button type="submit" disabled={loading} className="w-full crimson-gradient text-white font-bold text-sm py-3 rounded-xl">
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

