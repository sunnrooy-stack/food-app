import React, { useState } from 'react';
import { ArrowRight, Wallet, Navigation, ShieldCheck } from 'lucide-react';
import BrandLogo from '@components/BrandLogo';
import { storageService } from '@services/storageService';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

const SLIDES = [
  {
    icon: Wallet,
    badge: 'HIGH DAILY EARNINGS',
    title: 'Earn Per Delivery + Rush Hour Bonuses',
    description:
      'Transparent base pay, distance bonus, weekend streaks, and instant bank payouts every time you ride.',
    highlight: 'Up to ₹1,800+ daily earning potential',
  },
  {
    icon: Navigation,
    badge: 'SMART ROUTE GPS',
    title: 'Turn-by-Turn Pickup & Customer Drop',
    description:
      'One-tap Google Maps navigation, clear restaurant pickup instructions, and secure 4-digit customer OTP verification.',
    highlight: 'Real-time order alerts in seconds',
  },
  {
    icon: ShieldCheck,
    badge: 'FAST KYC ONBOARDING',
    title: 'Quick Verification & Flexible Hours',
    description:
      'Upload Aadhaar, PAN, Driving Licence & RC securely, get admin approval, and go online whenever you choose.',
    highlight: '100% encrypted document vault',
  },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const { resetTo } = useNavigation();

  const slide = SLIDES[step];
  const Icon = slide.icon;

  const finish = (targetScreen = SCREENS.MOBILE_LOGIN) => {
    storageService.set('cb_drv_onboarding_done', 'true');
    resetTo(targetScreen);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between px-6 py-8">
      <div className="flex items-center justify-between">
        <BrandLogo size="sm" />
        <button
          type="button"
          onClick={() => finish(SCREENS.MOBILE_LOGIN)}
          className="text-sm font-bold text-neutral-500 hover:text-[#E53935]"
        >
          Skip
        </button>
      </div>

      <div key={step} className="my-auto py-6 animate-fade-in-up">
        <div className="relative mx-auto w-56 h-56 rounded-[38px] crimson-gradient flex flex-col items-center justify-center text-white shadow-2xl shadow-[#E53935]/30 mb-8 overflow-hidden">
          <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-white/15" />
          <div className="w-20 h-20 rounded-3xl bg-white/20 flex items-center justify-center mb-3">
            <Icon className="w-10 h-10 text-white" />
          </div>
          <span className="text-[10px] font-extrabold tracking-widest uppercase bg-white text-[#B71C1C] px-3 py-1 rounded-full shadow">
            {slide.badge}
          </span>
        </div>

        <div className="text-center max-w-sm mx-auto">
          <h1 className="font-display font-extrabold text-2xl text-[#171717] leading-tight">
            {slide.title}
          </h1>
          <p className="text-sm text-neutral-500 mt-3 leading-relaxed">{slide.description}</p>
          <span className="inline-block mt-4 px-3.5 py-1.5 rounded-full bg-red-50 text-[#B71C1C] text-xs font-bold border border-red-100">
            {slide.highlight}
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-center gap-2">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setStep(i)}
              className={`h-2 rounded-full transition-all ${i === step ? 'w-8 crimson-gradient' : 'w-2 bg-neutral-200'}`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => (step < SLIDES.length - 1 ? setStep(step + 1) : finish(SCREENS.DRIVER_REGISTRATION))}
          className="w-full crimson-gradient text-white font-bold text-base py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          {step === SLIDES.length - 1 ? 'Register as Partner' : 'Continue'}
          <ArrowRight className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => finish(SCREENS.MOBILE_LOGIN)}
          className="w-full py-2.5 text-xs font-bold text-neutral-600 hover:text-[#E53935]"
        >
          Already registered? Login with Mobile Number
        </button>
      </div>
    </div>
  );
}

