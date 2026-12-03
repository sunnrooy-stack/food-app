export function normalizeEarnings(raw) {
  const summary = raw?.summary || {};
  return {
    period: raw?.period || 'daily',
    summary: {
      deliveries: Number(summary.deliveries) || 0,
      base_pay: Number(summary.base_pay) || 0,
      distance_bonus: Number(summary.distance_bonus) || 0,
      incentives: Number(summary.incentives) || 0,
      tips: Number(summary.tips) || 0,
      total_earnings: Number(summary.total_earnings) || 0,
      total_distance: Number(summary.total_distance) || 0,
      all_time_earnings: Number(summary.all_time_earnings) || 0,
    },
    orders: Array.isArray(raw?.orders) ? raw.orders : [],
  };
}

