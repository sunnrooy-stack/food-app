export function normalizeOrderRequest(raw) {
  if (!raw) return null;
  return {
    id: raw.id,
    order_number: raw.order_number,
    restaurant_name: raw.restaurant_name,
    restaurant_address: raw.restaurant_address,
    restaurant_lat: Number(raw.restaurant_lat) || 12.9784,
    restaurant_lng: Number(raw.restaurant_lng) || 77.6408,
    customer_name: raw.customer_name || 'Customer',
    customer_phone: raw.customer_phone || '',
    customer_address: raw.customer_address || '',
    customer_landmark: raw.customer_landmark || '',
    customer_lat: Number(raw.customer_lat) || 12.9716,
    customer_lng: Number(raw.customer_lng) || 77.5946,
    items: Array.isArray(raw.items) ? raw.items : [],
    items_count: Number(raw.items_count) || 1,
    total_amount: Number(raw.total_amount) || 0,
    payment_method: raw.payment_method || 'UPI',
    status: raw.status || 'CONFIRMED',
    distance_km: Number(raw.distance_km) || 2.5,
    eta_minutes: Number(raw.eta_minutes) || 22,
    driver_earning: Number(raw.driver_earning) || 60,
    delivery_instructions: raw.delivery_instructions || '',
    delivery_otp: raw.delivery_otp || '',
    picked_up_at: raw.picked_up_at || null,
    delivered_at: raw.delivered_at || null,
    created_at: raw.created_at,
  };
}

