import React, { useState, useEffect, useCallback } from 'react';
import { Search, Eye, ShieldBan, CheckCircle2 } from 'lucide-react';
import StatusBadge from '@components/StatusBadge';
import Modal from '@components/Modal';
import { adminApi } from '@api/adminApi';
import { useToast } from '@hooks/useToast';
import { formatCurrency, formatDateTime } from '@utils/formatters';

export default function CustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [query, setQuery] = useState('');
  const [details, setDetails] = useState(null);

  const load = useCallback(async () => {
    const res = await adminApi.listCustomers({ q: query });
    setCustomers(res.customers || []);
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetails = async (id) => {
    const res = await adminApi.getCustomerDetails(id);
    setDetails(res);
  };

  const handleToggleBlock = async (c) => {
    const nextBlock = !c.is_blocked;
    const res = await adminApi.toggleCustomerBlock(c.id, nextBlock, nextBlock ? 'Blocked by admin' : '');
    showToast(res.message, 'info');
    if (details?.customer?.id === c.id) {
      setDetails({ ...details, customer: { ...details.customer, is_blocked: nextBlock } });
    }
    load();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 border border-neutral-200/80">
        <div className="flex items-center gap-2 bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2 max-w-md">
          <Search className="w-4 h-4 text-[#E53935]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer name, mobile, email..."
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Mobile</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Spent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-neutral-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#171717]">{c.name}</p>
                    <p className="text-[11px] text-neutral-400">{c.email || '—'}</p>
                  </td>
                  <td className="px-4 py-3 font-mono">+91 {c.phone}</td>
                  <td className="px-4 py-3">{c.default_city}</td>
                  <td className="px-4 py-3 font-semibold">{c.orders_count}</td>
                  <td className="px-4 py-3 font-extrabold text-[#B71C1C]">{formatCurrency(c.total_spent)}</td>
                  <td className="px-4 py-3"><StatusBadge status={c.is_blocked ? 'BLOCKED' : 'ACTIVE'} /></td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button type="button" onClick={() => openDetails(c.id)} className="px-3 py-1.5 rounded-xl bg-red-50 text-[#B71C1C] font-bold inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                    <button type="button" onClick={() => handleToggleBlock(c)} className="px-3 py-1.5 rounded-xl bg-neutral-100 text-neutral-700 font-bold inline-flex items-center gap-1">
                      {c.is_blocked ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <ShieldBan className="w-3.5 h-3.5 text-[#E53935]" />}
                      {c.is_blocked ? 'Unblock' : 'Block'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(details)} title={details?.customer?.name || 'Customer'} subtitle={`+91 ${details?.customer?.phone || ''}`} onClose={() => setDetails(null)}>
        {details && (
          <div className="space-y-4 text-xs">
            <div>
              <h4 className="font-bold text-sm mb-2">Delivery Addresses ({details.addresses?.length || 0})</h4>
              <div className="space-y-2">
                {details.addresses?.map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                    <p className="font-bold">{a.label} {a.is_default ? '• Default' : ''}</p>
                    <p className="text-neutral-600">{a.full_address}, {a.city} - {a.pincode}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-bold text-sm mb-2">Order History ({details.orders?.length || 0})</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {details.orders?.map((o) => (
                  <div key={o.id} className="p-3 rounded-xl border border-neutral-100 flex justify-between">
                    <div>
                      <p className="font-mono font-bold">{o.order_number} • {o.restaurant_name}</p>
                      <p className="text-[10px] text-neutral-400">{formatDateTime(o.created_at)}</p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={o.status} />
                      <p className="font-bold text-[#B71C1C] mt-1">{formatCurrency(o.total_amount)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

