const CouponModel = require('../models/couponModel');
const CartModel = require('../models/cartModel');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

exports.listCoupons = asyncHandler(async (_req, res) => {
  const coupons = await CouponModel.listActive();
  res.json({ success: true, coupons });
});

exports.validateCoupon = asyncHandler(async (req, res) => {
  const { code } = req.body;
  if (!code || !String(code).trim()) {
    throw new AppError('Please enter a coupon code.', 400);
  }

  const cart = await CartModel.getCart(req.user.id);
  const evaluation = await CouponModel.evaluate(code, cart.summary.itemTotal);

  if (!evaluation.valid) {
    throw new AppError(evaluation.message, 400);
  }

  res.json({
    success: true,
    valid: true,
    discount: evaluation.discount,
    coupon: evaluation.coupon,
    message: evaluation.message,
  });
});
