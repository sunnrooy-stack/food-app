import React, { useState, useEffect, useCallback } from 'react';
import { Search as SearchIcon, X, TrendingUp } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import BottomNav from '@components/BottomNav';
import FoodItemCard from '@components/FoodItemCard';
import RestaurantCard from '@components/RestaurantCard';
import SkeletonCard from '@components/SkeletonCard';
import EmptyState from '@components/EmptyState';
import ErrorState from '@components/ErrorState';
import { api } from '@frontend/services/api';

const TRENDING_TAGS = ['Biryani', 'Pizza', 'Burger', 'Dosa', 'Dal Makhani', 'Cheesecake', 'Ramen'];

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('dishes');
  const [vegOnly, setVegOnly] = useState(false);
  const [minRating, setMinRating] = useState('');
  const [sort, setSort] = useState('');
  const [results, setResults] = useState({ dishes: [], restaurants: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.searchCatalog({ q: query, vegOnly, minRating, sort });
      setResults({ dishes: res.dishes || [], restaurants: res.restaurants || [] });
    } catch (err) {
      setError(err.message || 'Search failed.');
    } finally {
      setLoading(false);
    }
  }, [query, vegOnly, minRating, sort]);

  useEffect(() => {
    const t = setTimeout(() => {
      runSearch();
    }, 260);
    return () => clearTimeout(t);
  }, [runSearch]);

  return (
    <div className="min-h-screen bg-neutral-50 pb-36">
      <MobileHeader title="Search Food & Restaurants" />

      <div className="bg-white px-4 pt-3 pb-4 border-b border-neutral-100 sticky top-[61px] z-20 space-y-3">
        <div className="flex items-center gap-2.5 bg-neutral-100 border border-neutral-200 focus-within:border-[#E53935] focus-within:bg-white rounded-2xl px-3.5 py-2.5 transition">
          <SearchIcon className="w-4 h-4 text-[#E53935] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes, cuisines or restaurants..."
            className="flex-1 bg-transparent text-sm text-[#171717] placeholder:text-neutral-400 focus:outline-none"
            autoFocus
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="text-neutral-400 hover:text-[#171717]">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition ${
              vegOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-neutral-700 border-neutral-200'
            }`}
          >
            Pure Veg
          </button>
          <button
            type="button"
            onClick={() => setMinRating((r) => (r === '4.5' ? '' : '4.5'))}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition ${
              minRating === '4.5'
                ? 'crimson-gradient text-white border-transparent'
                : 'bg-white text-neutral-700 border-neutral-200'
            }`}
          >
            Rating 4.5+
          </button>
          <button
            type="button"
            onClick={() => setSort((s) => (s === 'price_low' ? '' : 'price_low'))}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition ${
              sort === 'price_low'
                ? 'crimson-gradient text-white border-transparent'
                : 'bg-white text-neutral-700 border-neutral-200'
            }`}
          >
            Price: Low to High
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 bg-neutral-100 p-1 rounded-2xl">
          {[
            { id: 'dishes', label: `Dishes (${results.dishes.length})` },
            { id: 'restaurants', label: `Restaurants (${results.restaurants.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                tab === t.id ? 'bg-white text-[#B71C1C] shadow-xs' : 'text-neutral-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {!query && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5 mb-2.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#E53935]" />
              Trending Searches
            </p>
            <div className="flex flex-wrap gap-2">
              {TRENDING_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setQuery(tag)}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-neutral-200 hover:border-[#E53935] text-xs font-semibold text-[#171717] transition"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className="space-y-3">
            <SkeletonCard variant="row" />
            <SkeletonCard variant="row" />
            <SkeletonCard variant="row" />
          </div>
        )}

        {!loading && error && <ErrorState message={error} onRetry={runSearch} />}

        {!loading && !error && tab === 'dishes' && (
          results.dishes.length === 0 ? (
            <EmptyState
              title="No matching dishes"
              description="Try another keyword or clear your filters."
              actionLabel="Clear Search"
              onAction={() => {
                setQuery('');
                setVegOnly(false);
                setMinRating('');
                setSort('');
              }}
            />
          ) : (
            <div className="space-y-3">
              {results.dishes.map((item) => (
                <FoodItemCard key={item.id} item={item} />
              ))}
            </div>
          )
        )}

        {!loading && !error && tab === 'restaurants' && (
          results.restaurants.length === 0 ? (
            <EmptyState
              title="No matching restaurants"
              description="Try adjusting your search or filter selections."
              actionLabel="Reset Filters"
              onAction={() => {
                setQuery('');
                setVegOnly(false);
                setMinRating('');
                setSort('');
              }}
            />
          ) : (
            <div className="space-y-4">
              {results.restaurants.map((rest) => (
                <RestaurantCard key={rest.id} restaurant={rest} />
              ))}
            </div>
          )
        )}
      </div>

      <BottomNav />
    </div>
  );
}

