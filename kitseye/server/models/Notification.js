const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: [
        'submission',
        'status_change',
        'assignment',
        'info_request',
        'resolution',
        'rejection',
        'moderation',
        'faculty',
        'account',
      ],
      default: 'status_change',
    },
    complaintId: { type: String, default: null },
    complaintRef: { type: mongoose.Schema.Types.ObjectId, default: null },
    complaintModel: {
      type: String,
      enum: ['Complaint', 'FacultyComplaint', null],
      default: null,
    },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
