import React, { useState, useEffect, useCallback } from 'react';
import { HelpCircle, ChevronDown, Send, MessageSquare, CheckCircle2 } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import EmptyState from '@components/EmptyState';
import { api } from '@frontend/services/api';
import { useAuth } from '@frontend/context/AuthContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

const FAQS = [
  {
    q: 'How do I track my live order?',
    a: 'Tap the live tracking bar at the bottom of the screen or visit Orders → Track Live to watch real-time kitchen updates and rider route.',
  },
  {
    q: 'Can I pay via UPI or Cash on Delivery?',
    a: 'Yes! On the Payment Methods screen you can choose UPI (GPay, PhonePe, Paytm), Cards/Netbanking via Razorpay, or Cash on Delivery.',
  },
  {
    q: 'How do I apply a coupon code?',
    a: 'Open your Cart or visit Offers & Coupons from the Home header or Profile menu, and tap Apply on any eligible coupon.',
  },
  {
    q: 'What if an item is missing or delayed?',
    a: 'Submit a support ticket below with your order details and our 24/7 customer care team will resolve or refund immediately.',
  },
];

export default function HelpSupportScreen() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useNetwork();
  const { params, navigate } = useNavigation();

  const [openFaq, setOpenFaq] = useState(0);
  const [tickets, setTickets] = useState([]);
  const [category, setCategory] = useState('Order Issue');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.listTickets();
      setTickets(res.tickets || []);
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate(SCREENS.LOGIN);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createTicket({
        order_id: params.orderId || null,
        category,
        subject,
        message,
      });
      setTickets((prev) => [res.ticket, ...prev]);
      setSubject('');
      setMessage('');
      showToast('Support ticket submitted!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not submit ticket', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader title="Help & Support" subtitle="24/7 Customer Care" />

      <div className="p-4 space-y-5">
        {/* FAQs */}
        <div className="bg-white rounded-3xl border border-neutral-100 shadow-xs overflow-hidden divide-y divide-neutral-100">
          <div className="px-4 py-3.5 bg-red-50/40 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#E53935]" />
            <h2 className="font-display font-bold text-sm text-[#171717]">
              Frequently Asked Questions
            </h2>
          </div>
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left"
                >
                  <span className="text-xs font-bold text-[#171717]">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-neutral-400 shrink-0 transition ${
                      isOpen ? 'rotate-180 text-[#E53935]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="text-xs text-neutral-600 mt-2 leading-relaxed animate-fade-in-up">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Submit Support Ticket */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#E53935]" />
            <h2 className="font-display font-bold text-sm text-[#171717]">Raise a Support Ticket</h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['Order Issue', 'Payment', 'App Feedback'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition ${
                  category === cat
                    ? 'crimson-gradient text-white border-transparent'
                    : 'bg-neutral-50 text-neutral-700 border-neutral-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief subject (e.g. Missing item in order)"
            className="w-full text-sm bg-neutral-50 border border-neutral-200 rounded-2xl px-3.5 py-2.5 focus:outline-none focus:border-[#E53935]"
          />

          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe how we can help you..."
            className="w-full text-sm bg-neutral-50 border border-neutral-200 rounded-2xl p-3.5 focus:outline-none focus:border-[#E53935]"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full crimson-gradient text-white font-bold text-sm py-3.5 rounded-2xl shadow-md shadow-[#E53935]/25 inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </form>

        {/* Past Tickets */}
        {isAuthenticated && (
          <div className="space-y-2.5">
            <h3 className="font-display font-bold text-sm text-[#171717] px-1">
              Your Recent Tickets ({tickets.length})
            </h3>
            {tickets.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="No support tickets"
                description="Everything looks smooth! Raise a ticket anytime if you need help."
              />
            ) : (
              tickets.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-2xl p-3.5 border border-neutral-100 shadow-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#171717]">{t.subject}</span>
                    <span className="text-[10px] font-extrabold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500">{t.message}</p>
                  <p className="text-[10px] text-neutral-400">
                    {t.category} • {new Date(t.created_at).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

