import React, { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  ChevronDown,
  Bell,
  Search,
  Percent,
  Flame,
  Sparkles,
  History,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import SmartImage from '@components/SmartImage';
import RestaurantCard from '@components/RestaurantCard';
import FoodItemCard from '@components/FoodItemCard';
import SkeletonCard from '@components/SkeletonCard';
import ErrorState from '@components/ErrorState';
import EmptyState from '@components/EmptyState';
import BottomNav from '@components/BottomNav';
import { api } from '@frontend/services/api';
import { getSocket } from '@frontend/services/socket';
import { useLocation } from '@frontend/context/LocationContext';
import { useCart } from '@frontend/context/CartContext';
import { useAuth } from '@frontend/context/AuthContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

const PLACEHOLDERS = [
  'Search restaurants and live dishes...',
  'Search approved kitchens near you...',
];

export default function HomeScreen() {
  const { selectedAddress } = useLocation();
  const { unreadNotifications, applyCoupon } = useCart();
  const { isAuthenticated } = useAuth();
  const { showToast, reconnectTick } = useNetwork();
  const { navigate } = useNavigation();

  const [feed, setFeed] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [bannerIdx, setBannerIdx] = useState(0);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getHomeFeed();
      setFeed(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load restaurants.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed, reconnectTick]);

  useEffect(() => {
    const socket = getSocket();
    const refreshOnLiveChange = () => loadFeed();
    socket.on('catalog:food_added', refreshOnLiveChange);
    socket.on('catalog:food_updated', refreshOnLiveChange);
    socket.on('catalog:food_deleted', refreshOnLiveChange);
    socket.on('catalog:restaurant_updated', refreshOnLiveChange);
    socket.on('connect', refreshOnLiveChange);
    return () => {
      socket.off('catalog:food_added', refreshOnLiveChange);
      socket.off('catalog:food_updated', refreshOnLiveChange);
      socket.off('catalog:food_deleted', refreshOnLiveChange);
      socket.off('catalog:restaurant_updated', refreshOnLiveChange);
      socket.off('connect', refreshOnLiveChange);
    };
  }, [loadFeed]);

  useEffect(() => {
    const t = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length);
    }, 2600);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!feed?.banners?.length) return;
    const t = setInterval(() => {
      setBannerIdx((i) => (i + 1) % feed.banners.length);
    }, 4500);
    return () => clearInterval(t);
  }, [feed?.banners?.length]);

  const handleOfferTap = async (coupon) => {
    if (!isAuthenticated) {
      navigate(SCREENS.OFFERS_COUPONS);
      return;
    }
    try {
      const res = await applyCoupon(coupon.code);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message || `Use code ${coupon.code} on eligible orders`, 'info');
      navigate(SCREENS.OFFERS_COUPONS);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50/70 pb-36">
      {/* Top Red-to-White Sticky Header */}
      <div className="bg-white sticky top-0 z-30 px-4 pt-3.5 pb-3 border-b border-neutral-100 shadow-[0_2px_16px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate(SCREENS.LOCATION_PERMISSION)}
            className="flex items-center gap-2 min-w-0 text-left group"
          >
            <div className="w-9 h-9 rounded-2xl crimson-gradient text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#E53935]/30">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="font-display font-extrabold text-sm text-[#171717] truncate">
                  {selectedAddress?.label || 'Select Location'}
                </span>
                <ChevronDown className="w-4 h-4 text-[#E53935] shrink-0 group-hover:translate-y-0.5 transition" />
              </div>
              <p className="text-[11px] text-neutral-500 truncate max-w-[215px]">
                {selectedAddress?.full_address || 'Tap to set delivery address'}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate(SCREENS.OFFERS_COUPONS)}
              aria-label="Offers and Coupons"
              className="w-9 h-9 rounded-2xl bg-red-50 text-[#B71C1C] flex items-center justify-center hover:bg-red-100 transition"
            >
              <Percent className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate(SCREENS.NOTIFICATIONS)}
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-2xl bg-neutral-100 text-[#171717] flex items-center justify-center hover:bg-neutral-200 transition"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full crimson-gradient text-white text-[10px] font-extrabold flex items-center justify-center shadow">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Animated Search Bar */}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(SCREENS.SEARCH)}
            className="flex-1 flex items-center gap-2.5 bg-neutral-100/90 hover:bg-neutral-100 border border-neutral-200/70 rounded-2xl px-3.5 py-2.5 text-left transition"
          >
            <Search className="w-4 h-4 text-[#E53935] shrink-0" />
            <span
              key={placeholderIdx}
              className="text-sm text-neutral-500 truncate animate-fade-in-up"
            >
              {PLACEHOLDERS[placeholderIdx]}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate(SCREENS.RESTAURANT_LISTING)}
            aria-label="Filter restaurants"
            className="w-10 h-10 rounded-2xl bg-white border border-neutral-200 flex items-center justify-center text-[#171717] hover:border-[#E53935] transition shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 pt-4 space-y-6">
        {loading && (
          <div className="space-y-4">
            <div className="h-40 rounded-3xl skeleton-shimmer" />
            <div className="grid grid-cols-4 gap-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-20 rounded-2xl skeleton-shimmer" />
              ))}
            </div>
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!loading && error && <ErrorState message={error} onRetry={loadFeed} />}

        {!loading && !error && feed && (
          <>
            {/* Promotional Banners */}
            {feed.banners?.length > 0 && (
              <section>
                <div className="relative rounded-[28px] overflow-hidden crimson-gradient text-white shadow-xl shadow-[#E53935]/20 min-h-[164px]">
                  {(() => {
                    const b = feed.banners[bannerIdx % feed.banners.length];
                    return (
                      <div
                        key={b.id}
                        className="flex items-center justify-between p-5 gap-3 animate-fade-in-up"
                      >
                        <div className="flex-1 min-w-0 z-10">
                          <span className="inline-block bg-white/20 backdrop-blur text-[10px] font-extrabold tracking-wider uppercase px-2.5 py-0.5 rounded-full mb-2">
                            {b.badge}
                          </span>
                          <h2 className="font-display font-extrabold text-xl leading-tight">
                            {b.title}
                          </h2>
                          <p className="text-xs text-red-100 mt-1 line-clamp-2">{b.subtitle}</p>
                          <button
                            type="button"
                            onClick={() =>
                              b.restaurant_id
                                ? navigate(SCREENS.RESTAURANT_DETAILS, { restaurantId: b.restaurant_id })
                                : navigate(SCREENS.OFFERS_COUPONS)
                            }
                            className="mt-3 inline-flex items-center gap-1 bg-white text-[#B71C1C] font-extrabold text-xs px-3.5 py-2 rounded-xl shadow-md active:scale-95 transition"
                          >
                            {b.cta_text}
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-white/30 shadow-lg shrink-0 rotate-2">
                          <SmartImage src={b.image_url} alt={b.title} className="w-full h-full object-cover" />
                        </div>
                      </div>
                    );
                  })()}

                  <div className="absolute bottom-2.5 left-5 flex items-center gap-1.5">
                    {feed.banners.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBannerIdx(idx)}
                        aria-label={`Banner ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === bannerIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Food Categories */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display font-extrabold text-base text-[#171717]">
                  What&apos;s on your mind?
                </h2>
                <button
                  type="button"
                  onClick={() => navigate(SCREENS.CATEGORIES)}
                  className="text-xs font-bold text-[#E53935] inline-flex items-center gap-0.5"
                >
                  See All <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                {feed.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      navigate(SCREENS.RESTAURANT_LISTING, {
                        category: cat.slug,
                        title: cat.name,
                      })
                    }
                    className="w-20 shrink-0 flex flex-col items-center gap-1.5 group"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-white border border-neutral-100 shadow-sm p-1 overflow-hidden group-hover:border-[#E53935] transition">
                      <SmartImage
                        src={cat.image_url}
                        alt={cat.name}
                        className="w-full h-full object-cover rounded-xl"
                      />
                    </div>
                    <span className="text-[11px] font-bold text-[#171717] text-center leading-tight line-clamp-1">
                      {cat.icon} {cat.name}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Recently Ordered Food (Dynamic from DB when user has orders) */}
            {feed.recentlyOrdered?.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display font-extrabold text-base text-[#171717] inline-flex items-center gap-1.5">
                    <History className="w-4 h-4 text-[#E53935]" />
                    Order Again
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate(SCREENS.ORDER_HISTORY)}
                    className="text-xs font-bold text-[#E53935]"
                  >
                    History
                  </button>
                </div>
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                  {feed.recentlyOrdered.map((item) => (
                    <FoodItemCard key={item.id} item={item} compact />
                  ))}
                </div>
              </section>
            )}

            {/* Special Offers Strip */}
            {feed.specialOffers?.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display font-extrabold text-base text-[#171717] inline-flex items-center gap-1.5">
                    <Percent className="w-4 h-4 text-[#E53935]" />
                    Special Offers For You
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate(SCREENS.OFFERS_COUPONS)}
                    className="text-xs font-bold text-[#E53935]"
                  >
                    All Coupons
                  </button>
                </div>
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                  {feed.specialOffers.map((offer) => (
                    <button
                      key={offer.id}
                      type="button"
                      onClick={() => handleOfferTap(offer)}
                      className="w-60 shrink-0 text-left bg-white rounded-2xl p-3.5 border border-red-100 shadow-xs hover:border-[#E53935] transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider bg-red-50 text-[#B71C1C] px-2 py-0.5 rounded-md">
                          {offer.badge_text || 'OFFER'}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-[#E53935]">
                          {offer.code}
                        </span>
                      </div>
                      <p className="font-display font-bold text-sm text-[#171717] mt-2">
                        {offer.title}
                      </p>
                      <p className="text-[11px] text-neutral-500 mt-0.5 line-clamp-1">
                        {offer.description}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Popular Restaurants */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display font-extrabold text-base text-[#171717] inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#E53935]" />
                  Popular Restaurants
                </h2>
                <button
                  type="button"
                  onClick={() => navigate(SCREENS.RESTAURANT_LISTING, { popularOnly: true, title: 'Popular Near You' })}
                  className="text-xs font-bold text-[#E53935] inline-flex items-center gap-0.5"
                >
                  View All <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
                {feed.popularRestaurants.map((rest) => (
                  <RestaurantCard key={rest.id} restaurant={rest} variant="compact" />
                ))}
              </div>
            </section>

            {/* Recommended & Live Food Items */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display font-extrabold text-base text-[#171717]">
                  Fresh Dishes From Approved Kitchens
                </h2>
                <button
                  type="button"
                  onClick={() => navigate(SCREENS.SEARCH)}
                  className="text-xs font-bold text-[#E53935]"
                >
                  Explore Menu
                </button>
              </div>
              {feed.recommendedFood?.length > 0 ? (
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                  {feed.recommendedFood.map((item) => (
                    <FoodItemCard key={item.id} item={item} compact />
                  ))}
                </div>
              ) : feed.bestsellers?.length > 0 ? null : (
                <EmptyState
                  title="No products available yet"
                  description="Approved and published food items added in Admin Panel will appear here automatically."
                />
              )}
            </section>

            {/* Bestsellers */}
            {feed.bestsellers?.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display font-extrabold text-base text-[#171717] inline-flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-[#E53935]" />
                    Trending Bestsellers
                  </h2>
                </div>
                <div className="space-y-3">
                  {feed.bestsellers.slice(0, 4).map((item) => (
                    <FoodItemCard key={item.id} item={item} />
                  ))}
                </div>
              </section>
            )}

            {/* All Restaurants Near You */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display font-extrabold text-base text-[#171717]">
                  All Restaurants Near You
                </h2>
                <button
                  type="button"
                  onClick={() => navigate(SCREENS.RESTAURANT_LISTING)}
                  className="text-xs font-bold text-[#E53935]"
                >
                  Filter
                </button>
              </div>
              <div className="space-y-4">
                {feed.allRestaurants.map((rest) => (
                  <RestaurantCard key={rest.id} restaurant={rest} />
                ))}
              </div>
            </section>
          </>
        )}
      </div>

      <BottomNav />
    </div>
  );
}

