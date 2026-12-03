export function normalizeDriver(raw) {
  if (!raw) return null;
  return {
    id: raw.id,
    phone: raw.phone || '',
    full_name: raw.full_name || 'Delivery Partner',
    email: raw.email || '',
    city: raw.city || 'Bengaluru',
    profile_photo: raw.profile_photo || '',
    vehicle_type: raw.vehicle_type || 'Two-Wheeler',
    vehicle_model: raw.vehicle_model || '',
    vehicle_number: raw.vehicle_number || '',
    rc_number: raw.rc_number || '',
    license_number: raw.license_number || '',
    kyc_status: raw.kyc_status || 'NOT_SUBMITTED',
    rejection_reason: raw.rejection_reason || '',
    is_online: Boolean(raw.is_online),
    current_lat: Number(raw.current_lat) || 12.9716,
    current_lng: Number(raw.current_lng) || 77.5946,
    rating: Number(raw.rating) || 4.9,
    total_deliveries: Number(raw.total_deliveries) || 0,
  };
}

