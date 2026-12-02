const mongoose = require('mongoose');

/**
 * Isolated confidentiality vault linking anonymous complaints to their authenticated reporter.
 * Never joined in ordinary admin, department, analytics, or CSV export queries.
 */
const confidentialReporterSchema = new mongoose.Schema(
  {
    complaintRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      unique: true,
      index: true,
    },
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
    accessLog: [
      {
        accessedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        justification: { type: String, required: true, trim: true },
        accessedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ConfidentialReporter', confidentialReporterSchema);
