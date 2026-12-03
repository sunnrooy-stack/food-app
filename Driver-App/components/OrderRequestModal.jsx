import React, { useState, useEffect } from 'react';
import { Store, MapPin, Clock, Navigation, Banknote, X, Check } from 'lucide-react';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { useCountdown } from '@hooks/useCountdown';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { SCREENS, ORDER_REQUEST_TIMEOUT_SEC } from '@utils/constants';
import { formatCurrency, formatDistance } from '@utils/formatters';
import { useNavigation } from '@navigation/NavigationContext';

export default function OrderRequestModal() {
  const { incomingRequests, activeOrder, acceptOrder, rejectOrder } = useOrderRequests();
  const { showToast } = useNetworkStatus();
  const { navigate, screen } = useNavigation();

  const request = !activeOrder && incomingRequests.length > 0 ? incomingRequests[0] : null;
  const [busy, setBusy] = useState(false);

  const handleReject = async (auto = false) => {
    if (!request || busy) return;
    setBusy(true);
    try {
      await rejectOrder(request.id);
      if (!auto) showToast('Delivery request declined', 'info');
    } catch {
      // ignore
    } finally {
      setBusy(false);
    }
  };

  const { secondsLeft, reset } = useCountdown(
    ORDER_REQUEST_TIMEOUT_SEC,
    Boolean(request) && screen !== SCREENS.ACCEPT_REJECT_ORDER,
    () => handleReject(true)
  );

  useEffect(() => {
    if (request?.id) {
      reset(ORDER_REQUEST_TIMEOUT_SEC);
    }
  }, [request?.id, reset]);

  if (!request || screen === SCREENS.ACCEPT_REJECT_ORDER || screen === SCREENS.NEW_DELIVERY_REQUEST) {
    return null;
  }

  const handleAccept = async () => {
    setBusy(true);
    try {
      const order = await acceptOrder(request.id);
      showToast('Order accepted! Head to restaurant.', 'success');
      navigate(SCREENS.PICKUP_LOCATION, { orderId: order.id });
    } catch (err) {
      showToast(err.message || 'Could not accept order', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs p-3">
      <div className="w-full max-w-[460px] bg-white rounded-[28px] overflow-hidden shadow-2xl animate-slide-up border border-red-100">
        <div className="crimson-gradient text-white px-5 py-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full">
              New Delivery Request
            </span>
            <h3 className="font-display font-extrabold text-2xl mt-1">
              Earn {formatCurrency(request.driver_earning)}
            </h3>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white text-[#B71C1C] flex flex-col items-center justify-center shadow-lg">
            <span className="font-display font-extrabold text-base leading-none">{secondsLeft}s</span>
            <span className="text-[9px] font-bold uppercase">Left</span>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-600">
            <span className="bg-neutral-100 px-2.5 py-1 rounded-xl inline-flex items-center gap-1">
              <Navigation className="w-3.5 h-3.5 text-[#E53935]" /> {formatDistance(request.distance_km)}
            </span>
            <span className="bg-neutral-100 px-2.5 py-1 rounded-xl inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#E53935]" /> {request.eta_minutes} mins
            </span>
            <span className="bg-red-50 text-[#B71C1C] px-2.5 py-1 rounded-xl inline-flex items-center gap-1">
              <Banknote className="w-3.5 h-3.5" /> {request.payment_method}
            </span>
          </div>

          <div className="space-y-3 bg-neutral-50 rounded-2xl p-3.5 border border-neutral-100">
            <div className="flex items-start gap-2.5">
              <Store className="w-4 h-4 text-[#E53935] mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase text-neutral-400">Pickup From</p>
                <p className="font-display font-bold text-sm text-[#171717] truncate">
                  {request.restaurant_name}
                </p>
                <p className="text-xs text-neutral-500 truncate">{request.restaurant_address}</p>
              </div>
            </div>

            <div className="border-t border-neutral-200/70 pt-2.5 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#171717] mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase text-neutral-400">Deliver To</p>
                <p className="text-xs font-semibold text-[#171717] line-clamp-2">
                  {request.customer_address}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleReject(false)}
              className="col-span-2 py-3.5 rounded-2xl border border-neutral-200 font-bold text-sm text-neutral-700 hover:bg-neutral-50 inline-flex items-center justify-center gap-1.5"
            >
              <X className="w-4 h-4 text-[#E53935]" /> Reject
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleAccept}
              className="col-span-3 py-3.5 rounded-2xl crimson-gradient text-white font-bold text-sm shadow-lg shadow-[#E53935]/30 inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
            >
              <Check className="w-4 h-4" /> {busy ? 'Accepting...' : 'Accept Order'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

