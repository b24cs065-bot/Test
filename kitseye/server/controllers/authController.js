const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const College = require('../models/College');
const Department = require('../models/Department');
const { ROLES, ACCOUNT_STATUS } = require('../config/constants');
const { asyncHandler } = require('../middleware/errorHandler');
const { recordAudit } = require('../services/auditService');
const { notifyAdmins } = require('../services/notificationService');

function signToken(user) {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      collegeId: user.collegeId?._id || user.collegeId,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

const register = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }

  const {
    name,
    email,
    password,
    role = ROLES.STUDENT,
    collegeId,
    departmentId,
    studentId,
    academicYear,
    facultyId,
    designation,
  } = req.body;

  // Admin accounts cannot be self-registered publicly
  if (![ROLES.STUDENT, ROLES.FACULTY].includes(role)) {
    return res.status(403).json({
      success: false,
      message: 'Public registration is only available for students and faculty members.',
    });
  }

  const college = await College.findById(collegeId);
  if (!college) {
    return res.status(404).json({ success: false, message: 'Selected college not found.' });
  }

  const department = await Department.findOne({ _id: departmentId, collegeId: college._id });
  if (!department) {
    return res.status(400).json({
      success: false,
      message: 'Selected department does not belong to the chosen college.',
    });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingEmail = await User.findOne({ email: normalizedEmail });
  if (existingEmail) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email address already exists.',
    });
  }

  if (role === ROLES.STUDENT) {
    if (!studentId || !academicYear) {
      return res.status(400).json({
        success: false,
        message: 'Student ID / Roll Number and Academic Year are required.',
      });
    }
    const dupStudent = await User.findOne({
      collegeId: college._id,
      studentId: studentId.trim().toUpperCase(),
    });
    if (dupStudent) {
      return res.status(409).json({
        success: false,
        message: 'A student with this Roll Number is already registered in this college.',
      });
    }
  }

  if (role === ROLES.FACULTY) {
    if (!facultyId || !designation) {
      return res.status(400).json({
        success: false,
        message: 'Faculty ID and Designation are required.',
      });
    }
    const dupFaculty = await User.findOne({
      collegeId: college._id,
      facultyId: facultyId.trim().toUpperCase(),
    });
    if (dupFaculty) {
      return res.status(409).json({
        success: false,
        message: 'A faculty member with this Faculty ID is already registered in this college.',
      });
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const requiresApproval = role === ROLES.FACULTY && college.settings?.requireFacultyApproval !== false;
  const accountStatus = requiresApproval ? ACCOUNT_STATUS.PENDING : ACCOUNT_STATUS.ACTIVE;

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    collegeId: college._id,
    departmentId: department._id,
    studentId: role === ROLES.STUDENT ? studentId.trim().toUpperCase() : undefined,
    academicYear: role === ROLES.STUDENT ? academicYear.trim() : '',
    facultyId: role === ROLES.FACULTY ? facultyId.trim().toUpperCase() : undefined,
    designation: role === ROLES.FACULTY ? designation.trim() : '',
    accountStatus,
  });

  await recordAudit({
    collegeId: college._id,
    actorId: user._id,
    actorRole: role,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: String(user._id),
    metadata: { role, accountStatus },
    ipAddress: req.ip,
  });

  if (requiresApproval) {
    await notifyAdmins({
      collegeId: college._id,
      title: 'Pending Faculty Account Approval',
      message: `${user.name} (${department.code}) registered as faculty and is awaiting approval.`,
      type: 'account',
    });

    return res.status(201).json({
      success: true,
      pendingApproval: true,
      message: 'Faculty registration submitted. Your account awaits administrator approval before login.',
    });
  }

  const populatedUser = await User.findById(user._id)
    .populate('collegeId', 'name code contactEmail logo settings subscriptionPlan subscriptionStatus')
    .populate('departmentId', 'name code');

  const token = signToken(populatedUser);

  res.status(201).json({
    success: true,
    pendingApproval: false,
    message: 'Registration successful.',
    token,
    user: populatedUser.toSafeJSON(),
  });
});

const login = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }

  const { email, password, portalRole } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select('+passwordHash')
    .populate('collegeId', 'name code contactEmail logo settings subscriptionPlan subscriptionStatus')
    .populate('departmentId', 'name code');

  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  if (portalRole) {
    const allowedMap = {
      student: [ROLES.STUDENT],
      faculty: [ROLES.FACULTY],
      admin: [ROLES.ADMIN, ROLES.DEPARTMENT_HEAD],
    };
    const expectedRoles = allowedMap[portalRole];
    if (expectedRoles && !expectedRoles.includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: `This login portal is for ${portalRole} accounts. Please use the correct portal for your role (${user.role.replace('_', ' ')}).`,
      });
    }
  }

  if (user.accountStatus === ACCOUNT_STATUS.PENDING) {
    return res.status(403).json({
      success: false,
      message: 'Your account is pending administrator approval. Please wait for activation.',
    });
  }

  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    return res.status(403).json({
      success: false,
      message: 'Your account is currently suspended. Please contact your institution administrator.',
    });
  }

  const token = signToken(user);

  await recordAudit({
    collegeId: user.collegeId?._id || user.collegeId,
    actorId: user._id,
    actorRole: user.role,
    action: 'USER_LOGGED_IN',
    entityType: 'User',
    entityId: String(user._id),
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    token,
    user: user.toSafeJSON(),
  });
});

const logout = asyncHandler(async (req, res) => {
  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'USER_LOGGED_OUT',
    entityType: 'User',
    entityId: String(req.user._id),
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Logged out successfully.' });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, academicYear, designation } = req.body;
  const updates = {};

  if (name && name.trim().length >= 2) {
    updates.name = name.trim();
  }
  if (typeof phone === 'string') {
    updates.phone = phone.trim().slice(0, 25);
  }
  if (req.user.role === ROLES.STUDENT && typeof academicYear === 'string' && academicYear.trim()) {
    updates.academicYear = academicYear.trim();
  }
  if (
    [ROLES.FACULTY, ROLES.DEPARTMENT_HEAD].includes(req.user.role) &&
    typeof designation === 'string' &&
    designation.trim()
  ) {
    updates.designation = designation.trim();
  }

  const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true })
    .populate('collegeId', 'name code contactEmail logo settings subscriptionPlan subscriptionStatus')
    .populate('departmentId', 'name code');

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: updated.toSafeJSON(),
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Current password and a new password of at least 6 characters are required.',
    });
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  res.json({ success: true, message: 'Password updated successfully.' });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
};
