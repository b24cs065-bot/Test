const mongoose = require('mongoose');
const { COMPLAINT_STATUSES, PRIORITIES, MODERATION_STATUSES } = require('../config/constants');

const attachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    storedName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    location: { type: String, trim: true, default: '', maxlength: 200 },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    // Null whenever isAnonymous is true so ordinary queries/exports never expose reporter identity
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    isAnonymous: { type: Boolean, default: false, index: true },
    isGenuineConfirmed: { type: Boolean, required: true, default: true },
    suggestedDepartmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    assignedDepartmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Pending Review',
      index: true,
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'Medium',
      index: true,
    },
    attachments: { type: [attachmentSchema], default: [] },
    moderationStatus: {
      type: String,
      enum: MODERATION_STATUSES,
      default: 'Clean',
      index: true,
    },
    moderationReason: { type: String, default: '' },
    flaggedKeywords: { type: [String], default: [] },
    rejectionReason: { type: String, default: '' },
    adminRemarks: { type: String, default: '' },
    departmentRemarks: { type: String, default: '' },
    resolutionDetails: { type: String, default: '' },
    studentFeedback: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true, maxlength: 1000 },
      submittedAt: { type: Date },
    },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

complaintSchema.index({ collegeId: 1, status: 1, createdAt: -1 });
complaintSchema.index({ collegeId: 1, assignedDepartmentId: 1, status: 1 });
complaintSchema.index({ collegeId: 1, moderationStatus: 1 });

module.exports = mongoose.model('Complaint', complaintSchema);
