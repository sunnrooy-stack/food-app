import React, { useState, useEffect, useCallback } from 'react';
import { Search, Eye, UserCheck, RotateCcw } from 'lucide-react';
import StatusBadge from '@components/StatusBadge';
import Modal from '@components/Modal';
import { adminApi } from '@api/adminApi';
import { useToast } from '@hooks/useToast';
import { ORDER_STATUSES } from '@utils/constants';
import { formatCurrency, formatDateTime } from '@utils/formatters';

export default function OrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [approvedDrivers, setApprovedDrivers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [assignDriverId, setAssignDriverId] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, drvRes] = await Promise.all([
        adminApi.listOrders({ status: statusFilter, q: query }),
        adminApi.listDrivers({ filter: 'APPROVED' }),
      ]);
      setOrders(ordRes.orders || []);
      setApprovedDrivers(drvRes.drivers || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetails = async (id) => {
    const res = await adminApi.getOrderDetails(id);
    setSelectedOrder(res.order);
    setAssignDriverId(res.order.driver_id ? String(res.order.driver_id) : '');
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      const res = await adminApi.updateOrderStatus(orderId, nextStatus);
      setSelectedOrder(res.order);
      showToast(res.message, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAssignDriver = async () => {
    if (!assignDriverId) return;
    try {
      const res = await adminApi.assignDriver(selectedOrder.id, Number(assignDriverId));
      setSelectedOrder(res.order);
      showToast(res.message, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRefund = async () => {
    try {
      const res = await adminApi.processRefund(
        selectedOrder.id,
        selectedOrder.total_amount,
        refundReason || 'Customer requested refund'
      );
      setSelectedOrder(res.order);
      setRefundReason('');
      showToast(res.message, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Filters & Search */}
      <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="flex items-center gap-2 bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2 flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#E53935]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order #, customer, phone, restaurant..."
              className="flex-1 bg-transparent text-sm focus:outline-none"
            />
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {['ALL', ...ORDER_STATUSES].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                statusFilter === s
                  ? 'crimson-gradient text-white shadow-sm'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Restaurant</th>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-neutral-400">Loading orders...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-neutral-400">No orders match filter.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-[#171717]">
                      {o.order_number}
                      <p className="text-[10px] font-sans text-neutral-400 font-normal">
                        {formatDateTime(o.created_at)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#171717]">{o.customer_name}</p>
                      <p className="text-[11px] text-neutral-500">{o.customer_phone}</p>
                    </td>
                    <td className="px-4 py-3 font-medium">{o.restaurant_name}</td>
                    <td className="px-4 py-3">
                      {o.driver_name ? (
                        <span className="font-semibold text-emerald-700">{o.driver_name}</span>
                      ) : (
                        <span className="text-amber-600 font-semibold">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold">{o.payment_method}</span>
                      {o.refund_status && <p className="text-[10px] text-[#B71C1C]">Refund: {o.refund_status}</p>}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-[#B71C1C]">{formatCurrency(o.total_amount)}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openDetails(o.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 text-[#B71C1C] font-bold hover:bg-[#E53935] hover:text-white transition"
                      >
                        <Eye className="w-3.5 h-3.5" /> Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        title={`Order ${selectedOrder?.order_number || ''}`}
        subtitle={`${selectedOrder?.restaurant_name || ''} • ${formatDateTime(selectedOrder?.created_at)}`}
        onClose={() => setSelectedOrder(null)}
      >
        {selectedOrder && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-100">
                <p className="font-bold uppercase text-[10px] text-neutral-400">Customer</p>
                <p className="font-bold text-sm text-[#171717] mt-1">{selectedOrder.customer_name}</p>
                <p className="text-neutral-600">{selectedOrder.customer_phone}</p>
                <p className="text-neutral-500 mt-1">{selectedOrder.address?.full_address}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-100">
                <p className="font-bold uppercase text-[10px] text-neutral-400">Restaurant</p>
                <p className="font-bold text-sm text-[#171717] mt-1">{selectedOrder.restaurant_name}</p>
                <p className="text-neutral-500 mt-1">{selectedOrder.restaurant_address}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-100">
                <p className="font-bold uppercase text-[10px] text-neutral-400">Assigned Driver</p>
                <p className="font-bold text-sm text-[#171717] mt-1">
                  {selectedOrder.driver_name || 'Not Assigned'}
                </p>
                <p className="text-neutral-600">{selectedOrder.driver_phone || '—'}</p>
                <p className="text-neutral-500 mt-1">{selectedOrder.driver_vehicle || ''}</p>
              </div>
            </div>

            {/* Order Items */}
            <div className="border border-neutral-200 rounded-2xl p-4 space-y-2">
              <p className="font-bold text-sm text-[#171717]">Items & Bill</p>
              {selectedOrder.items?.map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>{it.quantity} × {it.name}</span>
                  <span className="font-bold">{formatCurrency(it.line_total)}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-neutral-100 flex justify-between font-extrabold text-sm text-[#B71C1C]">
                <span>Total ({selectedOrder.payment_method})</span>
                <span>{formatCurrency(selectedOrder.total_amount)}</span>
              </div>
            </div>

            {/* Manual Driver Assignment & Status Control */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl border border-neutral-200 space-y-2.5">
                <label className="font-bold text-xs text-[#171717] block">Manual Driver Assignment</label>
                <select
                  value={assignDriverId}
                  onChange={(e) => setAssignDriverId(e.target.value)}
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="">Select approved driver...</option>
                  {approvedDrivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.full_name} ({d.is_online ? 'ONLINE' : 'OFFLINE'}) - {d.vehicle_number}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAssignDriver}
                  className="w-full crimson-gradient text-white font-bold py-2.5 rounded-xl inline-flex items-center justify-center gap-1.5"
                >
                  <UserCheck className="w-4 h-4" /> Assign Driver
                </button>
              </div>

              <div className="p-4 rounded-2xl border border-neutral-200 space-y-2.5">
                <label className="font-bold text-xs text-[#171717] block">Update Order Status</label>
                <select
                  value={selectedOrder.status}
                  onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2 text-xs font-bold"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="Refund reason (optional)"
                    className="flex-1 border border-neutral-200 rounded-xl px-2.5 py-2"
                  />
                  <button
                    type="button"
                    onClick={handleRefund}
                    className="px-3 py-2 rounded-xl bg-neutral-900 text-white font-bold inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Refund
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

