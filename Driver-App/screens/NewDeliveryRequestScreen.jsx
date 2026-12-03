import React from 'react';
import { Store, MapPin, Navigation, Clock, RefreshCw } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import EmptyState from '@components/EmptyState';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { SCREENS } from '@utils/constants';
import { formatCurrency, formatDistance } from '@utils/formatters';
import { useNavigation } from '@navigation/NavigationContext';

export default function NewDeliveryRequestScreen() {
  const { driver } = useDriverAuth();
  const { incomingRequests, refreshDashboard } = useOrderRequests();
  const { navigate } = useNavigation();

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader
        title="Delivery Requests"
        subtitle={driver?.is_online ? 'Listening for live orders' : 'Currently Offline'}
        rightAction={
          <button
            type="button"
            onClick={refreshDashboard}
            className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        }
      />

      <div className="p-4 space-y-3.5">
        {!driver?.is_online ? (
          <EmptyState
            title="You are Offline"
            description="Go Online from the dashboard to view and accept incoming delivery requests."
            actionLabel="Manage Availability"
            onAction={() => navigate(SCREENS.ONLINE_OFFLINE_TOGGLE)}
          />
        ) : incomingRequests.length === 0 ? (
          <EmptyState
            title="No pending requests"
            description="Stay online—real customer orders appear here live via Socket.IO."
            actionLabel="Refresh Live Orders"
            onAction={refreshDashboard}
          />
        ) : (
          incomingRequests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-3xl p-4 border border-red-100 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold text-[#B71C1C] bg-red-50 px-2 py-0.5 rounded-full">
                    {req.order_number}
                  </span>
                  <h3 className="font-display font-bold text-base text-[#171717] mt-1">
                    {req.restaurant_name}
                  </h3>
                </div>
                <span className="crimson-gradient text-white font-extrabold text-sm px-3 py-1.5 rounded-xl">
                  {formatCurrency(req.driver_earning)}
                </span>
              </div>

              <div className="text-xs text-neutral-600 space-y-1.5">
                <p className="flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-[#E53935]" /> {req.restaurant_address}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#171717]" /> {req.customer_address}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-neutral-100 text-xs">
                <div className="flex items-center gap-3 font-semibold text-neutral-600">
                  <span className="inline-flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5 text-[#E53935]" /> {formatDistance(req.distance_km)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#E53935]" /> {req.eta_minutes}m
                  </span>
                  <span>{req.payment_method}</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(SCREENS.ACCEPT_REJECT_ORDER, { request: req })}
                  className="crimson-gradient text-white font-bold px-4 py-2 rounded-xl"
                >
                  Review
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

