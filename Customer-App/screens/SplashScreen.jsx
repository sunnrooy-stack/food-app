import React, { useEffect } from 'react';
import BrandLogo from '@components/BrandLogo';
import scooterIllustration from '@assets/delivery-scooter.svg';
import { useAuth } from '@frontend/context/AuthContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function SplashScreen() {
  const { isAuthenticated, initializing } = useAuth();
  const { resetTo } = useNavigation();

  useEffect(() => {
    if (initializing) return;
    const timer = setTimeout(() => {
      const onboardingDone = localStorage.getItem('cb_onboarding_done') === 'true';
      if (isAuthenticated) {
        const locationDone = localStorage.getItem('cb_location_configured') === 'true';
        resetTo(locationDone ? SCREENS.HOME : SCREENS.LOCATION_PERMISSION);
      } else if (onboardingDone) {
        resetTo(SCREENS.LOGIN);
      } else {
        resetTo(SCREENS.ONBOARDING);
      }
    }, 1800);

    return () => clearTimeout(timer);
  }, [initializing, isAuthenticated, resetTo]);

  return (
    <div className="min-h-screen crimson-gradient text-white flex flex-col items-center justify-between px-6 py-12 relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-black/15 blur-2xl" />

      <div className="h-6" />

      <div className="flex flex-col items-center text-center relative z-10">
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-white/25 animate-pulse-ring" />
          <div className="w-36 h-36 rounded-full bg-white flex items-center justify-center shadow-2xl p-4 animate-float-slow">
            <img src={scooterIllustration} alt="CrimsonBite Delivery" className="w-full h-full object-contain animate-scooter" />
          </div>
        </div>
        <BrandLogo size="lg" light />
        <p className="text-red-100 text-sm font-medium mt-3 tracking-wide">
          Cravings Delivered in Minutes
        </p>
      </div>

      <div className="flex flex-col items-center gap-3 relative z-10">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-white animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 rounded-full bg-white/80 animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 rounded-full bg-white/60 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
        <span className="text-[11px] uppercase tracking-widest text-red-100/80 font-semibold">
          Fresh • Fast • Reliable
        </span>
      </div>
    </div>
  );
}

