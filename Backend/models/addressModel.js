const { Address, nextSequence } = require('./mongoSchemas');

function formatAddress(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    user_id: doc.userId,
    label: doc.label,
    recipient_name: doc.recipientName,
    phone: doc.phone,
    house_flat_no: doc.houseFlatNo || '',
    floor_no: doc.floorNo || '',
    block_tower: doc.blockTower || '',
    building_name: doc.buildingName || '',
    street_name: doc.streetName || '',
    area_locality: doc.areaLocality || '',
    full_address: doc.fullAddress,
    landmark: doc.landmark,
    city: doc.city,
    state: doc.state || '',
    pincode: doc.pincode,
    delivery_instructions: doc.deliveryInstructions || '',
    lat: doc.lat,
    lng: doc.lng,
    is_default: Boolean(doc.isDefault),
    created_at: doc.createdAt,
  };
}

exports.listByUser = async (userId) => {
  const rows = await Address.find({ userId: Number(userId) }).sort({ isDefault: -1, id: -1 }).lean();
  return rows.map(formatAddress);
};

exports.findByIdForUser = async (addressId, userId) => {
  const doc = await Address.findOne({ id: Number(addressId), userId: Number(userId) }).lean();
  return formatAddress(doc);
};

exports.create = async (userId, payload) => {
  if (payload.is_default) {
    await Address.updateMany({ userId: Number(userId) }, { $set: { isDefault: false } });
  }
  const count = await Address.countDocuments({ userId: Number(userId) });
  const doc = await Address.create({
    id: await nextSequence('addresses'),
    userId: Number(userId),
    label: payload.label || 'Home',
    recipientName: payload.recipient_name || '',
    phone: payload.phone || '',
    houseFlatNo: payload.house_flat_no || '',
    floorNo: payload.floor_no || '',
    blockTower: payload.block_tower || '',
    buildingName: payload.building_name || '',
    streetName: payload.street_name || '',
    areaLocality: payload.area_locality || '',
    fullAddress: payload.full_address,
    landmark: payload.landmark || '',
    city: payload.city || '',
    state: payload.state || '',
    pincode: payload.pincode || '',
    deliveryInstructions: payload.delivery_instructions || '',
    lat: payload.lat !== undefined ? Number(payload.lat) : null,
    lng: payload.lng !== undefined ? Number(payload.lng) : null,
    isDefault: Boolean(payload.is_default || count === 0),
  });
  return formatAddress(doc);
};

exports.update = async (addressId, userId, payload) => {
  const doc = await Address.findOne({ id: Number(addressId), userId: Number(userId) });
  if (!doc) return null;
  if (payload.is_default) {
    await Address.updateMany({ userId: Number(userId) }, { $set: { isDefault: false } });
    doc.isDefault = true;
  }
  if (payload.label !== undefined) doc.label = payload.label;
  if (payload.recipient_name !== undefined) doc.recipientName = payload.recipient_name;
  if (payload.phone !== undefined) doc.phone = payload.phone;
  if (payload.house_flat_no !== undefined) doc.houseFlatNo = payload.house_flat_no;
  if (payload.floor_no !== undefined) doc.floorNo = payload.floor_no;
  if (payload.block_tower !== undefined) doc.blockTower = payload.block_tower;
  if (payload.building_name !== undefined) doc.buildingName = payload.building_name;
  if (payload.street_name !== undefined) doc.streetName = payload.street_name;
  if (payload.area_locality !== undefined) doc.areaLocality = payload.area_locality;
  if (payload.full_address !== undefined) doc.fullAddress = payload.full_address;
  if (payload.landmark !== undefined) doc.landmark = payload.landmark;
  if (payload.city !== undefined) doc.city = payload.city;
  if (payload.state !== undefined) doc.state = payload.state;
  if (payload.pincode !== undefined) doc.pincode = payload.pincode;
  if (payload.delivery_instructions !== undefined) doc.deliveryInstructions = payload.delivery_instructions;
  if (payload.lat !== undefined) doc.lat = payload.lat === null ? null : Number(payload.lat);
  if (payload.lng !== undefined) doc.lng = payload.lng === null ? null : Number(payload.lng);
  await doc.save();
  return formatAddress(doc);
};

exports.setDefault = async (addressId, userId) => {
  const existing = await Address.findOne({ id: Number(addressId), userId: Number(userId) });
  if (!existing) return null;
  await Address.updateMany({ userId: Number(userId) }, { $set: { isDefault: false } });
  existing.isDefault = true;
  await existing.save();
  return formatAddress(existing);
};

exports.remove = async (addressId, userId) => {
  const res = await Address.deleteOne({ id: Number(addressId), userId: Number(userId) });
  return res.deletedCount > 0;
};
