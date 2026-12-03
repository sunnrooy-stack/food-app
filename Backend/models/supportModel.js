const { SupportTicket, nextSequence } = require('./mongoSchemas');

function formatTicket(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    source: doc.source,
    user_id: doc.userId,
    driver_id: doc.driverId,
    order_id: doc.orderId,
    category: doc.category,
    subject: doc.subject,
    message: doc.message,
    status: doc.status,
    admin_reply: doc.adminReply,
    replied_at: doc.repliedAt,
    created_at: doc.createdAt,
  };
}

exports.listByUser = async (userId) => {
  const rows = await SupportTicket.find({ source: 'CUSTOMER', userId: Number(userId) }).sort({ id: -1 }).lean();
  return rows.map(formatTicket);
};

exports.create = async (userId, { order_id = null, category = 'Order Issue', subject, message }) => {
  const doc = await SupportTicket.create({
    id: await nextSequence('supportTickets'),
    source: 'CUSTOMER',
    userId: Number(userId),
    orderId: order_id ? Number(order_id) : null,
    category,
    subject,
    message,
    status: 'OPEN',
  });
  return formatTicket(doc);
};

exports.listByDriver = async (driverId) => {
  const rows = await SupportTicket.find({ source: 'DRIVER', driverId: Number(driverId) }).sort({ id: -1 }).lean();
  return rows.map(formatTicket);
};

exports.createDriverTicket = async (driverId, { order_id = null, category = 'Delivery Issue', subject, message }) => {
  const doc = await SupportTicket.create({
    id: await nextSequence('supportTickets'),
    source: 'DRIVER',
    driverId: Number(driverId),
    orderId: order_id ? Number(order_id) : null,
    category,
    subject,
    message,
    status: 'OPEN',
  });
  return formatTicket(doc);
};
