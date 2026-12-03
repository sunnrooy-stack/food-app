import React, { useState, useEffect } from 'react';
import { X, Plus, Minus, Check } from 'lucide-react';
import SmartImage from './SmartImage';
import VegBadge from './VegBadge';
import { useCart } from '@frontend/context/CartContext';

export default function AddToCartSheet() {
  const { activeSheetItem, setActiveSheetItem, addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedMap, setSelectedMap] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!activeSheetItem) return;
    setQuantity(1);
    const initial = {};
    (activeSheetItem.customizations || []).forEach((group, gIdx) => {
      if (group.type === 'single' && group.required && group.options?.length) {
        initial[gIdx] = [group.options[0]];
      } else {
        initial[gIdx] = [];
      }
    });
    setSelectedMap(initial);
  }, [activeSheetItem]);

  if (!activeSheetItem) return null;

  const groups = activeSheetItem.customizations || [];

  const toggleOption = (gIdx, group, option) => {
    setSelectedMap((prev) => {
      const current = prev[gIdx] || [];
      if (group.type === 'single') {
        return { ...prev, [gIdx]: [option] };
      }
      const exists = current.some((o) => o.name === option.name);
      if (exists) {
        return { ...prev, [gIdx]: current.filter((o) => o.name !== option.name) };
      }
      return { ...prev, [gIdx]: [...current, option] };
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
  const unitTotal = Number(activeSheetItem.price) + extraCost;
  const grandTotal = unitTotal * quantity;

  const handleConfirm = async () => {
    setSubmitting(true);
    await addItem(activeSheetItem, quantity, selectedList);
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-[480px] bg-white rounded-t-[28px] max-h-[88vh] flex flex-col shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-neutral-100">
          <div className="flex items-center gap-3 min-w-0">
            <SmartImage
              src={activeSheetItem.image_url}
              alt={activeSheetItem.name}
              className="w-12 h-12 rounded-2xl object-cover shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <VegBadge isVeg={activeSheetItem.is_veg} />
                <h3 className="font-display font-bold text-base text-[#171717] truncate">
                  {activeSheetItem.name}
                </h3>
              </div>
              <p className="text-xs text-neutral-500 mt-0.5">Base price ₹{activeSheetItem.price}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveSheetItem(null)}
            className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-700 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-5 flex-1">
          {groups.length === 0 && (
            <p className="text-sm text-neutral-600">{activeSheetItem.description}</p>
          )}
          {groups.map((group, gIdx) => (
            <div key={group.title} className="bg-neutral-50/80 rounded-2xl p-4 border border-neutral-100">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-display font-bold text-sm text-[#171717]">{group.title}</h4>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-neutral-600">
                  {group.required ? 'Required' : 'Optional'}
                </span>
              </div>
              <div className="space-y-2.5">
                {group.options.map((opt) => {
                  const selected = (selectedMap[gIdx] || []).some((o) => o.name === opt.name);
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => toggleOption(gIdx, group, opt)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition ${
                        selected
                          ? 'bg-red-50/70 border-[#E53935] text-[#171717]'
                          : 'bg-white border-neutral-200 text-neutral-700'
                      }`}
                    >
                      <span className="text-sm font-medium">{opt.name}</span>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-bold text-neutral-700">
                          {opt.price > 0 ? `+₹${opt.price}` : 'Included'}
                        </span>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                            selected
                              ? 'crimson-gradient border-transparent text-white'
                              : 'border-neutral-300 bg-white'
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

        <div className="px-5 py-4 border-t border-neutral-100 bg-white flex items-center gap-3">
          <div className="inline-flex items-center border border-neutral-200 rounded-2xl px-2 py-2 gap-3 bg-neutral-50">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-7 h-7 rounded-xl bg-white shadow-xs flex items-center justify-center text-[#171717]"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-sm font-extrabold w-4 text-center">{quantity}</span>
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
            disabled={submitting}
            onClick={handleConfirm}
            className="flex-1 crimson-gradient text-white font-bold text-sm py-3.5 px-5 rounded-2xl shadow-lg shadow-[#E53935]/30 disabled:opacity-60 active:scale-[0.98] transition"
          >
            {submitting ? 'Adding...' : `Add Item • ₹${grandTotal}`}
          </button>
        </div>
      </div>
    </div>
  );
}

