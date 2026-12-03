const SupportModel = require('../models/supportModel');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

exports.listTickets = asyncHandler(async (req, res) => {
  const tickets = await SupportModel.listByUser(req.user.id);
  res.json({ success: true, tickets });
});

exports.createTicket = asyncHandler(async (req, res) => {
  const { order_id, category, subject, message } = req.body;
  if (!subject || !String(subject).trim()) {
    throw new AppError('Please enter a subject.', 400);
  }
  if (!message || !String(message).trim()) {
    throw new AppError('Please describe your issue.', 400);
  }

  const ticket = await SupportModel.create(req.user.id, {
    order_id: order_id ? Number(order_id) : null,
    category: category || 'Order Issue',
    subject: String(subject).trim(),
    message: String(message).trim(),
  });

  res.status(201).json({
    success: true,
    message: 'Support ticket submitted. Our team will respond shortly.',
    ticket,
  });
});
