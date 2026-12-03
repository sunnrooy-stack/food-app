import React, { useState, useEffect, useCallback } from 'react';
import { Send, MessageSquare, BellRing } from 'lucide-react';
import StatusBadge from '@components/StatusBadge';
import { adminApi } from '@api/adminApi';
import { useToast } from '@hooks/useToast';
import { formatDateTime } from '@utils/formatters';

export default function SupportNotificationsPage() {
  const { showToast } = useToast();
  const [customerTickets, setCustomerTickets] = useState([]);
  const [driverTickets, setDriverTickets] = useState([]);
  const [broadcasts, setBroadcasts] = useState([]);
  const [replyText, setReplyText] = useState({});
  const [broadcastForm, setBroadcastForm] = useState({
    target_audience: 'ALL',
    title: '',
    message: '',
  });

  const load = useCallback(async () => {
    const [supRes, bRes] = await Promise.all([adminApi.listSupport(), adminApi.listBroadcasts()]);
    setCustomerTickets(supRes.customerTickets || []);
    setDriverTickets(supRes.driverTickets || []);
    setBroadcasts(bRes.broadcasts || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.sendBroadcast(broadcastForm);
      showToast(res.message, 'success');
      setBroadcastForm({ target_audience: 'ALL', title: '', message: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReply = async (source, id) => {
    const key = `${source}-${id}`;
    const text = replyText[key];
    if (!text?.trim()) return;
    try {
      await adminApi.replySupportTicket(source, id, text, 'RESOLVED');
      showToast('Reply sent!', 'success');
      setReplyText((prev) => ({ ...prev, [key]: '' }));
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const allTickets = [...customerTickets, ...driverTickets];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: Broadcast Notifications */}
      <div className="space-y-5">
        <form onSubmit={handleBroadcast} className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-3.5 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-[#E53935]" />
            <h3 className="font-display font-bold text-sm text-[#171717]">Send Push Notification</h3>
          </div>
          <select
            value={broadcastForm.target_audience}
            onChange={(e) => setBroadcastForm({ ...broadcastForm, target_audience: e.target.value })}
            className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 font-bold"
          >
            <option value="ALL">All Users (Customers + Drivers)</option>
            <option value="CUSTOMERS">Customers Only</option>
            <option value="DRIVERS">Drivers Only</option>
            <option value="RESTAURANTS">Restaurants Only</option>
          </select>
          <input
            required
            placeholder="Notification Title"
            value={broadcastForm.title}
            onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })}
            className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5"
          />
          <textarea
            rows={3}
            required
            placeholder="Message content..."
            value={broadcastForm.message}
            onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
            className="w-full border border-neutral-200 rounded-xl p-3.5"
          />
          <button type="submit" className="w-full crimson-gradient text-white font-bold py-3 rounded-xl inline-flex items-center justify-center gap-1.5">
            <Send className="w-4 h-4" /> Send Broadcast
          </button>
        </form>

        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-3 text-xs shadow-xs">
          <h4 className="font-display font-bold text-sm text-[#171717]">Notification History ({broadcasts.length})</h4>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {broadcasts.map((b) => (
              <div key={b.id} className="p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                <div className="flex justify-between font-bold">
                  <span>{b.title}</span>
                  <span className="text-[10px] text-[#B71C1C]">{b.target_audience}</span>
                </div>
                <p className="text-neutral-600 mt-0.5">{b.message}</p>
                <p className="text-[10px] text-neutral-400 mt-1">{b.recipients_count} sent • {formatDateTime(b.created_at)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Customer & Driver Support Tickets */}
      <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-4 shadow-xs">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#E53935]" />
          <h3 className="font-display font-bold text-sm text-[#171717]">
            Support Tickets & Complaints ({allTickets.length})
          </h3>
        </div>

        <div className="space-y-3">
          {allTickets.length === 0 ? (
            <p className="text-xs text-neutral-400 py-8 text-center">No support tickets submitted yet.</p>
          ) : (
            allTickets.map((t) => {
              const key = `${t.source}-${t.id}`;
              return (
                <div key={key} className="p-4 rounded-2xl border border-neutral-200 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-extrabold bg-red-50 text-[#B71C1C] px-2 py-0.5 rounded-full">
                          {t.source}
                        </span>
                        <span className="font-bold text-sm text-[#171717]">{t.subject}</span>
                      </div>
                      <p className="text-neutral-500 mt-0.5">
                        {t.user_name} (+91 {t.user_phone}) • {t.category}
                      </p>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>

                  <p className="text-neutral-700 bg-neutral-50 p-3 rounded-xl">{t.message}</p>

                  {t.admin_reply ? (
                    <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-emerald-900">
                      <strong>Admin Reply:</strong> {t.admin_reply}
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={replyText[key] || ''}
                        onChange={(e) => setReplyText((prev) => ({ ...prev, [key]: e.target.value }))}
                        placeholder="Write admin response..."
                        className="flex-1 border border-neutral-200 rounded-xl px-3 py-2"
                      />
                      <button
                        type="button"
                        onClick={() => handleReply(t.source, t.id)}
                        className="px-4 py-2 rounded-xl crimson-gradient text-white font-bold"
                      >
                        Reply & Resolve
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

