import React, { useState } from 'react';
import { Phone, User, MapPin, Bike, ArrowRight } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { SCREENS } from '@utils/constants';
import { cleanPhone, isValidPhone } from '@utils/validators';
import { useNavigation } from '@navigation/NavigationContext';

export default function DriverRegistrationScreen() {
  const { sendOtp } = useDriverAuth();
  const { showToast } = useNetworkStatus();
  const { navigate } = useNavigation();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [vehicleType, setVehicleType] = useState('Two-Wheeler');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const digits = cleanPhone(phone);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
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
        registrationData: {
          full_name: fullName.trim(),
          city,
          vehicle_type: vehicleType,
        },
      });
    } catch (err) {
      setError(err.message || 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <MobileHeader title="Partner Registration" subtitle="Join CrimsonBite Delivery Fleet" />

      <form onSubmit={handleRegister} className="p-6 space-y-5 flex-1">
        <div>
          <h2 className="font-display font-extrabold text-xl text-[#171717]">
            Create Your Partner Account
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            Register with your mobile number &amp; OTP to begin KYC verification.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider block mb-1.5">Full Name *</label>
            <div className="flex items-center gap-2.5 border-2 border-neutral-200 focus-within:border-[#E53935] rounded-2xl px-3.5 py-3 bg-neutral-50/50">
              <User className="w-4 h-4 text-[#E53935]" />
              <input
                type="text"
                required
                placeholder="Full name as per ID"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="flex-1 bg-transparent text-sm font-medium focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider block mb-1.5">Mobile Number *</label>
            <div className="flex items-center gap-2.5 border-2 border-neutral-200 focus-within:border-[#E53935] rounded-2xl px-3.5 py-3 bg-neutral-50/50">
              <span className="text-sm font-bold text-[#171717] pr-2 border-r border-neutral-200">+91</span>
              <input
                type="tel"
                inputMode="numeric"
                required
                placeholder="98765 43210"
                value={digits}
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 bg-transparent text-sm font-semibold focus:outline-none"
              />
              <Phone className="w-4 h-4 text-neutral-400" />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider block mb-1.5">Operating City</label>
            <div className="flex items-center gap-2.5 border-2 border-neutral-200 rounded-2xl px-3.5 py-3 bg-neutral-50/50">
              <MapPin className="w-4 h-4 text-[#E53935]" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="flex-1 bg-transparent text-sm font-semibold focus:outline-none"
              >
                <option value="Bengaluru">Bengaluru</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi NCR">Delhi NCR</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Pune">Pune</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral-500 uppercase tracking-wider block mb-1.5">Vehicle Type</label>
            <div className="grid grid-cols-3 gap-2">
              {['Two-Wheeler', 'EV Scooter', 'Bicycle'].map((vt) => (
                <button
                  key={vt}
                  type="button"
                  onClick={() => setVehicleType(vt)}
                  className={`py-2.5 px-2 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                    vehicleType === vt
                      ? 'crimson-gradient text-white border-transparent shadow-sm'
                      : 'bg-neutral-50 text-neutral-700 border-neutral-200'
                  }`}
                >
                  <Bike className="w-4 h-4" />
                  {vt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <p className="text-xs font-semibold text-[#B71C1C] bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? 'Sending OTP...' : 'Continue with OTP'}
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => navigate(SCREENS.MOBILE_LOGIN)}
            className="text-xs font-bold text-[#E53935]"
          >
            Already have a Partner Account? Sign In →
          </button>
        </div>
      </form>
    </div>
  );
}
