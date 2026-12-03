const AddressModel = require('../models/addressModel');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

exports.listAddresses = asyncHandler(async (req, res) => {
  const addresses = await AddressModel.listByUser(req.user.id);
  res.json({ success: true, addresses });
});

exports.createAddress = asyncHandler(async (req, res) => {
  const { label, recipient_name, phone, full_address, landmark, city, pincode, lat, lng, is_default } = req.body;
  if (!full_address || !String(full_address).trim()) {
    throw new AppError('Full delivery address is required.', 400);
  }
  if (!city || !String(city).trim()) {
    throw new AppError('City is required.', 400);
  }

  const address = await AddressModel.create(req.user.id, {
    label: label || 'Home',
    recipient_name: recipient_name || req.user.name,
    phone: phone || req.user.phone,
    full_address: String(full_address).trim(),
    landmark: String(landmark || '').trim(),
    city: String(city).trim(),
    pincode: String(pincode || '').trim(),
    lat,
    lng,
    is_default: Boolean(is_default),
  });

  res.status(201).json({ success: true, message: 'Address saved.', address });
});

exports.updateAddress = asyncHandler(async (req, res) => {
  const address = await AddressModel.update(Number(req.params.id), req.user.id, req.body);
  if (!address) {
    throw new AppError('Address not found.', 404);
  }
  res.json({ success: true, message: 'Address updated.', address });
});

exports.setDefaultAddress = asyncHandler(async (req, res) => {
  const address = await AddressModel.setDefault(Number(req.params.id), req.user.id);
  if (!address) {
    throw new AppError('Address not found.', 404);
  }
  res.json({ success: true, message: 'Default delivery address updated.', address });
});

exports.deleteAddress = asyncHandler(async (req, res) => {
  const deleted = await AddressModel.remove(Number(req.params.id), req.user.id);
  if (!deleted) {
    throw new AppError('Address not found.', 404);
  }
  res.json({ success: true, message: 'Address deleted.' });
});
