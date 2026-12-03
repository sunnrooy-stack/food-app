import React, { useState } from 'react';
import { ArrowRight, Flame, MapPin, ShieldCheck } from 'lucide-react';
import BrandLogo from '@components/BrandLogo';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

const SLIDES = [
  {
    icon: Flame,
    badge: 'CURATED KITCHENS',
    title: 'Signature Dishes From Top Restaurants',
    description:
      'Discover wood-fired pizzas, royal biryanis, and chef-crafted bowls delivered piping hot right to your doorstep.',
    accent: '50% OFF first order with CRAVE50',
  },
  {
    icon: MapPin,
    badge: 'LIVE GPS TRACKING',
    title: 'Watch Every Turn From Kitchen to Door',
    description:
      'Real-time status alerts and live rider route updates keep you informed from the moment the chef starts cooking.',
    accent: 'Average delivery under 25 mins',
  },
  {
    icon: ShieldCheck,
    badge: 'INSTANT CHECKOUT',
    title: 'Seamless UPI, Razorpay & Cash on Delivery',
    description:
      'Pay in one tap with verified UPI, cards via Razorpay, or Cash on Delivery—with transparent pricing and zero hidden fees.',
    accent: '100% secure encrypted checkout',
  },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const { resetTo } = useNavigation();

  const slide = SLIDES[step];
  const Icon = slide.icon;

  const finishOnboarding = () => {
    localStorage.setItem('cb_onboarding_done', 'true');
    resetTo(SCREENS.LOGIN);
  };

  const handleNext = () => {
    if (step < SLIDES.length - 1) {
      setStep((s) => s + 1);
    } else {
      finishOnboarding();
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between px-6 py-8">
      <div className="flex items-center justify-between">
        <BrandLogo size="sm" />
        <button
          type="button"
          onClick={finishOnboarding}
          className="text-sm font-bold text-neutral-500 hover:text-[#E53935] transition px-2 py-1"
        >
          Skip
        </button>
      </div>

      <div key={step} className="my-auto py-8 animate-fade-in-up">
        <div className="relative mx-auto w-60 h-60 rounded-[40px] crimson-gradient flex flex-col items-center justify-center text-white shadow-2xl shadow-[#E53935]/30 mb-9 overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/15" />
          <div className="absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-black/10" />
          <div className="w-20 h-20 rounded-3xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-3">
            <Icon className="w-10 h-10 text-white" />
          </div>
          <span className="text-[11px] font-extrabold tracking-widest uppercase bg-white text-[#B71C1C] px-3 py-1 rounded-full shadow">
            {slide.badge}
          </span>
        </div>

        <div className="text-center max-w-sm mx-auto">
          <h1 className="font-display font-extrabold text-2xl text-[#171717] leading-tight">
            {slide.title}
          </h1>
          <p className="text-sm text-neutral-500 mt-3 leading-relaxed">
            {slide.description}
          </p>
          <div className="inline-block mt-4 px-3.5 py-1.5 rounded-full bg-red-50 text-[#B71C1C] text-xs font-bold border border-red-100">
            {slide.accent}
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <div className="flex items-center justify-center gap-2">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setStep(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === step ? 'w-8 crimson-gradient' : 'w-2 bg-neutral-200'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleNext}
          className="w-full crimson-gradient text-white font-bold text-base py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          {step === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

