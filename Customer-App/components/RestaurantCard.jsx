import React from 'react';
import { Star, Clock, Sparkles } from 'lucide-react';
import SmartImage from './SmartImage';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function RestaurantCard({ restaurant, variant = 'full' }) {
  const { navigate } = useNavigation();

  const handleOpen = () => {
    navigate(SCREENS.RESTAURANT_DETAILS, { restaurantId: restaurant.id });
  };

  if (variant === 'compact') {
    return (
      <div
        onClick={handleOpen}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleOpen()}
        className="w-60 shrink-0 bg-white rounded-3xl overflow-hidden border border-neutral-100 shadow-sm hover:shadow-md transition cursor-pointer group active:scale-[0.98]"
      >
        <div className="relative h-36 overflow-hidden">
          <SmartImage
            src={restaurant.image_url}
            alt={restaurant.name}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
          {restaurant.offer_badge && (
            <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-1.5 text-white">
              <Sparkles className="w-3.5 h-3.5 text-red-300 shrink-0" />
              <span className="text-xs font-extrabold tracking-wide truncate uppercase">
                {restaurant.offer_badge}
              </span>
            </div>
          )}
          <div className="absolute top-2.5 right-2.5 bg-white/95 backdrop-blur px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
            <Star className="w-3 h-3 fill-[#E53935] text-[#E53935]" />
            <span className="text-xs font-bold text-[#171717]">{restaurant.rating}</span>
          </div>
        </div>
        <div className="p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm text-[#171717] truncate">{restaurant.name}</h3>
            {restaurant.is_veg_only && (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md shrink-0">
                PURE VEG
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 truncate mt-0.5">{restaurant.cuisine}</p>
          <div className="flex items-center gap-2 mt-2 text-xs text-neutral-600 font-medium">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#E53935]" />
              {restaurant.delivery_time_min}-{restaurant.delivery_time_max} min
            </span>
            <span>•</span>
            <span>₹{restaurant.price_for_two} for two</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={handleOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleOpen()}
      className="bg-white rounded-3xl overflow-hidden border border-neutral-100 shadow-sm hover:shadow-md transition cursor-pointer group active:scale-[0.99]"
    >
      <div className="relative h-44 overflow-hidden">
        <SmartImage
          src={restaurant.banner_url || restaurant.image_url}
          alt={restaurant.name}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          {restaurant.is_veg_only && (
            <span className="bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow">
              PURE VEG
            </span>
          )}
          {restaurant.is_popular && (
            <span className="crimson-gradient text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow">
              POPULAR
            </span>
          )}
        </div>
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            {restaurant.offer_badge && (
              <span className="inline-block bg-[#E53935] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md mb-1 tracking-wide uppercase">
                {restaurant.offer_badge}
              </span>
            )}
            <h3 className="font-display font-bold text-lg leading-tight truncate">{restaurant.name}</h3>
          </div>
          <div className="bg-white text-[#171717] px-2.5 py-1 rounded-xl flex items-center gap-1 shadow-md shrink-0">
            <Star className="w-3.5 h-3.5 fill-[#E53935] text-[#E53935]" />
            <span className="text-xs font-extrabold">{restaurant.rating}</span>
          </div>
        </div>
      </div>
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <p className="text-xs text-neutral-600 truncate">{restaurant.cuisine}</p>
        <div className="flex items-center gap-2 text-xs font-semibold text-[#171717] shrink-0">
          <span className="inline-flex items-center gap-1 text-[#B71C1C]">
            <Clock className="w-3.5 h-3.5" />
            {restaurant.delivery_time_min}-{restaurant.delivery_time_max} min
          </span>
          <span className="text-neutral-300">•</span>
          <span className="text-neutral-600">{restaurant.distance_km} km</span>
        </div>
      </div>
    </div>
  );
}

