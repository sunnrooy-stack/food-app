const NotificationModel = require('../models/notificationModel');
const { asyncHandler } = require('../middleware/errorHandler');

exports.listNotifications = asyncHandler(async (req, res) => {
  const data = await NotificationModel.listByUser(req.user.id, 'CUSTOMER');
  res.json({ success: true, ...data });
});

exports.markRead = asyncHandler(async (req, res) => {
  const data = await NotificationModel.markRead(req.user.id, Number(req.params.id), 'CUSTOMER');
  res.json({ success: true, ...data });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  const data = await NotificationModel.markAllRead(req.user.id, 'CUSTOMER');
  res.json({ success: true, ...data });
});
