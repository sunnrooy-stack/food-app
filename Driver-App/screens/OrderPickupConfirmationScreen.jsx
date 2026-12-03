import React, { useState } from 'react';
import { PackageCheck, CheckSquare, Square, ArrowRight } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { SCREENS } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function OrderPickupConfirmationScreen() {
  const { activeOrder, confirmPickup } = useOrderRequests();
  const { showToast } = useNetworkStatus();
  const { resetTo } = useNavigation();

  const [checkedIds, setCheckedIds] = useState({});
  const [confirming, setConfirming] = useState(false);

  if (!activeOrder) return null;

  const items = activeOrder.items || [];
  const allChecked = items.length === 0 || items.every((_, idx) => checkedIds[idx]);

  const toggleItem = (idx) => {
    setCheckedIds((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleConfirm = async () => {
    if (!allChecked) {
      showToast('Please verify all items in the bag first', 'error');
      return;
    }
    setConfirming(true);
    try {
      await confirmPickup(activeOrder.id);
      showToast('Order picked up! Customer tracking updated.', 'success');
      resetTo(SCREENS.CUSTOMER_DELIVERY_LOCATION);
    } catch (err) {
      showToast(err.message || 'Could not confirm pickup', 'error');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-28">
      <MobileHeader title="Confirm Food Pickup" subtitle={`Order ${activeOrder.order_number}`} />

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-3xl p-5 border border-neutral-100 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl crimson-gradient text-white flex items-center justify-center shrink-0">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#171717]">
                Verify Items with {activeOrder.restaurant_name}
              </h2>
              <p className="text-xs text-neutral-500">Tap each item to confirm sealed packaging</p>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            {items.map((item, idx) => {
              const checked = Boolean(checkedIds[idx]);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleItem(idx)}
                  className={`w-full p-3.5 rounded-2xl border flex items-center justify-between text-left transition ${
                    checked ? 'bg-emerald-50/60 border-emerald-300' : 'bg-neutral-50 border-neutral-200'
                  }`}
                >
                  <div>
                    <p className="font-display font-bold text-sm text-[#171717]">
                      {item.quantity} × {item.name}
                    </p>
                    <p className="text-[11px] text-neutral-500">₹{item.line_total}</p>
                  </div>
                  {checked ? (
                    <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <Square className="w-5 h-5 text-neutral-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 z-30">
        <button
          type="button"
          disabled={confirming}
          onClick={handleConfirm}
          className="w-full py-4 rounded-2xl crimson-gradient text-white font-bold text-sm shadow-lg shadow-[#E53935]/30 inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {confirming ? 'Updating Status...' : 'Confirm Pickup & Start Delivery'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

