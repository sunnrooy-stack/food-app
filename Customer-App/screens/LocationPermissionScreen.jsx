import React, { useState } from 'react';
import { MapPin, Navigation, CheckCircle2, ArrowRight } from 'lucide-react';
import { useLocation } from '@frontend/context/LocationContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

const POPULAR_AREAS = [
  { label: 'Indiranagar', full_address: '100 Feet Road, Indiranagar, Bengaluru', city: 'Bengaluru', pincode: '560038', lat: 12.9784, lng: 77.6408 },
  { label: 'Koramangala', full_address: '80 Feet Road, Koramangala 4th Block, Bengaluru', city: 'Bengaluru', pincode: '560034', lat: 12.9352, lng: 77.6245 },
  { label: 'MG Road', full_address: 'Church Street, MG Road, Bengaluru', city: 'Bengaluru', pincode: '560001', lat: 12.9756, lng: 77.6066 },
  { label: 'Jayanagar', full_address: '4th Block Shopping Complex, Jayanagar, Bengaluru', city: 'Bengaluru', pincode: '560011', lat: 12.9299, lng: 77.5838 },
];

export default function LocationPermissionScreen() {
  const { requestGpsLocation, selectAddress, addresses, selectedAddress } = useLocation();
  const { showToast } = useNetwork();
  const { resetTo, navigate } = useNavigation();
  const [detecting, setDetecting] = useState(false);

  const handleEnableGps = async () => {
    setDetecting(true);
    try {
      await requestGpsLocation();
      showToast('Location detected!', 'success');
      resetTo(SCREENS.HOME);
    } catch (err) {
      showToast(err.message || 'Select an area below to continue', 'info');
    } finally {
      setDetecting(false);
    }
  };

  const handlePickArea = (area) => {
    selectAddress(area);
    showToast(`Delivering to ${area.label}`, 'success');
    resetTo(SCREENS.HOME);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between px-6 py-10">
      <div className="text-center pt-4">
        <div className="relative mx-auto w-28 h-28 flex items-center justify-center mb-6">
          <span className="absolute inset-0 rounded-full bg-[#E53935]/15 animate-pulse-ring" />
          <div className="w-20 h-20 rounded-3xl crimson-gradient text-white flex items-center justify-center shadow-xl shadow-[#E53935]/30">
            <MapPin className="w-10 h-10" />
          </div>
        </div>
        <h1 className="font-display font-extrabold text-2xl text-[#171717]">
          What&apos;s your delivery location?
        </h1>
        <p className="text-sm text-neutral-500 mt-2 max-w-xs mx-auto leading-relaxed">
          We use your location to show nearby top-rated kitchens and accurate delivery ETAs.
        </p>
      </div>

      <div className="space-y-6 my-6">
        <button
          type="button"
          onClick={handleEnableGps}
          disabled={detecting}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <Navigation className="w-4 h-4" />
          {detecting ? 'Detecting GPS Location...' : 'Allow Device Location Access'}
        </button>

        {addresses.length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2.5">
              Saved Addresses
            </p>
            <div className="space-y-2">
              {addresses.map((addr) => {
                const active = selectedAddress?.id === addr.id;
                return (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => handlePickArea(addr)}
                    className={`w-full text-left p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition ${
                      active ? 'border-[#E53935] bg-red-50/60' : 'border-neutral-200 hover:border-red-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#171717]">{addr.label}</p>
                      <p className="text-xs text-neutral-500 truncate">{addr.full_address}</p>
                    </div>
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${active ? 'text-[#E53935]' : 'text-neutral-300'}`} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2.5">
            Quick Select Area
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {POPULAR_AREAS.map((area) => (
              <button
                key={area.label}
                type="button"
                onClick={() => handlePickArea(area)}
                className="p-3 rounded-2xl border border-neutral-200 hover:border-[#E53935] hover:bg-red-50/40 text-left transition"
              >
                <p className="font-bold text-xs text-[#171717]">{area.label}</p>
                <p className="text-[11px] text-neutral-500 truncate mt-0.5">{area.city}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate(SCREENS.ADDRESS_MANAGEMENT)}
        className="w-full py-3 text-sm font-bold text-[#E53935] flex items-center justify-center gap-1"
      >
        Enter Address Manually
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}

