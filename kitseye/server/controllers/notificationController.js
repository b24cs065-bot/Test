const Notification = require('../models/Notification');
const { asyncHandler } = require('../middleware/errorHandler');

const getNotifications = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Number(req.query.limit) || 25);
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({
      recipientId: req.user._id,
      collegeId: req.collegeId,
    })
      .sort({ createdAt: -1 })
      .limit(limit),
    Notification.countDocuments({
      recipientId: req.user._id,
      collegeId: req.collegeId,
      isRead: false,
    }),
  ]);

  res.json({ success: true, notifications, unreadCount });
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipientId: req.user._id, collegeId: req.collegeId },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    return res.status(404).json({ success: false, message: 'Notification not found.' });
  }

  res.json({ success: true, notification });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipientId: req.user._id, collegeId: req.collegeId, isRead: false },
    { isRead: true }
  );
  res.json({ success: true, message: 'All notifications marked as read.' });
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
