import React, { useState, useEffect, useCallback } from 'react';
import { Star, Clock, Flame, Plus, Minus, Check, ShoppingBag } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import SmartImage from '@components/SmartImage';
import VegBadge from '@components/VegBadge';
import SkeletonCard from '@components/SkeletonCard';
import ErrorState from '@components/ErrorState';
import { api } from '@frontend/services/api';
import { useCart } from '@frontend/context/CartContext';
import { useAuth } from '@frontend/context/AuthContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function FoodDetailsScreen() {
  const { params, navigate } = useNavigation();
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const itemId = params.itemId;

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedMap, setSelectedMap] = useState({});
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getFoodItemById(itemId);
      setItem(res.item);
      const initial = {};
      (res.item.customizations || []).forEach((group, gIdx) => {
        if (group.type === 'single' && group.required && group.options?.length) {
          initial[gIdx] = [group.options[0]];
        } else {
          initial[gIdx] = [];
        }
      });
      setSelectedMap(initial);
    } catch (err) {
      setError(err.message || 'Unable to load dish details.');
    } finally {
      setLoading(false);
    }
  }, [itemId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <MobileHeader title="Dish Details" />
        <div className="p-4 space-y-4">
          <div className="h-64 rounded-3xl skeleton-shimmer" />
          <SkeletonCard variant="row" />
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="min-h-screen bg-white">
        <MobileHeader title="Dish Details" />
        <div className="p-4">
          <ErrorState message={error || 'Dish not found.'} onRetry={load} />
        </div>
      </div>
    );
  }

  const groups = item.customizations || [];

  const toggleOption = (gIdx, group, option) => {
    setSelectedMap((prev) => {
      const current = prev[gIdx] || [];
      if (group.type === 'single') {
        return { ...prev, [gIdx]: [option] };
      }
      const exists = current.some((o) => o.name === option.name);
      return {
        ...prev,
        [gIdx]: exists ? current.filter((o) => o.name !== option.name) : [...current, option],
      };
    });
  };

  const selectedList = groups.flatMap((group, gIdx) =>
    (selectedMap[gIdx] || []).map((opt) => ({
      group: group.title,
      name: opt.name,
      price: Number(opt.price) || 0,
    }))
  );

  const extraCost = selectedList.reduce((sum, opt) => sum + opt.price, 0);
  const totalPrice = (Number(item.price) + extraCost) * quantity;

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate(SCREENS.LOGIN);
      return;
    }
    setAdding(true);
    const ok = await addItem(item, quantity, selectedList);
    setAdding(false);
    if (ok) {
      navigate(SCREENS.ADD_TO_CART, { item, quantity, selectedList, totalPrice });
    }
  };

  return (
    <div className="min-h-screen bg-white pb-28">
      <div className="relative h-64 overflow-hidden">
        <SmartImage src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/40" />
        <div className="absolute top-0 left-0 right-0">
          <MobileHeader transparent />
        </div>
        {item.is_bestseller && (
          <span className="absolute bottom-4 left-4 crimson-gradient text-white text-xs font-extrabold px-3 py-1 rounded-full inline-flex items-center gap-1 shadow">
            <Flame className="w-3.5 h-3.5" /> Bestseller
          </span>
        )}
      </div>

      <div className="p-5 space-y-5">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <VegBadge isVeg={item.is_veg} size="md" />
              <span className="text-xs font-bold text-[#E53935] uppercase tracking-wider">
                {item.category_name}
              </span>
            </div>
            <div className="inline-flex items-center gap-1 bg-red-50 text-[#B71C1C] px-2.5 py-1 rounded-xl text-xs font-extrabold">
              <Star className="w-3.5 h-3.5 fill-[#E53935] text-[#E53935]" />
              {item.rating} ({item.review_count})
            </div>
          </div>

          <h1 className="font-display font-extrabold text-2xl text-[#171717] leading-tight">
            {item.name}
          </h1>

          <button
            type="button"
            onClick={() => navigate(SCREENS.RESTAURANT_DETAILS, { restaurantId: item.restaurant_id })}
            className="text-xs font-bold text-[#E53935] mt-1 hover:underline"
          >
            From {item.restaurant_name} →
          </button>

          <div className="flex items-baseline gap-2.5 mt-3">
            <span className="font-display font-extrabold text-2xl text-[#171717]">₹{item.price}</span>
            {item.original_price > item.price && (
              <span className="text-sm text-neutral-400 line-through">₹{item.original_price}</span>
            )}
          </div>

          <p className="text-sm text-neutral-600 mt-3 leading-relaxed">{item.description}</p>

          <div className="flex items-center gap-3 mt-4 text-xs font-semibold text-neutral-600">
            <span className="inline-flex items-center gap-1 bg-neutral-100 px-3 py-1.5 rounded-xl">
              <Clock className="w-3.5 h-3.5 text-[#E53935]" /> {item.prep_time_min} min prep
            </span>
            <span className="bg-neutral-100 px-3 py-1.5 rounded-xl">{item.calories} kcal</span>
            <span className="bg-neutral-100 px-3 py-1.5 rounded-xl">{item.spice_level}</span>
          </div>
        </div>

        {/* Customizations */}
        {groups.map((group, gIdx) => (
          <div key={group.title} className="bg-neutral-50 rounded-3xl p-4 border border-neutral-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-[#171717]">{group.title}</h3>
              <span className="text-[11px] font-bold text-neutral-500">
                {group.required ? 'Required' : 'Optional'}
              </span>
            </div>
            <div className="space-y-2">
              {group.options.map((opt) => {
                const selected = (selectedMap[gIdx] || []).some((o) => o.name === opt.name);
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => toggleOption(gIdx, group, opt)}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition ${
                      selected
                        ? 'bg-red-50/70 border-[#E53935]'
                        : 'bg-white border-neutral-200'
                    }`}
                  >
                    <span className="text-sm font-medium text-[#171717]">{opt.name}</span>
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-neutral-700">
                        {opt.price > 0 ? `+₹${opt.price}` : 'Free'}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                          selected ? 'crimson-gradient border-transparent text-white' : 'border-neutral-300'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Fixed Add to Cart Footer */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-5 py-4 flex items-center gap-3 z-30 shadow-[0_-6px_24px_rgba(0,0,0,0.06)]">
        <div className="inline-flex items-center border border-neutral-200 rounded-2xl px-2.5 py-2 gap-3 bg-neutral-50">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="w-7 h-7 rounded-xl bg-white shadow-xs flex items-center justify-center"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="text-sm font-extrabold w-5 text-center">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            className="w-7 h-7 rounded-xl bg-white shadow-xs flex items-center justify-center text-[#E53935]"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          disabled={adding}
          onClick={handleAddToCart}
          className="flex-1 crimson-gradient text-white font-bold text-sm py-3.5 px-5 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <ShoppingBag className="w-4 h-4" />
          {adding ? 'Adding...' : `Add to Cart • ₹${totalPrice}`}
        </button>
      </div>
    </div>
  );
}

