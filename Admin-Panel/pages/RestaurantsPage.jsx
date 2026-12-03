import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Check, X, Eye, UtensilsCrossed } from 'lucide-react';
import StatusBadge from '@components/StatusBadge';
import Modal from '@components/Modal';
import { adminApi } from '@api/adminApi';
import { useToast } from '@hooks/useToast';
import { formatCurrency } from '@utils/formatters';

export default function RestaurantsPage({ onOpenMenu }) {
  const { showToast } = useToast();
  const [restaurants, setRestaurants] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    cuisine: '',
    address: '',
    city: 'Bengaluru',
    price_for_two: 500,
    commission_pct: 18,
    opening_hours: '09:00 AM - 11:30 PM',
    owner_name: '',
    owner_phone: '',
  });

  const load = useCallback(async () => {
    const res = await adminApi.listRestaurants({ status: statusFilter });
    setRestaurants(res.restaurants || []);
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApproval = async (id, approval_status) => {
    try {
      const res = await adminApi.updateRestaurantApproval(id, approval_status);
      showToast(res.message, 'success');
      if (selected?.id === id) setSelected({ ...selected, approval_status });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddRestaurant = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createRestaurant(form);
      showToast('Restaurant created & approved!', 'success');
      setShowAdd(false);
      setForm({ name: '', cuisine: '', address: '', city: 'Bengaluru', price_for_two: 500, commission_pct: 18, opening_hours: '09:00 AM - 11:30 PM', owner_name: '', owner_phone: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateRestaurant = async (e) => {
    e.preventDefault();
    try {
      await adminApi.updateRestaurant(selected.id, {
        commission_pct: selected.commission_pct,
        opening_hours: selected.opening_hours,
        is_open: selected.is_open,
        is_popular: selected.is_popular,
      });
      showToast('Restaurant settings updated!', 'success');
      setSelected(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl p-4 border border-neutral-200/80">
        <div className="flex gap-2 overflow-x-auto">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === s ? 'crimson-gradient text-white shadow-sm' : 'bg-neutral-100 text-neutral-600'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="crimson-gradient text-white text-xs font-bold px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add Restaurant
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {restaurants.map((r) => (
          <div key={r.id} className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden shadow-xs flex flex-col justify-between">
            <div>
              <div className="h-36 relative overflow-hidden">
                <img src={r.image_url} alt={r.name} className="w-full h-full object-cover" />
                <div className="absolute top-3 right-3"><StatusBadge status={r.approval_status} /></div>
              </div>
              <div className="p-4 space-y-2 text-xs">
                <h3 className="font-display font-bold text-base text-[#171717]">{r.name}</h3>
                <p className="text-neutral-500">{r.cuisine}</p>
                <p className="text-neutral-500 truncate">{r.address}</p>
                <div className="pt-2 border-t border-neutral-100 flex justify-between font-semibold">
                  <span>Commission: {r.commission_pct}%</span>
                  <span>{r.orders_count} orders • {formatCurrency(r.total_sales)}</span>
                </div>
              </div>
            </div>

            <div className="px-4 pb-4 flex flex-wrap gap-2">
              {r.approval_status === 'PENDING' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleApproval(r.id, 'APPROVED')}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApproval(r.id, 'REJECTED')}
                    className="flex-1 py-2 rounded-xl bg-red-50 text-[#B71C1C] text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setSelected(r)}
                className="flex-1 py-2 rounded-xl bg-neutral-100 text-[#171717] text-xs font-bold inline-flex items-center justify-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" /> Profile
              </button>
              <button
                type="button"
                onClick={() => onOpenMenu(r.id)}
                className="flex-1 py-2 rounded-xl bg-red-50 text-[#B71C1C] text-xs font-bold inline-flex items-center justify-center gap-1"
              >
                <UtensilsCrossed className="w-3.5 h-3.5" /> Menu ({r.menu_count})
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Restaurant Modal */}
      <Modal open={showAdd} title="Onboard New Restaurant" onClose={() => setShowAdd(false)}>
        <form onSubmit={handleAddRestaurant} className="space-y-3 text-xs">
          <input required placeholder="Restaurant Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5" />
          <input required placeholder="Cuisine (e.g. North Indian, Biryani)" value={form.cuisine} onChange={(e) => setForm({ ...form, cuisine: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5" />
          <input required placeholder="Full Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Owner Name" value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} className="border border-neutral-200 rounded-xl px-3.5 py-2.5" />
            <input placeholder="Owner Phone" value={form.owner_phone} onChange={(e) => setForm({ ...form, owner_phone: e.target.value })} className="border border-neutral-200 rounded-xl px-3.5 py-2.5" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" placeholder="Commission %" value={form.commission_pct} onChange={(e) => setForm({ ...form, commission_pct: e.target.value })} className="border border-neutral-200 rounded-xl px-3.5 py-2.5" />
            <input placeholder="Opening Hours" value={form.opening_hours} onChange={(e) => setForm({ ...form, opening_hours: e.target.value })} className="border border-neutral-200 rounded-xl px-3.5 py-2.5" />
          </div>
          <button type="submit" className="w-full crimson-gradient text-white font-bold py-3 rounded-xl">Create Restaurant</button>
        </form>
      </Modal>

      {/* Restaurant Profile & Approval Modal */}
      <Modal open={Boolean(selected)} title={selected?.name || ''} subtitle={selected?.address} onClose={() => setSelected(null)}>
        {selected && (
          <form onSubmit={handleUpdateRestaurant} className="space-y-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-100 space-y-1">
              <p className="font-bold text-[#171717]">Compliance & Documents</p>
              <p>Owner: {selected.owner_name || 'Verified Partner'} • {selected.owner_phone || '—'}</p>
              <p>FSSAI: {selected.documents?.fssai || 'Verified'} • GST: {selected.documents?.gst || 'Verified'}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-neutral-500 block mb-1">Commission %</label>
                <input
                  type="number"
                  value={selected.commission_pct}
                  onChange={(e) => setSelected({ ...selected, commission_pct: e.target.value })}
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-neutral-500 block mb-1">Opening Hours</label>
                <input
                  type="text"
                  value={selected.opening_hours || ''}
                  onChange={(e) => setSelected({ ...selected, opening_hours: e.target.value })}
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 crimson-gradient text-white font-bold py-2.5 rounded-xl">Save Changes</button>
              <button
                type="button"
                onClick={() => handleApproval(selected.id, selected.approval_status === 'SUSPENDED' ? 'APPROVED' : 'SUSPENDED')}
                className="px-4 py-2.5 rounded-xl border border-red-200 text-[#B71C1C] font-bold"
              >
                {selected.approval_status === 'SUSPENDED' ? 'Re-approve' : 'Suspend'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

