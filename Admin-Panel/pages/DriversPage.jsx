import React, { useState, useEffect, useCallback } from 'react';
import { Search, Eye, Power, MapPin } from 'lucide-react';
import StatusBadge from '@components/StatusBadge';
import Modal from '@components/Modal';
import { adminApi } from '@api/adminApi';
import { useToast } from '@hooks/useToast';
import { formatCurrency, formatDateTime } from '@utils/formatters';

const FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED', 'ONLINE', 'OFFLINE'];

export default function DriversPage({ onNavigateKyc }) {
  const { showToast } = useToast();
  const [drivers, setDrivers] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listDrivers({ filter, q: query });
      setDrivers(res.drivers || []);
    } finally {
      setLoading(false);
    }
  }, [filter, query]);

  useEffect(() => {
    load();
  }, [load]);

  const openProfile = async (id) => {
    const res = await adminApi.getDriverDetails(id);
    setDetails(res);
  };

  const handleToggleAccount = async (driver) => {
    const activate = driver.kyc_status === 'SUSPENDED';
    try {
      const res = await adminApi.toggleDriverAccount(driver.id, activate);
      showToast(res.message, 'success');
      if (details?.driver?.id === driver.id) {
        setDetails(res);
      }
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 space-y-3">
        <div className="flex items-center gap-2 bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2 max-w-md">
          <Search className="w-4 h-4 text-[#E53935]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search driver name, phone, plate, city..."
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                filter === f ? 'crimson-gradient text-white shadow-sm' : 'bg-neutral-100 text-neutral-600'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Vehicle & City</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3">KYC Status</th>
                <th className="px-4 py-3">Trips / Rating</th>
                <th className="px-4 py-3">Earnings</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-neutral-400">Loading drivers...</td></tr>
              ) : drivers.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-neutral-400">No drivers found.</td></tr>
              ) : (
                drivers.map((d) => (
                  <tr key={d.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#171717]">{d.full_name}</p>
                      <p className="text-[11px] text-neutral-500">+91 {d.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{d.vehicle_model || d.vehicle_type}</p>
                      <p className="text-[11px] text-neutral-500">{d.vehicle_number || 'No plate'} • {d.city}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={d.is_online ? 'ONLINE' : 'OFFLINE'} />
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={d.kyc_status} /></td>
                    <td className="px-4 py-3 font-semibold">{d.total_deliveries} trips • ★ {d.rating}</td>
                    <td className="px-4 py-3 font-extrabold text-[#B71C1C]">{formatCurrency(d.total_earnings)}</td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openProfile(d.id)}
                        className="px-3 py-1.5 rounded-xl bg-red-50 text-[#B71C1C] font-bold inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleAccount(d)}
                        className={`px-3 py-1.5 rounded-xl font-bold inline-flex items-center gap-1 ${
                          d.kyc_status === 'SUSPENDED'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        {d.kyc_status === 'SUSPENDED' ? 'Activate' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Driver Details Modal */}
      <Modal
        open={Boolean(details)}
        title={details?.driver?.full_name || 'Driver Profile'}
        subtitle={`+91 ${details?.driver?.phone || ''} • ${details?.driver?.city || ''}`}
        onClose={() => setDetails(null)}
      >
        {details && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-2xl bg-neutral-50 border border-neutral-100">
                <p className="text-neutral-400 font-bold uppercase text-[10px]">Total Trips</p>
                <p className="font-display font-extrabold text-lg mt-1">{details.driver.total_deliveries}</p>
              </div>
              <div className="p-3 rounded-2xl bg-neutral-50 border border-neutral-100">
                <p className="text-neutral-400 font-bold uppercase text-[10px]">Total Earnings</p>
                <p className="font-display font-extrabold text-lg text-[#B71C1C] mt-1">
                  {formatCurrency(details.earningsSummary?.total_earnings)}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-neutral-50 border border-neutral-100">
                <p className="text-neutral-400 font-bold uppercase text-[10px]">Live GPS</p>
                <p className="font-mono font-bold text-xs mt-1 inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#E53935]" />
                  {Number(details.driver.current_lat).toFixed(4)}, {Number(details.driver.current_lng).toFixed(4)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-red-50/50 border border-red-100">
              <div>
                <p className="font-bold text-[#171717]">KYC & Compliance Review</p>
                <p className="text-neutral-500">Status: {details.driver.kyc_status}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const id = details.driver.id;
                  setDetails(null);
                  onNavigateKyc(id);
                }}
                className="crimson-gradient text-white font-bold px-4 py-2 rounded-xl"
              >
                Open KYC Review →
              </button>
            </div>

            <div>
              <h4 className="font-bold text-sm text-[#171717] mb-2">Delivery History ({details.deliveries?.length || 0})</h4>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {details.deliveries?.map((del) => (
                  <div key={del.id} className="p-3 rounded-xl border border-neutral-100 flex items-center justify-between">
                    <div>
                      <p className="font-mono font-bold">{del.order_number} • {del.restaurant_name}</p>
                      <p className="text-[11px] text-neutral-400">{formatDateTime(del.created_at)}</p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={del.status} />
                      <p className="font-bold text-[#B71C1C] mt-1">{formatCurrency(del.driver_earning)}</p>
                    </div>
                  </div>
                ))}
                {!details.deliveries?.length && <p className="text-neutral-400">No deliveries yet.</p>}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

