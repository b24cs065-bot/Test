const mongoose = require('mongoose');

const complaintHistorySchema = new mongoose.Schema(
  {
    complaintRef: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
      refPath: 'complaintModel',
    },
    complaintModel: {
      type: String,
      required: true,
      enum: ['Complaint', 'FacultyComplaint'],
      default: 'Complaint',
    },
    complaintId: { type: String, required: true, index: true },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    previousStatus: { type: String, default: null },
    newStatus: { type: String, required: true },
    action: { type: String, required: true },
    // Null when the action was performed by an anonymous reporter
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actorLabel: { type: String, required: true },
    remarks: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

complaintHistorySchema.index({ complaintRef: 1, timestamp: 1 });

module.exports = mongoose.model('ComplaintHistory', complaintHistorySchema);
