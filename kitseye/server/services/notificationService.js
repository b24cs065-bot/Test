const Notification = require('../models/Notification');
const User = require('../models/User');
const Department = require('../models/Department');
const { ROLES, ACCOUNT_STATUS } = require('../config/constants');

async function notifyUser({
  recipientId,
  collegeId,
  title,
  message,
  type = 'status_change',
  complaintId = null,
  complaintRef = null,
  complaintModel = null,
}) {
  if (!recipientId || !collegeId) return null;
  return Notification.create({
    recipientId,
    collegeId,
    title,
    message,
    type,
    complaintId,
    complaintRef,
    complaintModel,
  });
}

async function notifyAdmins({
  collegeId,
  title,
  message,
  type = 'submission',
  complaintId = null,
  complaintRef = null,
  complaintModel = null,
}) {
  const admins = await User.find({
    collegeId,
    role: ROLES.ADMIN,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  }).select('_id');

  if (!admins.length) return [];

  const docs = admins.map((admin) => ({
    recipientId: admin._id,
    collegeId,
    title,
    message,
    type,
    complaintId,
    complaintRef,
    complaintModel,
  }));

  return Notification.insertMany(docs);
}

async function notifyDepartmentHead({
  collegeId,
  departmentId,
  title,
  message,
  type = 'assignment',
  complaintId = null,
  complaintRef = null,
  complaintModel = 'Complaint',
}) {
  if (!departmentId) return [];
  const dept = await Department.findOne({ _id: departmentId, collegeId }).select('headId');
  const recipientIds = new Set();

  if (dept?.headId) {
    recipientIds.add(String(dept.headId));
  }

  const deptUsers = await User.find({
    collegeId,
    departmentId,
    role: ROLES.DEPARTMENT_HEAD,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  }).select('_id');

  deptUsers.forEach((u) => recipientIds.add(String(u._id)));

  if (!recipientIds.size) return [];

  const docs = Array.from(recipientIds).map((id) => ({
    recipientId: id,
    collegeId,
    title,
    message,
    type,
    complaintId,
    complaintRef,
    complaintModel,
  }));

  return Notification.insertMany(docs);
}

module.exports = {
  notifyUser,
  notifyAdmins,
  notifyDepartmentHead,
};
