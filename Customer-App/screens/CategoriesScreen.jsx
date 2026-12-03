import React, { useState, useEffect, useCallback } from 'react';
import { ChevronRight } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import SmartImage from '@components/SmartImage';
import SkeletonCard from '@components/SkeletonCard';
import ErrorState from '@components/ErrorState';
import { api } from '@frontend/services/api';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function CategoriesScreen() {
  const { navigate } = useNavigation();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getCategories();
      setCategories(res.categories || []);
    } catch (err) {
      setError(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader title="Food Categories" subtitle="Explore cuisines & cravings" />

      <div className="p-4">
        {loading && (
          <div className="grid grid-cols-2 gap-3.5">
            {[...Array(6)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {!loading && error && <ErrorState message={error} onRetry={load} />}

        {!loading && !error && (
          <div className="grid grid-cols-2 gap-3.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  navigate(SCREENS.RESTAURANT_LISTING, {
                    category: cat.slug,
                    title: cat.name,
                  })
                }
                className="bg-white rounded-3xl overflow-hidden border border-neutral-100 shadow-sm hover:shadow-md hover:border-red-200 transition text-left group active:scale-[0.98]"
              >
                <div className="relative h-28 overflow-hidden">
                  <SmartImage
                    src={cat.image_url}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                  <span className="absolute top-2.5 left-2.5 text-xl bg-white/90 w-9 h-9 rounded-xl flex items-center justify-center shadow">
                    {cat.icon}
                  </span>
                </div>
                <div className="p-3.5">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-display font-bold text-sm text-[#171717] truncate">
                      {cat.name}
                    </h3>
                    <ChevronRight className="w-4 h-4 text-[#E53935] shrink-0" />
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-1 line-clamp-2">{cat.description}</p>
                  <span className="inline-block mt-2 text-[10px] font-bold text-[#B71C1C] bg-red-50 px-2 py-0.5 rounded-full">
                    {cat.item_count} dishes
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

