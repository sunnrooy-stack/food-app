import React, { useState, useEffect, useCallback } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import RestaurantCard from '@components/RestaurantCard';
import SkeletonCard from '@components/SkeletonCard';
import EmptyState from '@components/EmptyState';
import ErrorState from '@components/ErrorState';
import { api } from '@frontend/services/api';
import { useNavigation } from '@frontend/context/NavigationContext';

export default function RestaurantListingScreen() {
  const { params } = useNavigation();
  const [category, setCategory] = useState(params.category || '');
  const [vegOnly, setVegOnly] = useState(false);
  const [minRating, setMinRating] = useState('');
  const [maxDeliveryTime, setMaxDeliveryTime] = useState('');
  const [sort, setSort] = useState('');
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getRestaurants({
        category,
        vegOnly,
        minRating,
        maxDeliveryTime,
        sort,
        popularOnly: params.popularOnly,
      });
      setRestaurants(res.restaurants || []);
    } catch (err) {
      setError(err.message || 'Unable to load restaurants.');
    } finally {
      setLoading(false);
    }
  }, [category, vegOnly, minRating, maxDeliveryTime, sort, params.popularOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const title = params.title || (category ? `${category.replace('-', ' ')} Kitchens` : 'All Restaurants');

  return (
    <div className="min-h-screen bg-neutral-50 pb-28">
      <MobileHeader
        title={title}
        subtitle={`${restaurants.length} restaurants delivering now`}
      />

      <div className="bg-white px-4 py-3 border-b border-neutral-100 sticky top-[61px] z-20 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="inline-flex items-center gap-1 text-xs font-bold text-neutral-500 pr-1 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#E53935]" /> Filters:
        </span>

        <button
          type="button"
          onClick={() => setVegOnly((v) => !v)}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition ${
            vegOnly ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-neutral-700 border-neutral-200'
          }`}
        >
          Pure Veg
        </button>

        <button
          type="button"
          onClick={() => setMinRating((r) => (r === '4.7' ? '' : '4.7'))}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition ${
            minRating === '4.7'
              ? 'crimson-gradient text-white border-transparent'
              : 'bg-white text-neutral-700 border-neutral-200'
          }`}
        >
          Top Rated 4.7+
        </button>

        <button
          type="button"
          onClick={() => setMaxDeliveryTime((t) => (t === '28' ? '' : '28'))}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition ${
            maxDeliveryTime === '28'
              ? 'crimson-gradient text-white border-transparent'
              : 'bg-white text-neutral-700 border-neutral-200'
          }`}
        >
          Under 28 mins
        </button>

        <button
          type="button"
          onClick={() => setSort((s) => (s === 'delivery_time' ? '' : 'delivery_time'))}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition ${
            sort === 'delivery_time'
              ? 'crimson-gradient text-white border-transparent'
              : 'bg-white text-neutral-700 border-neutral-200'
          }`}
        >
          Fastest First
        </button>

        {category && (
          <button
            type="button"
            onClick={() => setCategory('')}
            className="px-3 py-1.5 rounded-full text-xs font-bold bg-red-50 text-[#B71C1C] border border-red-200 shrink-0"
          >
            Clear Category ×
          </button>
        )}
      </div>

      <div className="p-4 space-y-4">
        {loading && (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        )}

        {!loading && error && <ErrorState message={error} onRetry={load} />}

        {!loading && !error && restaurants.length === 0 && (
          <EmptyState
            title="No restaurants match your filters"
            description="Try relaxing your rating or delivery time filters to see more kitchens."
            actionLabel="Reset All Filters"
            onAction={() => {
              setCategory('');
              setVegOnly(false);
              setMinRating('');
              setMaxDeliveryTime('');
              setSort('');
            }}
          />
        )}

        {!loading &&
          !error &&
          restaurants.map((rest) => <RestaurantCard key={rest.id} restaurant={rest} />)}
      </div>
    </div>
  );
}

