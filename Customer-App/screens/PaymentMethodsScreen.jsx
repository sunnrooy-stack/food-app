import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Banknote,
  ShieldCheck,
  CheckCircle2,
  Lock,
  AlertCircle,
} from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import { api } from '@frontend/services/api';
import { useCart } from '@frontend/context/CartContext';
import { useAuth } from '@frontend/context/AuthContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

function loadRazorpayCheckoutScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PaymentMethodsScreen() {
  const {
    finalPayable,
    appliedCoupon,
    deliveryInstructions,
    refreshCart,
    removeCoupon,
    setActiveOrder,
    refreshActiveOrderAndNotifs,
  } = useCart();
  const { user } = useAuth();
  const { showToast } = useNetwork();
  const { params, resetTo } = useNavigation();

  const [gatewayConfig, setGatewayConfig] = useState({ configured: false, status: 'NOT CONFIGURED', keyId: null });
  const [method, setMethod] = useState('COD');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    api
      .getPaymentConfig()
      .then((res) => {
        setGatewayConfig({
          configured: Boolean(res.configured),
          status: res.status || (res.configured ? 'CONFIGURED' : 'NOT CONFIGURED'),
          keyId: res.razorpayKeyId || null,
        });
        if (res.configured) {
          setMethod('RAZORPAY');
        }
      })
      .catch(() => {
        setGatewayConfig({ configured: false, status: 'NOT CONFIGURED', keyId: null });
      });
  }, []);

  const submitFinalOrder = async ({ paymentMethod, razorpayOrderId = '', razorpayPaymentId = '' }) => {
    const idempotencyKey = `ord_${user?.id || 'u'}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const res = await api.placeOrder({
      addressId: params.addressId,
      couponCode: appliedCoupon?.code || '',
      paymentMethod,
      deliveryInstructions,
      razorpayOrderId,
      razorpayPaymentId,
      idempotencyKey,
    });
    removeCoupon();
    setActiveOrder(res.order);
    await Promise.all([refreshCart(), refreshActiveOrderAndNotifs()]);
    resetTo(SCREENS.ORDER_SUCCESS, { order: res.order });
  };

  const handlePayNow = async () => {
    setPlacing(true);
    try {
      if (method === 'COD') {
        await submitFinalOrder({ paymentMethod: 'COD' });
        return;
      }

      if (method === 'RAZORPAY') {
        if (!gatewayConfig.configured) {
          showToast('Razorpay is NOT CONFIGURED. Please choose Cash on Delivery.', 'error');
          return;
        }
        const loaded = await loadRazorpayCheckoutScript();
        if (!loaded || !window.Razorpay) {
          showToast('Unable to load official Razorpay SDK. Check your internet connection.', 'error');
          return;
        }

        const orderRes = await api.createRazorpayOrder(appliedCoupon?.code || '');
        const rzp = new window.Razorpay({
          key: orderRes.keyId,
          amount: orderRes.order.amount,
          currency: orderRes.order.currency,
          name: 'CrimsonBite',
          description: 'Food Order Payment',
          order_id: orderRes.order.id,
          prefill: {
            name: user?.name || '',
            email: user?.email || '',
            contact: user?.phone || '',
          },
          theme: { color: '#E53935' },
          handler: async (response) => {
            try {
              await api.verifyRazorpayPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              await submitFinalOrder({
                paymentMethod: 'RAZORPAY',
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
              });
            } catch (err) {
              showToast(err.message || 'Razorpay signature verification failed.', 'error');
            } finally {
              setPlacing(false);
            }
          },
          modal: {
            ondismiss: () => setPlacing(false),
          },
        });
        rzp.open();
        return;
      }
    } catch (err) {
      showToast(err.message || 'Payment could not be completed', 'error');
    } finally {
      if (method === 'COD') setPlacing(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-32">
      <MobileHeader title="Payment Methods" subtitle={`Amount Payable: ₹${finalPayable}`} />

      <div className="p-4 space-y-4">
        {/* Razorpay Official Gateway Option */}
        <div
          className={`bg-white rounded-3xl p-4 border transition shadow-xs ${
            method === 'RAZORPAY' ? 'border-[#E53935] ring-2 ring-red-100' : 'border-neutral-100'
          } ${!gatewayConfig.configured ? 'opacity-80' : ''}`}
        >
          <button
            type="button"
            disabled={!gatewayConfig.configured}
            onClick={() => gatewayConfig.configured && setMethod('RAZORPAY')}
            className="w-full flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display font-bold text-sm text-[#171717]">
                    Razorpay Online Payment
                  </h3>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      gatewayConfig.configured
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {gatewayConfig.status}
                  </span>
                </div>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {gatewayConfig.configured
                    ? 'Cards, UPI, Netbanking & Wallets via official Razorpay Checkout'
                    : 'Razorpay credentials are not configured on backend (.env).'}
                </p>
              </div>
            </div>
            <CheckCircle2
              className={`w-5 h-5 ${method === 'RAZORPAY' ? 'text-[#E53935]' : 'text-neutral-300'}`}
            />
          </button>

          {!gatewayConfig.configured && (
            <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2 text-[11px] text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Online Razorpay checkout is NOT CONFIGURED. Use Cash on Delivery or configure RAZORPAY_KEY_ID &amp; RAZORPAY_KEY_SECRET.</span>
            </div>
          )}
        </div>

        {/* Cash on Delivery */}
        <div
          className={`bg-white rounded-3xl p-4 border transition shadow-xs ${
            method === 'COD' ? 'border-[#E53935] ring-2 ring-red-100' : 'border-neutral-100'
          }`}
        >
          <button
            type="button"
            onClick={() => setMethod('COD')}
            className="w-full flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center">
                <Banknote className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-[#171717]">
                  Cash on Delivery (COD)
                </h3>
                <p className="text-xs text-neutral-500">
                  Pay at your doorstep upon verified delivery OTP
                </p>
              </div>
            </div>
            <CheckCircle2
              className={`w-5 h-5 ${method === 'COD' ? 'text-[#E53935]' : 'text-neutral-300'}`}
            />
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-xs text-neutral-500 pt-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Real backend transaction tracking • Zero simulated payments
        </div>
      </div>

      {/* Fixed Pay CTA */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 z-30 shadow-[0_-6px_24px_rgba(0,0,0,0.06)]">
        <button
          type="button"
          disabled={placing}
          onClick={handlePayNow}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 px-5 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.98] transition"
        >
          <Lock className="w-4 h-4" />
          {placing
            ? 'Processing Order...'
            : method === 'COD'
            ? `Place COD Order • ₹${finalPayable}`
            : `Pay with Razorpay • ₹${finalPayable}`}
        </button>
      </div>
    </div>
  );
}
