import React, { useState, useEffect, useCallback } from 'react';
import { HelpCircle, ChevronDown, Send, MessageSquare } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import StatusPill from '@components/StatusPill';
import { driverApi } from '@api/driverApi';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { formatDateTime } from '@utils/formatters';

const FAQS = [
  {
    q: 'Why can I not switch Online?',
    a: 'Only admin-approved partners can go online. Check Admin Approval Status in your Profile to ensure all 5 KYC documents & vehicle RC are approved.',
  },
  {
    q: 'What if the customer does not share the Delivery OTP?',
    a: 'Ask the customer to check their Order Details / Live Tracking screen. Never mark a trip complete without confirming the 4-digit handover OTP.',
  },
  {
    q: 'When are trip earnings settled to my bank?',
    a: 'Trip earnings credit immediately to your Driver Wallet upon OTP completion, and you can withdraw anytime via IMPS in Payment History.',
  },
];

export default function SupportHelpScreen() {
  const { showToast } = useNetworkStatus();
  const [openIdx, setOpenIdx] = useState(0);
  const [tickets, setTickets] = useState([]);
  const [category, setCategory] = useState('Delivery Issue');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await driverApi.getSupportTickets();
      setTickets(res.tickets || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await driverApi.createSupportTicket({ category, subject, message });
      setTickets((prev) => [res.ticket, ...prev]);
      setSubject('');
      setMessage('');
      showToast('Partner support ticket created!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not submit ticket', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader title="Partner Support & Help" subtitle="24/7 Rider Assistance" />

      <div className="p-4 space-y-5">
        <div className="bg-white rounded-3xl border border-neutral-100 overflow-hidden divide-y divide-neutral-100">
          <div className="px-4 py-3.5 bg-red-50/50 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#E53935]" />
            <h2 className="font-display font-bold text-sm text-[#171717]">Partner FAQs</h2>
          </div>
          {FAQS.map((item, idx) => {
            const open = openIdx === idx;
            return (
              <div key={item.q} className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? -1 : idx)}
                  className="w-full flex items-center justify-between gap-2 text-left"
                >
                  <span className="text-xs font-bold text-[#171717]">{item.q}</span>
                  <ChevronDown className={`w-4 h-4 text-neutral-400 transition ${open ? 'rotate-180 text-[#E53935]' : ''}`} />
                </button>
                {open && <p className="text-xs text-neutral-600 mt-2 leading-relaxed">{item.a}</p>}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-4 border border-neutral-100 space-y-3.5">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#E53935]" />
            <h2 className="font-display font-bold text-sm text-[#171717]">Raise Support Ticket</h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['Delivery Issue', 'KYC / Docs', 'Payout'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`py-2 rounded-xl text-[11px] font-bold border transition ${
                  category === c
                    ? 'crimson-gradient text-white border-transparent'
                    : 'bg-neutral-50 text-neutral-700 border-neutral-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Issue summary"
            className="w-full text-sm bg-neutral-50 border border-neutral-200 rounded-2xl px-3.5 py-2.5 focus:outline-none focus:border-[#E53935]"
          />

          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your issue..."
            className="w-full text-sm bg-neutral-50 border border-neutral-200 rounded-2xl p-3.5 focus:outline-none focus:border-[#E53935]"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full crimson-gradient text-white font-bold text-sm py-3.5 rounded-2xl shadow-md shadow-[#E53935]/25 inline-flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </form>

        {tickets.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="font-display font-bold text-sm text-[#171717] px-1">
              Recent Tickets ({tickets.length})
            </h3>
            {tickets.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl p-3.5 border border-neutral-100 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#171717]">{t.subject}</span>
                  <StatusPill status={t.status} />
                </div>
                <p className="text-xs text-neutral-500">{t.message}</p>
                <p className="text-[10px] text-neutral-400">
                  {t.category} • {formatDateTime(t.created_at)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

