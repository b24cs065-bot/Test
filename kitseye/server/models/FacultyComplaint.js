const mongoose = require('mongoose');
const { COMPLAINT_STATUSES, PRIORITIES, FACULTY_CATEGORIES } = require('../config/constants');

const facultyAttachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    storedName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

/**
 * Isolated Faculty Grievance collection.
 * Completely separated from student grievances and ordinary department views.
 */
const facultyComplaintSchema = new mongoose.Schema(
  {
    complaintId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: {
      type: String,
      enum: FACULTY_CATEGORIES,
      required: true,
      index: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    location: { type: String, trim: true, default: '', maxlength: 200 },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    isConfidential: { type: Boolean, default: true },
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
    attachments: { type: [facultyAttachmentSchema], default: [] },
    adminRemarks: { type: String, default: '' },
    rejectionReason: { type: String, default: '' },
    resolutionDetails: { type: String, default: '' },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

facultyComplaintSchema.index({ collegeId: 1, reporterId: 1, createdAt: -1 });
facultyComplaintSchema.index({ collegeId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('FacultyComplaint', facultyComplaintSchema);
