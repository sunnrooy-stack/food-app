const { Notification, nextSequence } = require('./mongoSchemas');

function formatNotification(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    user_id: doc.recipientId,
    driver_id: doc.recipientId,
    recipient_type: doc.recipientType,
    recipient_id: doc.recipientId,
    title: doc.title,
    message: doc.message,
    type: doc.type,
    order_id: doc.orderId,
    is_read: Boolean(doc.isRead),
    created_at: doc.createdAt,
  };
}

exports.create = async (recipientId, { title, message, type = 'ORDER', order_id = null, recipient_type = 'CUSTOMER' }) => {
  const doc = await Notification.create({
    id: await nextSequence('notifications'),
    recipientType: recipient_type,
    recipientId: Number(recipientId),
    title,
    message,
    type,
    orderId: order_id ? Number(order_id) : null,
    isRead: false,
  });
  return formatNotification(doc);
};

exports.listByUser = async (userId, recipientType = 'CUSTOMER') => {
  const rows = await Notification.find({ recipientType, recipientId: Number(userId) })
    .sort({ id: -1 })
    .limit(50)
    .lean();
  const unreadCount = rows.filter((r) => !r.isRead).length;
  return {
    notifications: rows.map(formatNotification),
    unreadCount,
  };
};

exports.markRead = async (userId, notifId, recipientType = 'CUSTOMER') => {
  await Notification.updateOne(
    { id: Number(notifId), recipientType, recipientId: Number(userId) },
    { $set: { isRead: true } }
  );
  return exports.listByUser(userId, recipientType);
};

exports.markAllRead = async (userId, recipientType = 'CUSTOMER') => {
  await Notification.updateMany(
    { recipientType, recipientId: Number(userId), isRead: false },
    { $set: { isRead: true } }
  );
  return exports.listByUser(userId, recipientType);
};
