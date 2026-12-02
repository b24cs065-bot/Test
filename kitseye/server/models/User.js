const mongoose = require('mongoose');
const { ROLES, ACCOUNT_STATUS } = require('../config/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: Object.values(ROLES),
      required: true,
      index: true,
    },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    studentId: { type: String, trim: true, uppercase: true, default: undefined },
    facultyId: { type: String, trim: true, uppercase: true, default: undefined },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    academicYear: { type: String, trim: true, default: '' },
    designation: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    accountStatus: {
      type: String,
      enum: Object.values(ACCOUNT_STATUS),
      default: ACCOUNT_STATUS.ACTIVE,
      index: true,
    },
  },
  { timestamps: true }
);

userSchema.index({ collegeId: 1, role: 1 });
userSchema.index(
  { collegeId: 1, studentId: 1 },
  { unique: true, partialFilterExpression: { studentId: { $type: 'string' } } }
);
userSchema.index(
  { collegeId: 1, facultyId: 1 },
  { unique: true, partialFilterExpression: { facultyId: { $type: 'string' } } }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
