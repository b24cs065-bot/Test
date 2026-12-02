const mongoose = require('mongoose');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const College = require('../models/College');
const { ROLES } = require('../config/constants');
const { asyncHandler } = require('../middleware/errorHandler');
const { recordHistory, recordAudit } = require('../services/auditService');
const { notifyUser, notifyAdmins } = require('../services/notificationService');
const { formatComplaintForViewer } = require('../utils/complaintHelpers');
const ConfidentialReporter = require('../models/ConfidentialReporter');

const listDepartments = asyncHandler(async (req, res) => {
  const college = await College.findById(req.collegeId);
  const overdueDays = college?.settings?.overdueThresholdDays || 7;
  const overdueCutoff = new Date(Date.now() - overdueDays * 24 * 60 * 60 * 1000);

  const [departments, complaints] = await Promise.all([
    Department.find({ collegeId: req.collegeId })
      .populate('headId', 'name email facultyId designation')
      .sort({ name: 1 }),
    Complaint.find({ collegeId: req.collegeId, assignedDepartmentId: { $ne: null } }).select(
      'assignedDepartmentId status createdAt'
    ),
  ]);

  const statsMap = {};
  for (const c of complaints) {
    const did = String(c.assignedDepartmentId);
    if (!statsMap[did]) {
      statsMap[did] = { total: 0, pending: 0, inProgress: 0, resolved: 0, overdue: 0 };
    }
    statsMap[did].total += 1;
    if (c.status === 'Approved') statsMap[did].pending += 1;
    else if (['In Progress', 'Awaiting Information'].includes(c.status)) statsMap[did].inProgress += 1;
    else if (c.status === 'Resolved') statsMap[did].resolved += 1;

    if (!['Resolved', 'Rejected'].includes(c.status) && c.createdAt < overdueCutoff) {
      statsMap[did].overdue += 1;
    }
  }

  const enriched = departments.map((dept) => ({
    ...dept.toObject(),
    stats: statsMap[String(dept._id)] || { total: 0, pending: 0, inProgress: 0, resolved: 0, overdue: 0 },
  }));

  res.json({ success: true, departments: enriched });
});

const createDepartment = asyncHandler(async (req, res) => {
  const { name, code, description = '', headId = null } = req.body;
  if (!name || !name.trim() || !code || !code.trim()) {
    return res.status(400).json({ success: false, message: 'Department name and code are required.' });
  }

  let validHead = null;
  if (headId && mongoose.isValidObjectId(headId)) {
    validHead = await User.findOne({ _id: headId, collegeId: req.collegeId });
    if (!validHead) {
      return res.status(400).json({ success: false, message: 'Selected department head not found in your college.' });
    }
  }

  const dept = await Department.create({
    name: name.trim(),
    code: code.trim().toUpperCase(),
    description: description.trim(),
    collegeId: req.collegeId,
    headId: validHead?._id || null,
  });

  if (validHead) {
    validHead.departmentId = dept._id;
    if (validHead.role === ROLES.FACULTY) validHead.role = ROLES.DEPARTMENT_HEAD;
    await validHead.save();
  }

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'DEPARTMENT_CREATED',
    entityType: 'Department',
    entityId: String(dept._id),
    metadata: { name: dept.name, code: dept.code },
    ipAddress: req.ip,
  });

  const populated = await Department.findById(dept._id).populate('headId', 'name email facultyId designation');
  res.status(201).json({ success: true, message: 'Department created.', department: populated });
});

const updateDepartment = asyncHandler(async (req, res) => {
  const { name, code, description, headId, isActive } = req.body;
  const dept = await Department.findOne({ _id: req.params.id, collegeId: req.collegeId });
  if (!dept) {
    return res.status(404).json({ success: false, message: 'Department not found.' });
  }

  if (name && name.trim()) dept.name = name.trim();
  if (code && code.trim()) dept.code = code.trim().toUpperCase();
  if (typeof description === 'string') dept.description = description.trim();
  if (typeof isActive === 'boolean') dept.isActive = isActive;

  if (headId !== undefined) {
    if (!headId) {
      dept.headId = null;
    } else if (mongoose.isValidObjectId(headId)) {
      const user = await User.findOne({ _id: headId, collegeId: req.collegeId });
      if (!user) {
        return res.status(400).json({ success: false, message: 'Selected user not found in your college.' });
      }
      dept.headId = user._id;
      user.departmentId = dept._id;
      if (user.role === ROLES.FACULTY) user.role = ROLES.DEPARTMENT_HEAD;
      await user.save();
    }
  }

  await dept.save();
  const populated = await Department.findById(dept._id).populate('headId', 'name email facultyId designation');
  res.json({ success: true, message: 'Department updated.', department: populated });
});

const deleteDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.findOne({ _id: req.params.id, collegeId: req.collegeId });
  if (!dept) {
    return res.status(404).json({ success: false, message: 'Department not found.' });
  }

  const [linkedComplaints, linkedUsers] = await Promise.all([
    Complaint.countDocuments({ collegeId: req.collegeId, assignedDepartmentId: dept._id }),
    User.countDocuments({ collegeId: req.collegeId, departmentId: dept._id }),
  ]);

  if (linkedComplaints > 0 || linkedUsers > 0) {
    return res.status(409).json({
      success: false,
      message: `Cannot safely delete ${dept.name}: ${linkedComplaints} complaint(s) and ${linkedUsers} user(s) reference this department.`,
    });
  }

  await dept.deleteOne();
  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'DEPARTMENT_DELETED',
    entityType: 'Department',
    entityId: String(dept._id),
    metadata: { name: dept.name, code: dept.code },
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Department deleted safely.' });
});

// Department Head Portal Endpoints
const getDepartmentDashboard = asyncHandler(async (req, res) => {
  const deptId = req.user.departmentId?._id || req.user.departmentId;
  if (!deptId) {
    return res.status(400).json({ success: false, message: 'No department assigned to your account.' });
  }

  const college = await College.findById(req.collegeId);
  const overdueDays = college?.settings?.overdueThresholdDays || 7;
  const overdueCutoff = new Date(Date.now() - overdueDays * 24 * 60 * 60 * 1000);

  const { status = '', q = '' } = req.query;
  const baseFilter = { collegeId: req.collegeId, assignedDepartmentId: deptId };

  const allAssigned = await Complaint.find(baseFilter).select('status createdAt');
  const stats = {
    assigned: allAssigned.length,
    pending: allAssigned.filter((c) => c.status === 'Approved').length,
    inProgress: allAssigned.filter((c) => ['In Progress', 'Awaiting Information'].includes(c.status)).length,
    resolved: allAssigned.filter((c) => c.status === 'Resolved').length,
    overdue: allAssigned.filter(
      (c) => !['Resolved', 'Rejected'].includes(c.status) && c.createdAt < overdueCutoff
    ).length,
  };

  const listQuery = { ...baseFilter };
  if (status) listQuery.status = status;
  if (q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    listQuery.$or = [{ complaintId: regex }, { title: regex }, { location: regex }];
  }

  const complaints = await Complaint.find(listQuery)
    .populate('reporterId', 'name email studentId academicYear')
    .populate('assignedDepartmentId', 'name code')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    department: req.user.departmentId,
    stats,
    complaints: complaints.map((c) =>
      formatComplaintForViewer(c, { viewerRole: ROLES.DEPARTMENT_HEAD })
    ),
  });
});

const updateDepartmentComplaint = asyncHandler(async (req, res) => {
  const deptId = req.user.departmentId?._id || req.user.departmentId;
  const { action, remarks = '', resolutionDetails = '' } = req.body;

  const complaint = await Complaint.findOne({
    _id: req.params.id,
    collegeId: req.collegeId,
    assignedDepartmentId: deptId,
  });

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Assigned complaint not found for your department.',
    });
  }

  const prevStatus = complaint.status;
  let historyAction = 'Department Progress Update';
  let notifyTitle = `Update on ${complaint.complaintId}`;
  let notifyMsg = '';
  let notifyType = 'status_change';

  if (action === 'accept') {
    complaint.status = 'In Progress';
    if (remarks.trim()) complaint.departmentRemarks = remarks.trim();
    historyAction = 'Accepted by Department';
    notifyMsg = `Your grievance ${complaint.complaintId} is now actively in progress.`;
  } else if (action === 'request_info') {
    if (!remarks.trim()) {
      return res.status(400).json({ success: false, message: 'Please specify what additional information is needed.' });
    }
    complaint.status = 'Awaiting Information';
    complaint.departmentRemarks = remarks.trim();
    historyAction = 'Additional Information Requested';
    notifyType = 'info_request';
    notifyTitle = `Information Requested: ${complaint.complaintId}`;
    notifyMsg = `Department requested clarification: ${remarks.trim()}`;
  } else if (action === 'resolve') {
    const details = resolutionDetails.trim() || remarks.trim();
    if (!details) {
      return res.status(400).json({ success: false, message: 'Resolution details are required to mark as resolved.' });
    }
    complaint.status = 'Resolved';
    complaint.departmentRemarks = remarks.trim() || details;
    complaint.resolutionDetails = details;
    complaint.resolvedAt = new Date();
    historyAction = 'Resolved by Department';
    notifyType = 'resolution';
    notifyTitle = `Grievance Resolved: ${complaint.complaintId}`;
    notifyMsg = `Your grievance has been resolved: ${details}`;
  } else if (action === 'forward_admin') {
    if (!remarks.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a reason for forwarding back to Administration.' });
    }
    complaint.assignedDepartmentId = null;
    complaint.status = 'Pending Review';
    complaint.departmentRemarks = remarks.trim();
    historyAction = 'Forwarded Back to Administration';
    await notifyAdmins({
      collegeId: req.collegeId,
      title: `Complaint Returned by Department: ${complaint.complaintId}`,
      message: `${req.user.departmentId?.name || 'Department'} forwarded ${complaint.complaintId} to Admin: ${remarks.trim()}`,
      type: 'assignment',
      complaintId: complaint.complaintId,
      complaintRef: complaint._id,
      complaintModel: 'Complaint',
    });
  } else if (action === 'progress') {
    if (!remarks.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter a progress remark.' });
    }
    if (complaint.status === 'Approved') complaint.status = 'In Progress';
    complaint.departmentRemarks = remarks.trim();
    historyAction = 'Department Progress Note Added';
    notifyMsg = `Department update on ${complaint.complaintId}: ${remarks.trim()}`;
  } else {
    return res.status(400).json({ success: false, message: 'Unsupported department action.' });
  }

  await complaint.save();

  await recordHistory({
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
    complaintId: complaint.complaintId,
    collegeId: req.collegeId,
    previousStatus: prevStatus,
    newStatus: complaint.status,
    action: historyAction,
    performedBy: req.user._id,
    actorLabel: `${req.user.name} (${req.user.departmentId?.code || 'Dept'} Head)`,
    remarks: resolutionDetails.trim() || remarks.trim(),
  });

  if (notifyMsg) {
    let reporterId = complaint.reporterId;
    if (!reporterId && complaint.isAnonymous) {
      const link = await ConfidentialReporter.findOne({ complaintRef: complaint._id }).select('reporterId');
      reporterId = link?.reporterId;
    }
    if (reporterId) {
      await notifyUser({
        recipientId: reporterId,
        collegeId: req.collegeId,
        title: notifyTitle,
        message: notifyMsg,
        type: notifyType,
        complaintId: complaint.complaintId,
        complaintRef: complaint._id,
        complaintModel: 'Complaint',
      });
    }
  }

  const populated = await Complaint.findById(complaint._id)
    .populate('reporterId', 'name email studentId academicYear')
    .populate('assignedDepartmentId', 'name code');

  res.json({
    success: true,
    message: 'Complaint updated successfully.',
    complaint: formatComplaintForViewer(populated, { viewerRole: ROLES.DEPARTMENT_HEAD }),
  });
});

module.exports = {
  listDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentDashboard,
  updateDepartmentComplaint,
};
