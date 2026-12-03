import React, { useState } from 'react';
import { Store, MapPin, Navigation, Clock, Banknote, Check, X } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import LiveMapCard from '@components/LiveMapCard';
import EmptyState from '@components/EmptyState';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { useCountdown } from '@hooks/useCountdown';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { SCREENS, ORDER_REQUEST_TIMEOUT_SEC } from '@utils/constants';
import { formatCurrency, formatDistance } from '@utils/formatters';
import { useNavigation } from '@navigation/NavigationContext';

export default function AcceptRejectOrderScreen() {
  const { params, navigate, goBack } = useNavigation();
  const { incomingRequests, acceptOrder, rejectOrder } = useOrderRequests();
  const { showToast } = useNetworkStatus();

  const request = params.request || incomingRequests[0];
  const [busy, setBusy] = useState(false);

  const handleReject = async () => {
    if (!request || busy) return;
    setBusy(true);
    try {
      await rejectOrder(request.id);
      showToast('Order rejected', 'info');
      goBack();
    } finally {
      setBusy(false);
    }
  };

  const { secondsLeft } = useCountdown(ORDER_REQUEST_TIMEOUT_SEC, Boolean(request), handleReject);

  if (!request) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <MobileHeader title="Order Request" />
        <div className="p-4">
          <EmptyState
            title="Request no longer available"
            description="This order may have been claimed or timed out."
            actionLabel="Back to Dashboard"
            onAction={() => navigate(SCREENS.HOME_DASHBOARD)}
          />
        </div>
      </div>
    );
  }

  const handleAccept = async () => {
    setBusy(true);
    try {
      const order = await acceptOrder(request.id);
      showToast('Order assigned to you!', 'success');
      navigate(SCREENS.PICKUP_LOCATION, { orderId: order.id });
    } catch (err) {
      showToast(err.message || 'Could not accept order', 'error');
      goBack();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-28">
      <MobileHeader
        title="Accept Delivery?"
        subtitle={`Expires in ${secondsLeft}s`}
        rightAction={
          <span className="crimson-gradient text-white text-xs font-extrabold px-3 py-1 rounded-full">
            {secondsLeft}s
          </span>
        }
      />

      <div className="p-4 space-y-4">
        <LiveMapCard
          originLabel="Your Location"
          destLabel={request.restaurant_name}
          destLat={request.restaurant_lat}
          destLng={request.restaurant_lng}
          destAddress={request.restaurant_address}
          etaMinutes={request.eta_minutes}
        />

        <div className="bg-white rounded-3xl p-5 border border-neutral-100 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase text-neutral-400">Delivery Payout</p>
              <h2 className="font-display font-extrabold text-2xl text-[#B71C1C]">
                {formatCurrency(request.driver_earning)}
              </h2>
            </div>
            <div className="text-right text-xs font-bold text-neutral-600 space-y-1">
              <p className="inline-flex items-center gap-1 bg-neutral-100 px-2.5 py-1 rounded-lg">
                <Navigation className="w-3.5 h-3.5 text-[#E53935]" /> {formatDistance(request.distance_km)}
              </p>
              <p className="flex items-center justify-end gap-1">
                <Clock className="w-3.5 h-3.5 text-[#E53935]" /> {request.eta_minutes} mins •{' '}
                <Banknote className="w-3.5 h-3.5" /> {request.payment_method}
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-neutral-100">
            <div className="flex items-start gap-2.5">
              <Store className="w-4 h-4 text-[#E53935] mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-bold uppercase text-neutral-400">Restaurant Pickup</p>
                <p className="font-display font-bold text-sm text-[#171717]">{request.restaurant_name}</p>
                <p className="text-xs text-neutral-500">{request.restaurant_address}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#171717] mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-bold uppercase text-neutral-400">Customer Drop</p>
                <p className="text-xs font-semibold text-[#171717]">{request.customer_address}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 grid grid-cols-5 gap-3 z-30">
        <button
          type="button"
          disabled={busy}
          onClick={handleReject}
          className="col-span-2 py-3.5 rounded-2xl border border-neutral-200 font-bold text-sm text-neutral-700 inline-flex items-center justify-center gap-1.5"
        >
          <X className="w-4 h-4 text-[#E53935]" /> Reject
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={handleAccept}
          className="col-span-3 py-3.5 rounded-2xl crimson-gradient text-white font-bold text-sm shadow-lg shadow-[#E53935]/30 inline-flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" /> {busy ? 'Accepting...' : 'Accept Order'}
        </button>
      </div>
    </div>
  );
}

