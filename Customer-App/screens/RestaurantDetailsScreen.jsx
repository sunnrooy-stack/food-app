import React, { useState, useEffect, useCallback } from 'react';
import { Star, Clock, MapPin, Search, Percent } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import SmartImage from '@components/SmartImage';
import FoodItemCard from '@components/FoodItemCard';
import SkeletonCard from '@components/SkeletonCard';
import ErrorState from '@components/ErrorState';
import EmptyState from '@components/EmptyState';
import { api } from '@frontend/services/api';
import { getSocket } from '@frontend/services/socket';
import { useNetwork } from '@frontend/context/NetworkContext';
import { useNavigation } from '@frontend/context/NavigationContext';

export default function RestaurantDetailsScreen() {
  const { params } = useNavigation();
  const { reconnectTick } = useNetwork();
  const restaurantId = params.restaurantId;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [menuQuery, setMenuQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getRestaurantById(restaurantId);
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load restaurant menu.');
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    load();
  }, [load, reconnectTick]);

  useEffect(() => {
    const socket = getSocket();
    const onLiveChange = () => load();
    socket.on('catalog:food_added', onLiveChange);
    socket.on('catalog:food_updated', onLiveChange);
    socket.on('catalog:food_deleted', onLiveChange);
    socket.on('catalog:restaurant_updated', onLiveChange);
    socket.on('connect', onLiveChange);
    return () => {
      socket.off('catalog:food_added', onLiveChange);
      socket.off('catalog:food_updated', onLiveChange);
      socket.off('catalog:food_deleted', onLiveChange);
      socket.off('catalog:restaurant_updated', onLiveChange);
      socket.off('connect', onLiveChange);
    };
  }, [load]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <MobileHeader title="Loading Kitchen..." />
        <div className="p-4 space-y-4">
          <div className="h-48 rounded-3xl skeleton-shimmer" />
          <SkeletonCard variant="row" />
          <SkeletonCard variant="row" />
        </div>
      </div>
    );
  }

  if (error || !data?.restaurant) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <MobileHeader title="Restaurant Details" />
        <div className="p-4">
          <ErrorState message={error || 'Restaurant not found.'} onRetry={load} />
        </div>
      </div>
    );
  }

  const { restaurant, items, coupons } = data;
  const filteredItems = items.filter((item) => {
    if (vegOnly && !item.is_veg) return false;
    if (menuQuery.trim()) {
      const q = menuQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.section_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Group by section_name
  const sections = filteredItems.reduce((acc, item) => {
    const key = item.section_name || 'Menu';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-neutral-50 pb-32">
      {/* Hero Banner */}
      <div className="relative h-56 overflow-hidden">
        <SmartImage
          src={restaurant.banner_url || restaurant.image_url}
          alt={restaurant.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/40" />
        <div className="absolute top-0 left-0 right-0">
          <MobileHeader transparent />
        </div>
        <div className="absolute bottom-4 left-4 right-4 text-white">
          {restaurant.offer_badge && (
            <span className="inline-block crimson-gradient text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full mb-1.5 shadow">
              {restaurant.offer_badge}
            </span>
          )}
          <h1 className="font-display font-extrabold text-2xl leading-tight">{restaurant.name}</h1>
          <p className="text-xs text-white/80 mt-0.5">{restaurant.cuisine}</p>
        </div>
      </div>

      {/* Info Card */}
      <div className="px-4 -mt-3 relative z-10 space-y-4">
        <div className="bg-white rounded-3xl p-4 shadow-sm border border-neutral-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 crimson-gradient text-white px-2.5 py-1 rounded-xl text-xs font-extrabold">
                <Star className="w-3.5 h-3.5 fill-white" />
                {restaurant.rating}
              </span>
              <span className="text-xs text-neutral-500 font-medium">
                ({restaurant.review_count}+ ratings)
              </span>
            </div>
            <span className="text-xs font-bold text-[#171717]">
              ₹{restaurant.price_for_two} for two
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-neutral-600 pt-1 border-t border-neutral-100">
            <span className="inline-flex items-center gap-1 font-semibold text-[#171717]">
              <Clock className="w-3.5 h-3.5 text-[#E53935]" />
              {restaurant.delivery_time_min}-{restaurant.delivery_time_max} mins
            </span>
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#E53935] shrink-0" />
              <span className="truncate">{restaurant.address}</span>
            </span>
          </div>

          <p className="text-xs text-neutral-500 leading-relaxed">{restaurant.description}</p>
        </div>

        {/* Coupons */}
        {coupons?.length > 0 && (
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar">
            {coupons.slice(0, 3).map((c) => (
              <div
                key={c.id}
                className="shrink-0 bg-white border border-red-100 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-xs"
              >
                <div className="w-8 h-8 rounded-xl bg-red-50 text-[#E53935] flex items-center justify-center shrink-0">
                  <Percent className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#171717]">{c.title}</p>
                  <p className="text-[10px] font-bold text-[#B71C1C]">USE {c.code}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* In-menu Search + Veg toggle */}
        <div className="flex items-center gap-2.5">
          <div className="flex-1 flex items-center gap-2 bg-white border border-neutral-200 rounded-2xl px-3.5 py-2.5">
            <Search className="w-4 h-4 text-neutral-400" />
            <input
              type="text"
              value={menuQuery}
              onChange={(e) => setMenuQuery(e.target.value)}
              placeholder="Search in menu..."
              className="flex-1 text-sm bg-transparent focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={`px-3.5 py-2.5 rounded-2xl border text-xs font-bold transition shrink-0 ${
              vegOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-neutral-700 border-neutral-200'
            }`}
          >
            Veg Only
          </button>
        </div>

        {/* Menu Sections */}
        {items.length === 0 ? (
          <EmptyState
            title="No products available yet"
            description="This restaurant has not published any food items yet."
          />
        ) : Object.keys(sections).length === 0 ? (
          <EmptyState
            title="No matching dishes"
            description="Try clearing the veg filter or menu search."
            actionLabel="Show All Dishes"
            onAction={() => {
              setVegOnly(false);
              setMenuQuery('');
            }}
          />
        ) : (
          <div className="space-y-6">
            {Object.entries(sections).map(([sectionName, sectionItems]) => (
              <section key={sectionName} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-extrabold text-base text-[#171717]">
                    {sectionName} ({sectionItems.length})
                  </h2>
                </div>
                <div className="space-y-3">
                  {sectionItems.map((item) => (
                    <FoodItemCard key={item.id} item={item} showRestaurant={false} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

