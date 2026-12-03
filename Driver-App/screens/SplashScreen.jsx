import React, { useEffect } from 'react';
import BrandLogo from '@components/BrandLogo';
import deliveryPartnerSvg from '@assets/delivery-partner.svg';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { storageService } from '@services/storageService';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function SplashScreen() {
  const { isAuthenticated, driver, initializing } = useDriverAuth();
  const { resetTo } = useNavigation();

  useEffect(() => {
    if (initializing) return;
    const t = setTimeout(() => {
      const onboardingDone = storageService.get('cb_drv_onboarding_done') === 'true';
      if (isAuthenticated && driver) {
        if (driver.kyc_status === 'APPROVED') {
          resetTo(SCREENS.HOME_DASHBOARD);
        } else if (driver.kyc_status === 'PENDING' || driver.kyc_status === 'REJECTED') {
          resetTo(SCREENS.ADMIN_APPROVAL_STATUS);
        } else {
          resetTo(SCREENS.KYC_VERIFICATION);
        }
      } else if (onboardingDone) {
        resetTo(SCREENS.MOBILE_LOGIN);
      } else {
        resetTo(SCREENS.ONBOARDING);
      }
    }, 1600);
    return () => clearTimeout(t);
  }, [initializing, isAuthenticated, driver, resetTo]);

  return (
    <div className="min-h-screen crimson-gradient text-white flex flex-col items-center justify-between px-6 py-12 relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-black/15 blur-2xl" />

      <div className="h-6" />

      <div className="flex flex-col items-center text-center relative z-10">
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-white/25 animate-pulse-ring" />
          <div className="w-36 h-36 rounded-full bg-white flex items-center justify-center shadow-2xl p-4 animate-float-slow">
            <img src={deliveryPartnerSvg} alt="Delivery Partner" className="w-full h-full object-contain" />
          </div>
        </div>
        <BrandLogo size="lg" light />
        <p className="text-red-100 text-sm font-medium mt-3 tracking-wide">
          Ride. Deliver. Earn Every Day.
        </p>
      </div>

      <div className="flex flex-col items-center gap-3 relative z-10">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-white animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 rounded-full bg-white/80 animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 rounded-full bg-white/60 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
        <span className="text-[11px] uppercase tracking-widest text-red-100/80 font-semibold">
          CrimsonBite Delivery Partner
        </span>
      </div>
    </div>
  );
}

