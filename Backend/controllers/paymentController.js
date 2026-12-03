const CartModel = require('../models/cartModel');
const CouponModel = require('../models/couponModel');
const { Payment, Transaction, nextSequence } = require('../models/mongoSchemas');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const integrations = require('../services/integrationsService');
const { emitToAdmin } = require('../config/socket');

exports.getPublicConfig = asyncHandler(async (_req, res) => {
  const status = integrations.getIntegrationsStatus();
  res.json({
    success: true,
    configured: status.razorpay.configured,
    status: status.razorpay.status,
    razorpayKeyId: status.razorpay.keyId,
    integrations: status,
  });
});

exports.createRazorpayOrder = asyncHandler(async (req, res) => {
  const client = integrations.getRazorpayClient();
  if (!client) {
    throw new AppError(
      'Razorpay payment gateway is NOT CONFIGURED. Please set real RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Backend/.env or use Cash on Delivery.',
      503
    );
  }

  const { couponCode } = req.body;
  const cart = await CartModel.getCart(req.user.id);
  if (!cart.items.length) {
    throw new AppError('Your cart is empty.', 400);
  }

  let discount = 0;
  if (couponCode) {
    const evalResult = await CouponModel.evaluate(couponCode, cart.summary.itemTotal);
    if (evalResult.valid) {
      discount = evalResult.discount;
    }
  }

  const finalAmount = Math.max(1, cart.summary.grandTotal - discount);
  const amountPaise = Math.round(finalAmount * 100);
  const receipt = `rcpt_${req.user.id}_${Date.now()}`;

  const order = await client.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt,
    notes: { userId: String(req.user.id) },
  });

  await Payment.create({
    id: await nextSequence('payments'),
    userId: req.user.id,
    method: 'RAZORPAY',
    gateway: 'RAZORPAY',
    razorpayOrderId: order.id,
    amount: finalAmount,
    currency: order.currency,
    status: 'CREATED',
    meta: { receipt },
  });

  res.json({
    success: true,
    configured: true,
    keyId: process.env.RAZORPAY_KEY_ID.trim(),
    order: {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
    },
  });
});

exports.verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!integrations.isRazorpayConfigured()) {
    throw new AppError('Razorpay payment gateway is NOT CONFIGURED.', 503);
  }
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new AppError('razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.', 400);
  }

  const check = integrations.verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
  if (!check.ok) {
    await Payment.updateOne(
      { razorpayOrderId: razorpay_order_id, userId: req.user.id },
      { $set: { status: 'FAILED', razorpayPaymentId: razorpay_payment_id } }
    );
    throw new AppError(check.reason, 400);
  }

  const updatedPayment = await Payment.findOneAndUpdate(
    { razorpayOrderId: razorpay_order_id, userId: req.user.id },
    {
      $set: {
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        status: 'PAID',
        verifiedAt: new Date(),
      },
    },
    { returnDocument: 'after' }
  ).lean();

  if (updatedPayment) {
    const existingTxn = await Transaction.findOne({ referenceId: razorpay_payment_id }).lean();
    if (!existingTxn) {
      await Transaction.create({
        id: await nextSequence('transactions'),
        referenceId: razorpay_payment_id,
        type: 'ORDER_PAYMENT',
        userId: req.user.id,
        amount: updatedPayment.amount,
        status: 'SUCCESS',
        description: `Verified Razorpay payment (${razorpay_payment_id})`,
      });
    }
    emitToAdmin('admin:payment_updated', {
      paymentId: updatedPayment.id,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      status: 'PAID',
      amount: updatedPayment.amount,
    });
  }

  res.json({
    success: true,
    verified: true,
    razorpay_order_id,
    razorpay_payment_id,
  });
});

exports.verifyUpiId = asyncHandler(async (_req, _res) => {
  if (!integrations.isRazorpayConfigured()) {
    throw new AppError('Direct UPI verification is NOT CONFIGURED. Configure Razorpay credentials or choose Cash on Delivery.', 503);
  }
  throw new AppError('Please complete UPI payment directly inside Razorpay Checkout.', 400);
});
