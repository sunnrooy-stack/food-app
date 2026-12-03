const { Coupon } = require('./mongoSchemas');

function formatCoupon(c) {
  if (!c) return null;
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    description: c.description,
    discount_type: c.discountType,
    discount_value: c.discountValue,
    max_discount: c.maxDiscount,
    min_order_amount: c.minOrderAmount,
    valid_until: c.validUntil,
    badge_text: c.badgeText,
    usage_limit: c.usageLimit,
    used_count: c.usedCount,
    restaurant_id: c.restaurantId,
    is_active: Boolean(c.isActive),
  };
}

exports.listActive = async () => {
  const rows = await Coupon.find({ isActive: true }).sort({ id: -1 }).lean();
  return rows.map(formatCoupon);
};

exports.evaluate = async (code, itemTotal) => {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return { valid: false, message: 'Please enter a promo code.' };

  const coupon = await Coupon.findOne({ code: cleanCode, isActive: true }).lean();
  if (!coupon) {
    return { valid: false, message: 'Invalid or expired coupon code.' };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, message: 'This promo code has reached its redemption limit.' };
  }
  if (coupon.validUntil && new Date(coupon.validUntil).getTime() < Date.now() - 86400000) {
    return { valid: false, message: 'This promo code has expired.' };
  }
  if (Number(itemTotal) < Number(coupon.minOrderAmount || 0)) {
    return {
      valid: false,
      message: `Add ₹${Math.ceil(Number(coupon.minOrderAmount) - Number(itemTotal))} more to apply ${cleanCode}.`,
    };
  }

  let discount = 0;
  if (coupon.discountType === 'PERCENT') {
    discount = Math.round((Number(itemTotal) * Number(coupon.discountValue)) / 100);
    if (coupon.maxDiscount > 0) {
      discount = Math.min(discount, Number(coupon.maxDiscount));
    }
  } else {
    discount = Number(coupon.discountValue);
  }
  discount = Math.min(discount, Math.max(0, Number(itemTotal)));

  return {
    valid: true,
    discount,
    coupon: formatCoupon(coupon),
    message: `Promo ${cleanCode} applied! You saved ₹${discount}.`,
  };
};
