import React from 'react';
import { Plus, Minus, Star, Flame } from 'lucide-react';
import SmartImage from './SmartImage';
import VegBadge from './VegBadge';
import { useCart } from '@frontend/context/CartContext';
import { useAuth } from '@frontend/context/AuthContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function FoodItemCard({ item, compact = false, showRestaurant = true }) {
  const { cart, addItem, updateQuantity, setActiveSheetItem } = useCart();
  const { isAuthenticated } = useAuth();
  const { navigate } = useNavigation();

  const matchingCartItems = cart.items.filter((ci) => ci.menu_item_id === item.id);
  const totalQty = matchingCartItems.reduce((sum, ci) => sum + ci.quantity, 0);
  const hasCustomizations = Array.isArray(item.customizations) && item.customizations.length > 0;

  const handleOpenDetails = () => {
    navigate(SCREENS.FOOD_DETAILS, { itemId: item.id });
  };

  const handleAddClick = (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate(SCREENS.LOGIN);
      return;
    }
    if (hasCustomizations) {
      setActiveSheetItem(item);
    } else {
      addItem(item, 1, []);
    }
  };

  const handleIncrement = (e) => {
    e.stopPropagation();
    if (hasCustomizations) {
      setActiveSheetItem(item);
      return;
    }
    const target = matchingCartItems[0];
    if (target) updateQuantity(target.id, target.quantity + 1);
  };

  const handleDecrement = (e) => {
    e.stopPropagation();
    const target = matchingCartItems[matchingCartItems.length - 1];
    if (target) updateQuantity(target.id, target.quantity - 1);
  };

  if (compact) {
    return (
      <div
        onClick={handleOpenDetails}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleOpenDetails()}
        className="w-44 shrink-0 bg-white rounded-3xl border border-neutral-100 shadow-sm hover:shadow-md transition overflow-hidden cursor-pointer flex flex-col justify-between"
      >
        <div>
          <div className="relative h-28 overflow-hidden">
            <SmartImage src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
            <div className="absolute top-2 left-2">
              <VegBadge isVeg={item.is_veg} />
            </div>
            {item.is_bestseller && (
              <span className="absolute top-2 right-2 crimson-gradient text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow">
                <Flame className="w-2.5 h-2.5" /> BEST
              </span>
            )}
          </div>
          <div className="p-3 pb-1">
            <h4 className="font-display font-bold text-xs text-[#171717] line-clamp-2 leading-snug">
              {item.name}
            </h4>
            {showRestaurant && item.restaurant_name && (
              <p className="text-[11px] text-neutral-500 truncate mt-0.5">{item.restaurant_name}</p>
            )}
          </div>
        </div>
        <div className="px-3 pb-3 pt-2 flex items-center justify-between gap-2">
          <div>
            <span className="font-bold text-sm text-[#171717]">₹{item.price}</span>
            {item.original_price > item.price && (
              <span className="text-[11px] text-neutral-400 line-through ml-1">₹{item.original_price}</span>
            )}
          </div>
          {totalQty > 0 ? (
            <div className="inline-flex items-center bg-[#E53935] text-white rounded-xl px-1.5 py-1 gap-2 shadow-sm">
              <button type="button" onClick={handleDecrement} className="p-0.5">
                <Minus className="w-3 h-3" />
              </button>
              <span className="text-xs font-bold">{totalQty}</span>
              <button type="button" onClick={handleIncrement} className="p-0.5">
                <Plus className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAddClick}
              className="px-3 py-1 rounded-xl border border-[#E53935] text-[#E53935] bg-red-50/70 hover:bg-[#E53935] hover:text-white text-xs font-bold transition"
            >
              ADD
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={handleOpenDetails}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleOpenDetails()}
      className="bg-white rounded-3xl border border-neutral-100 p-3.5 shadow-sm hover:shadow-md transition flex items-start justify-between gap-3.5 cursor-pointer"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <VegBadge isVeg={item.is_veg} />
          {item.is_bestseller && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#B71C1C] bg-red-50 px-2 py-0.5 rounded-full">
              <Flame className="w-3 h-3 text-[#E53935]" /> Bestseller
            </span>
          )}
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-neutral-600">
            <Star className="w-3 h-3 fill-[#E53935] text-[#E53935]" /> {item.rating}
          </span>
        </div>

        <h4 className="font-display font-bold text-[15px] text-[#171717] leading-snug">{item.name}</h4>
        {showRestaurant && item.restaurant_name && (
          <p className="text-xs text-[#E53935] font-medium mt-0.5">{item.restaurant_name}</p>
        )}

        <div className="flex items-baseline gap-2 mt-1.5">
          <span className="font-bold text-sm text-[#171717]">₹{item.price}</span>
          {item.original_price > item.price && (
            <span className="text-xs text-neutral-400 line-through">₹{item.original_price}</span>
          )}
        </div>

        <p className="text-xs text-neutral-500 line-clamp-2 mt-1.5 leading-relaxed">{item.description}</p>
      </div>

      <div className="relative w-28 shrink-0 flex flex-col items-center">
        <div className="w-28 h-24 rounded-2xl overflow-hidden border border-neutral-100">
          <SmartImage src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
        </div>
        <div className="-mt-4 relative z-10">
          {totalQty > 0 ? (
            <div className="inline-flex items-center crimson-gradient text-white rounded-xl px-2.5 py-1.5 gap-3 shadow-md shadow-[#E53935]/30">
              <button type="button" onClick={handleDecrement} aria-label="Decrease quantity">
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-extrabold">{totalQty}</span>
              <button type="button" onClick={handleIncrement} aria-label="Increase quantity">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAddClick}
              className="bg-white border border-[#E53935] text-[#E53935] hover:bg-[#E53935] hover:text-white font-extrabold text-xs px-5 py-1.5 rounded-xl shadow-md transition active:scale-95"
            >
              ADD
            </button>
          )}
        </div>
        {hasCustomizations && (
          <span className="text-[10px] text-neutral-400 mt-1 font-medium">Customisable</span>
        )}
      </div>
    </div>
  );
}

