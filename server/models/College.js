const mongoose = require('mongoose');
const { STUDENT_CATEGORIES, DEFAULT_MODERATION_KEYWORDS } = require('../config/constants');

const collegeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 20 },
    address: { type: String, trim: true, default: '' },
    logo: { type: String, trim: true, default: '' },
    contactEmail: { type: String, required: true, lowercase: true, trim: true },
    subscriptionPlan: {
      type: String,
      enum: ['trial', 'annual_b2b'],
      default: 'annual_b2b',
    },
    subscriptionStatus: {
      type: String,
      enum: ['active', 'inactive', 'trialing'],
      default: 'active',
    },
    settings: {
      complaintCategories: {
        type: [String],
        default: () => [...STUDENT_CATEGORIES],
      },
      moderationKeywords: {
        type: [String],
        default: () => [...DEFAULT_MODERATION_KEYWORDS],
      },
      overdueThresholdDays: { type: Number, default: 7, min: 1, max: 60 },
      allowAnonymous: { type: Boolean, default: true },
      requireFacultyApproval: { type: Boolean, default: true },
      brandingTagline: {
        type: String,
        default: 'Raise Your Voice. Build a Better Campus.',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('College', collegeSchema);
