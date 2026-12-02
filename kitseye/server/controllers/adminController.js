const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Complaint = require('../models/Complaint');
const FacultyComplaint = require('../models/FacultyComplaint');
const ConfidentialReporter = require('../models/ConfidentialReporter');
const ComplaintHistory = require('../models/ComplaintHistory');
const Department = require('../models/Department');
const User = require('../models/User');
const College = require('../models/College');
const AuditLog = require('../models/AuditLog');
const { ROLES, ACCOUNT_STATUS, COMPLAINT_STATUSES, PRIORITIES } = require('../config/constants');
const { asyncHandler } = require('../middleware/errorHandler');
const { recordHistory, recordAudit } = require('../services/auditService');
const { notifyUser, notifyDepartmentHead } = require('../services/notificationService');
const { formatComplaintForViewer, escapeCsvCell } = require('../utils/complaintHelpers');

async function getReporterIdForNotification(complaint) {
  if (complaint.reporterId) return complaint.reporterId._id || complaint.reporterId;
  if (complaint.isAnonymous) {
    const link = await ConfidentialReporter.findOne({ complaintRef: complaint._id }).select('reporterId');
    return link?.reporterId || null;
  }
  return null;
}

function buildDateFilter({ range, startDate, endDate }) {
  const now = new Date();
  if (range === '7d') {
    return { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
  }
  if (range === '30d') {
    return { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
  }
  if (range === '90d' || range === '3m') {
    return { $gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000) };
  }
  if (startDate || endDate) {
    const filter = {};
    if (startDate) filter.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.$lte = end;
    }
    return filter;
  }
  return null;
}

const getDashboardOverview = asyncHandler(async (req, res) => {
  const college = await College.findById(req.collegeId);
  const overdueDays = college?.settings?.overdueThresholdDays || Number(process.env.OVERDUE_THRESHOLD_DAYS || 7);
  const overdueCutoff = new Date(Date.now() - overdueDays * 24 * 60 * 60 * 1000);

  const [allComplaints, pendingFacultyUsers, openFacultyComplaints, recentDocs] = await Promise.all([
    Complaint.find({ collegeId: req.collegeId }).select('status moderationStatus createdAt resolvedAt category assignedDepartmentId'),
    User.countDocuments({ collegeId: req.collegeId, role: ROLES.FACULTY, accountStatus: ACCOUNT_STATUS.PENDING }),
    FacultyComplaint.countDocuments({ collegeId: req.collegeId, status: { $nin: ['Resolved', 'Rejected'] } }),
    Complaint.find({ collegeId: req.collegeId })
      .populate('reporterId', 'name email studentId academicYear')
      .populate('assignedDepartmentId', 'name code')
      .populate('suggestedDepartmentId', 'name code')
      .sort({ createdAt: -1 })
      .limit(8),
  ]);

  const total = allComplaints.length;
  const pendingReview = allComplaints.filter((c) => c.status === 'Pending Review').length;
  const inProgress = allComplaints.filter((c) => ['Approved', 'In Progress', 'Awaiting Information'].includes(c.status)).length;
  const resolved = allComplaints.filter((c) => c.status === 'Resolved').length;
  const rejected = allComplaints.filter((c) => c.status === 'Rejected').length;
  const flagged = allComplaints.filter((c) => c.moderationStatus === 'Flagged').length;
  const overdue = allComplaints.filter(
    (c) => !['Resolved', 'Rejected'].includes(c.status) && c.createdAt < overdueCutoff
  ).length;

  const resolvedWithTime = allComplaints.filter((c) => c.status === 'Resolved' && c.resolvedAt);
  let avgResolutionHours = 0;
  if (resolvedWithTime.length > 0) {
    const totalMs = resolvedWithTime.reduce(
      (sum, c) => sum + Math.max(0, new Date(c.resolvedAt) - new Date(c.createdAt)),
      0
    );
    avgResolutionHours = Math.round((totalMs / resolvedWithTime.length / (1000 * 60 * 60)) * 10) / 10;
  }

  const actionableTotal = Math.max(0, total - rejected);
  const resolutionRate = actionableTotal > 0 ? Math.round((resolved / actionableTotal) * 1000) / 10 : 0;

  res.json({
    success: true,
    overview: {
      total,
      pendingReview,
      inProgress,
      resolved,
      rejected,
      flagged,
      overdue,
      overdueThresholdDays: overdueDays,
      avgResolutionHours,
      avgResolutionDays: Math.round((avgResolutionHours / 24) * 10) / 10,
      resolutionRate,
      pendingFacultyApprovals: pendingFacultyUsers,
      openFacultyComplaints,
    },
    recentComplaints: recentDocs.map((doc) =>
      formatComplaintForViewer(doc, { viewerRole: ROLES.ADMIN })
    ),
  });
});

const getAdminComplaints = asyncHandler(async (req, res) => {
  const {
    q = '',
    status = '',
    category = '',
    departmentId = '',
    priority = '',
    moderationStatus = '',
    startDate = '',
    endDate = '',
    overdue = '',
    page = 1,
    limit = 12,
  } = req.query;

  const query = { collegeId: req.collegeId };
  if (status) {
    if (status === 'active_pipeline') {
      query.status = { $in: ['Approved', 'In Progress', 'Awaiting Information'] };
    } else {
      query.status = status;
    }
  }
  if (category) query.category = category;
  if (priority) query.priority = priority;
  if (moderationStatus) query.moderationStatus = moderationStatus;
  if (departmentId && mongoose.isValidObjectId(departmentId)) {
    query.assignedDepartmentId = departmentId;
  }

  const dateFilter = buildDateFilter({ startDate, endDate });
  if (dateFilter) query.createdAt = dateFilter;

  if (overdue === 'true') {
    const college = await College.findById(req.collegeId);
    const days = college?.settings?.overdueThresholdDays || 7;
    query.status = { $nin: ['Resolved', 'Rejected'] };
    query.createdAt = { ...(query.createdAt || {}), $lt: new Date(Date.now() - days * 24 * 60 * 60 * 1000) };
  }

  if (q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [
      { complaintId: regex },
      { title: regex },
      { location: regex },
      { category: regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [items, totalItems] = await Promise.all([
    Complaint.find(query)
      .populate('reporterId', 'name email studentId academicYear')
      .populate('suggestedDepartmentId', 'name code')
      .populate('assignedDepartmentId', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Complaint.countDocuments(query),
  ]);

  res.json({
    success: true,
    complaints: items.map((doc) => formatComplaintForViewer(doc, { viewerRole: ROLES.ADMIN })),
    pagination: {
      page: pageNum,
      limit: limitNum,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limitNum)),
    },
  });
});

const approveComplaint = asyncHandler(async (req, res) => {
  const { departmentId, priority, remarks = '' } = req.body;
  const complaint = await Complaint.findOne({ _id: req.params.id, collegeId: req.collegeId });
  if (!complaint) {
    return res.status(404).json({ success: false, message: 'Complaint not found.' });
  }

  if (complaint.status === 'Rejected' || complaint.status === 'Resolved') {
    return res.status(400).json({
      success: false,
      message: `Cannot approve a complaint that is already ${complaint.status}.`,
    });
  }

  let targetDept = null;
  if (departmentId && mongoose.isValidObjectId(departmentId)) {
    targetDept = await Department.findOne({ _id: departmentId, collegeId: req.collegeId });
    if (!targetDept) {
      return res.status(400).json({ success: false, message: 'Invalid department for this college.' });
    }
    complaint.assignedDepartmentId = targetDept._id;
  } else if (!complaint.assignedDepartmentId && complaint.suggestedDepartmentId) {
    complaint.assignedDepartmentId = complaint.suggestedDepartmentId;
    targetDept = await Department.findById(complaint.suggestedDepartmentId);
  }

  if (priority && PRIORITIES.includes(priority)) {
    complaint.priority = priority;
  }

  const prevStatus = complaint.status;
  complaint.status = 'Approved';
  if (remarks.trim()) complaint.adminRemarks = remarks.trim();
  if (complaint.moderationStatus === 'Flagged') complaint.moderationStatus = 'Reviewed';
  await complaint.save();

  await recordHistory({
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
    complaintId: complaint.complaintId,
    collegeId: req.collegeId,
    previousStatus: prevStatus,
    newStatus: 'Approved',
    action: targetDept ? `Approved & Assigned to ${targetDept.name}` : 'Approved by Administrator',
    performedBy: req.user._id,
    actorLabel: `${req.user.name} (Admin)`,
    remarks: remarks.trim() || 'Complaint verified and approved for resolution.',
  });

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'COMPLAINT_APPROVED',
    entityType: 'Complaint',
    entityId: complaint.complaintId,
    metadata: { assignedDepartmentId: complaint.assignedDepartmentId },
    ipAddress: req.ip,
  });

  const reporterId = await getReporterIdForNotification(complaint);
  if (reporterId) {
    await notifyUser({
      recipientId: reporterId,
      collegeId: req.collegeId,
      title: `Grievance Approved: ${complaint.complaintId}`,
      message: targetDept
        ? `Your grievance has been approved and assigned to ${targetDept.name}.`
        : 'Your grievance has been approved by administration.',
      type: 'assignment',
      complaintId: complaint.complaintId,
      complaintRef: complaint._id,
      complaintModel: 'Complaint',
    });
  }

  if (complaint.assignedDepartmentId) {
    await notifyDepartmentHead({
      collegeId: req.collegeId,
      departmentId: complaint.assignedDepartmentId,
      title: `New Grievance Assigned: ${complaint.complaintId}`,
      message: `${complaint.title} (${complaint.priority} priority) has been assigned to your department.`,
      type: 'assignment',
      complaintId: complaint.complaintId,
      complaintRef: complaint._id,
    });
  }

  const populated = await Complaint.findById(complaint._id)
    .populate('reporterId', 'name email studentId academicYear')
    .populate('assignedDepartmentId', 'name code')
    .populate('suggestedDepartmentId', 'name code');

  res.json({
    success: true,
    message: 'Complaint approved successfully.',
    complaint: formatComplaintForViewer(populated, { viewerRole: ROLES.ADMIN }),
  });
});

const rejectComplaint = asyncHandler(async (req, res) => {
  const reason = String(req.body.reason || '').trim();
  if (!reason || reason.length < 5) {
    return res.status(400).json({
      success: false,
      message: 'A clear explanation (at least 5 characters) is required when rejecting a complaint.',
    });
  }

  const complaint = await Complaint.findOne({ _id: req.params.id, collegeId: req.collegeId });
  if (!complaint) {
    return res.status(404).json({ success: false, message: 'Complaint not found.' });
  }

  const prevStatus = complaint.status;
  complaint.status = 'Rejected';
  complaint.rejectionReason = reason;
  complaint.adminRemarks = reason;
  if (complaint.moderationStatus === 'Flagged') complaint.moderationStatus = 'Reviewed';
  await complaint.save();

  await recordHistory({
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
    complaintId: complaint.complaintId,
    collegeId: req.collegeId,
    previousStatus: prevStatus,
    newStatus: 'Rejected',
    action: 'Complaint Rejected',
    performedBy: req.user._id,
    actorLabel: `${req.user.name} (Admin)`,
    remarks: reason,
  });

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'COMPLAINT_REJECTED',
    entityType: 'Complaint',
    entityId: complaint.complaintId,
    metadata: { reason },
    ipAddress: req.ip,
  });

  const reporterId = await getReporterIdForNotification(complaint);
  if (reporterId) {
    await notifyUser({
      recipientId: reporterId,
      collegeId: req.collegeId,
      title: `Grievance Rejected: ${complaint.complaintId}`,
      message: `Your grievance was rejected. Reason: ${reason}`,
      type: 'rejection',
      complaintId: complaint.complaintId,
      complaintRef: complaint._id,
      complaintModel: 'Complaint',
    });
  }

  const populated = await Complaint.findById(complaint._id)
    .populate('reporterId', 'name email studentId academicYear')
    .populate('assignedDepartmentId', 'name code');

  res.json({
    success: true,
    message: 'Complaint rejected with explanation.',
    complaint: formatComplaintForViewer(populated, { viewerRole: ROLES.ADMIN }),
  });
});

const assignComplaint = asyncHandler(async (req, res) => {
  const { departmentId, priority, remarks = '' } = req.body;
  if (!departmentId || !mongoose.isValidObjectId(departmentId)) {
    return res.status(400).json({ success: false, message: 'Valid department ID is required.' });
  }

  const [complaint, dept] = await Promise.all([
    Complaint.findOne({ _id: req.params.id, collegeId: req.collegeId }),
    Department.findOne({ _id: departmentId, collegeId: req.collegeId }),
  ]);

  if (!complaint) {
    return res.status(404).json({ success: false, message: 'Complaint not found.' });
  }
  if (!dept) {
    return res.status(404).json({ success: false, message: 'Department not found in your college.' });
  }

  const prevStatus = complaint.status;
  complaint.assignedDepartmentId = dept._id;
  if (complaint.status === 'Pending Review') {
    complaint.status = 'Approved';
  }
  if (priority && PRIORITIES.includes(priority)) {
    complaint.priority = priority;
  }
  if (remarks.trim()) complaint.adminRemarks = remarks.trim();
  await complaint.save();

  await recordHistory({
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
    complaintId: complaint.complaintId,
    collegeId: req.collegeId,
    previousStatus: prevStatus,
    newStatus: complaint.status,
    action: `Assigned / Forwarded to ${dept.name}`,
    performedBy: req.user._id,
    actorLabel: `${req.user.name} (Admin)`,
    remarks: remarks.trim() || `Routed to ${dept.name} (${dept.code}).`,
  });

  await notifyDepartmentHead({
    collegeId: req.collegeId,
    departmentId: dept._id,
    title: `Complaint Assigned: ${complaint.complaintId}`,
    message: `"${complaint.title}" has been assigned to ${dept.name}.`,
    type: 'assignment',
    complaintId: complaint.complaintId,
    complaintRef: complaint._id,
  });

  const reporterId = await getReporterIdForNotification(complaint);
  if (reporterId) {
    await notifyUser({
      recipientId: reporterId,
      collegeId: req.collegeId,
      title: `Assigned to ${dept.name}`,
      message: `Grievance ${complaint.complaintId} has been assigned to ${dept.name}.`,
      type: 'assignment',
      complaintId: complaint.complaintId,
      complaintRef: complaint._id,
      complaintModel: 'Complaint',
    });
  }

  const populated = await Complaint.findById(complaint._id)
    .populate('reporterId', 'name email studentId academicYear')
    .populate('assignedDepartmentId', 'name code');

  res.json({
    success: true,
    message: `Complaint assigned to ${dept.name}.`,
    complaint: formatComplaintForViewer(populated, { viewerRole: ROLES.ADMIN }),
  });
});

const updateComplaintStatus = asyncHandler(async (req, res) => {
  const { status, priority, remarks = '', resolutionDetails = '' } = req.body;
  if (!COMPLAINT_STATUSES.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid complaint status.' });
  }

  const complaint = await Complaint.findOne({ _id: req.params.id, collegeId: req.collegeId });
  if (!complaint) {
    return res.status(404).json({ success: false, message: 'Complaint not found.' });
  }

  if (status === 'Rejected' && !remarks.trim()) {
    return res.status(400).json({ success: false, message: 'Rejection reason is required.' });
  }

  const prevStatus = complaint.status;
  complaint.status = status;
  if (priority && PRIORITIES.includes(priority)) {
    complaint.priority = priority;
  }
  if (remarks.trim()) complaint.adminRemarks = remarks.trim();
  if (status === 'Resolved') {
    complaint.resolutionDetails = resolutionDetails.trim() || remarks.trim() || 'Resolved by administration.';
    complaint.resolvedAt = new Date();
  }
  if (status === 'Rejected') {
    complaint.rejectionReason = remarks.trim();
  }
  await complaint.save();

  await recordHistory({
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
    complaintId: complaint.complaintId,
    collegeId: req.collegeId,
    previousStatus: prevStatus,
    newStatus: status,
    action: `Status Changed to ${status}`,
    performedBy: req.user._id,
    actorLabel: `${req.user.name} (Admin)`,
    remarks: resolutionDetails.trim() || remarks.trim() || `Updated status to ${status}.`,
  });

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'COMPLAINT_STATUS_UPDATED',
    entityType: 'Complaint',
    entityId: complaint.complaintId,
    metadata: { previousStatus: prevStatus, newStatus: status },
    ipAddress: req.ip,
  });

  const reporterId = await getReporterIdForNotification(complaint);
  if (reporterId) {
    await notifyUser({
      recipientId: reporterId,
      collegeId: req.collegeId,
      title: `Status Update: ${complaint.complaintId}`,
      message: `Your grievance status changed from "${prevStatus}" to "${status}".`,
      type: status === 'Resolved' ? 'resolution' : status === 'Awaiting Information' ? 'info_request' : 'status_change',
      complaintId: complaint.complaintId,
      complaintRef: complaint._id,
      complaintModel: 'Complaint',
    });
  }

  const populated = await Complaint.findById(complaint._id)
    .populate('reporterId', 'name email studentId academicYear')
    .populate('assignedDepartmentId', 'name code');

  res.json({
    success: true,
    message: `Status updated to ${status}.`,
    complaint: formatComplaintForViewer(populated, { viewerRole: ROLES.ADMIN }),
  });
});

const markModerationReviewed = asyncHandler(async (req, res) => {
  const { decision = 'Reviewed', notes = '' } = req.body;
  const complaint = await Complaint.findOne({ _id: req.params.id, collegeId: req.collegeId });
  if (!complaint) {
    return res.status(404).json({ success: false, message: 'Complaint not found.' });
  }

  complaint.moderationStatus = decision === 'Clean' ? 'Clean' : 'Reviewed';
  if (notes.trim()) {
    complaint.adminRemarks = notes.trim();
  }
  await complaint.save();

  await recordHistory({
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
    complaintId: complaint.complaintId,
    collegeId: req.collegeId,
    previousStatus: complaint.status,
    newStatus: complaint.status,
    action: 'Moderation Review Completed',
    performedBy: req.user._id,
    actorLabel: `${req.user.name} (Admin)`,
    remarks: notes.trim() || 'Flagged language reviewed; complaint kept active for resolution.',
  });

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'MODERATION_REVIEWED',
    entityType: 'Complaint',
    entityId: complaint.complaintId,
    metadata: { decision: complaint.moderationStatus },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'Moderation review recorded.',
    complaint: formatComplaintForViewer(complaint, { viewerRole: ROLES.ADMIN }),
  });
});

/**
 * Audited confidential identity access for extreme safety/legal escalations only.
 */
const revealConfidentialIdentity = asyncHandler(async (req, res) => {
  const justification = String(req.body.justification || '').trim();
  if (justification.length < 15) {
    return res.status(400).json({
      success: false,
      message: 'A formal justification (minimum 15 characters) is mandatory to audit confidential access.',
    });
  }

  const complaint = await Complaint.findOne({ _id: req.params.id, collegeId: req.collegeId });
  if (!complaint || !complaint.isAnonymous) {
    return res.status(404).json({ success: false, message: 'Anonymous complaint record not found.' });
  }

  const vault = await ConfidentialReporter.findOne({
    complaintRef: complaint._id,
    collegeId: req.collegeId,
  }).populate('reporterId', 'name email studentId academicYear departmentId');

  if (!vault) {
    return res.status(404).json({ success: false, message: 'Confidential link record unavailable.' });
  }

  vault.accessLog.push({
    accessedBy: req.user._id,
    justification,
    accessedAt: new Date(),
  });
  await vault.save();

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'CONFIDENTIAL_IDENTITY_ACCESSED',
    entityType: 'Complaint',
    entityId: complaint.complaintId,
    metadata: { justification },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    reporter: vault.reporterId,
    accessCount: vault.accessLog.length,
  });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const { range = '90d', startDate = '', endDate = '' } = req.query;
  const dateFilter = buildDateFilter({ range, startDate, endDate });
  const matchQuery = { collegeId: req.collegeId };
  if (dateFilter) matchQuery.createdAt = dateFilter;

  const college = await College.findById(req.collegeId);
  const overdueDays = college?.settings?.overdueThresholdDays || 7;
  const overdueCutoff = new Date(Date.now() - overdueDays * 24 * 60 * 60 * 1000);

  const [complaints, departments] = await Promise.all([
    Complaint.find(matchQuery).populate('assignedDepartmentId', 'name code'),
    Department.find({ collegeId: req.collegeId }).select('name code'),
  ]);

  // 1. By Category
  const catMap = {};
  for (const c of complaints) {
    catMap[c.category] = (catMap[c.category] || 0) + 1;
  }
  const byCategory = Object.entries(catMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // 2. By Status
  const statusCounts = {};
  COMPLAINT_STATUSES.forEach((s) => (statusCounts[s] = 0));
  for (const c of complaints) {
    statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
  }
  const byStatus = Object.entries(statusCounts).map(([status, count]) => ({ status, count }));

  // 3. Monthly Trends
  const monthMap = {};
  for (const c of complaints) {
    const d = new Date(c.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!monthMap[key]) {
      monthMap[key] = {
        monthKey: key,
        label: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        submitted: 0,
        resolved: 0,
        pending: 0,
      };
    }
    monthMap[key].submitted += 1;
    if (c.status === 'Resolved') monthMap[key].resolved += 1;
    else if (c.status !== 'Rejected') monthMap[key].pending += 1;
  }
  const monthlyTrends = Object.values(monthMap).sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  // 4. Department-wise Complaints
  const deptStatsMap = {};
  departments.forEach((d) => {
    deptStatsMap[String(d._id)] = { name: d.code, fullName: d.name, total: 0, resolved: 0, open: 0 };
  });
  deptStatsMap.unassigned = { name: 'Unassigned', fullName: 'Unassigned / Pending Review', total: 0, resolved: 0, open: 0 };

  for (const c of complaints) {
    const key = c.assignedDepartmentId ? String(c.assignedDepartmentId._id) : 'unassigned';
    if (!deptStatsMap[key]) {
      deptStatsMap[key] = {
        name: c.assignedDepartmentId?.code || 'Other',
        fullName: c.assignedDepartmentId?.name || 'Other',
        total: 0,
        resolved: 0,
        open: 0,
      };
    }
    deptStatsMap[key].total += 1;
    if (c.status === 'Resolved') deptStatsMap[key].resolved += 1;
    else if (c.status !== 'Rejected') deptStatsMap[key].open += 1;
  }
  const byDepartment = Object.values(deptStatsMap).filter((d) => d.total > 0);

  // 5. KPIs & Recurring patterns
  const total = complaints.length;
  const resolvedList = complaints.filter((c) => c.status === 'Resolved');
  const rejectedCount = complaints.filter((c) => c.status === 'Rejected').length;
  const pendingCount = complaints.filter((c) => !['Resolved', 'Rejected'].includes(c.status)).length;
  const overdueCount = complaints.filter(
    (c) => !['Resolved', 'Rejected'].includes(c.status) && c.createdAt < overdueCutoff
  ).length;

  let avgResolutionHours = 0;
  const timedResolved = resolvedList.filter((c) => c.resolvedAt);
  if (timedResolved.length > 0) {
    const ms = timedResolved.reduce((acc, c) => acc + Math.max(0, new Date(c.resolvedAt) - new Date(c.createdAt)), 0);
    avgResolutionHours = Math.round((ms / timedResolved.length / (1000 * 60 * 60)) * 10) / 10;
  }

  const actionable = Math.max(0, total - rejectedCount);
  const resolutionPercentage = actionable > 0 ? Math.round((resolvedList.length / actionable) * 1000) / 10 : 0;

  const topDepartment = [...byDepartment]
    .filter((d) => d.name !== 'Unassigned')
    .sort((a, b) => b.total - a.total)[0] || null;

  // Recurring category+location combinations
  const patternMap = {};
  for (const c of complaints) {
    const key = `${c.category}::${(c.location || 'General Campus').trim()}`;
    if (!patternMap[key]) {
      patternMap[key] = { category: c.category, location: c.location || 'General Campus', count: 0 };
    }
    patternMap[key].count += 1;
  }
  const recurringPatterns = Object.values(patternMap)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  res.json({
    success: true,
    analytics: {
      kpis: {
        total,
        resolved: resolvedList.length,
        pending: pendingCount,
        rejected: rejectedCount,
        overdue: overdueCount,
        avgResolutionHours,
        avgResolutionDays: Math.round((avgResolutionHours / 24) * 10) / 10,
        resolutionPercentage,
        mostReportedCategory: byCategory[0] || null,
        highestVolumeDepartment: topDepartment,
      },
      byCategory,
      byStatus,
      monthlyTrends,
      byDepartment,
      pendingVsResolved: [
        { name: 'Resolved', value: resolvedList.length },
        { name: 'Pending / Active', value: pendingCount },
        { name: 'Rejected', value: rejectedCount },
      ],
      recurringPatterns,
    },
  });
});

function buildReportQuery(collegeId, queryParams) {
  const { startDate, endDate, departmentId, category, status, priority } = queryParams;
  const query = { collegeId };
  const dateFilter = buildDateFilter({ startDate, endDate });
  if (dateFilter) query.createdAt = dateFilter;
  if (departmentId && mongoose.isValidObjectId(departmentId)) query.assignedDepartmentId = departmentId;
  if (category) query.category = category;
  if (status) query.status = status;
  if (priority) query.priority = priority;
  return query;
}

const getReports = asyncHandler(async (req, res) => {
  const query = buildReportQuery(req.collegeId, req.query);
  const complaints = await Complaint.find(query)
    .populate('reporterId', 'name studentId academicYear')
    .populate('assignedDepartmentId', 'name code')
    .sort({ createdAt: -1 })
    .limit(500);

  const total = complaints.length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const pending = complaints.filter((c) => !['Resolved', 'Rejected'].includes(c.status)).length;
  const rejected = complaints.filter((c) => c.status === 'Rejected').length;

  const categoryBreakdown = {};
  const departmentBreakdown = {};
  complaints.forEach((c) => {
    categoryBreakdown[c.category] = (categoryBreakdown[c.category] || 0) + 1;
    const deptName = c.assignedDepartmentId?.name || 'Unassigned';
    departmentBreakdown[deptName] = (departmentBreakdown[deptName] || 0) + 1;
  });

  res.json({
    success: true,
    summary: {
      total,
      resolved,
      pending,
      rejected,
      resolutionRate: total - rejected > 0 ? Math.round((resolved / (total - rejected)) * 1000) / 10 : 0,
      categoryBreakdown,
      departmentBreakdown,
    },
    records: complaints.map((c) => formatComplaintForViewer(c, { viewerRole: ROLES.ADMIN })),
  });
});

const exportReportsCsv = asyncHandler(async (req, res) => {
  const query = buildReportQuery(req.collegeId, req.query);
  const complaints = await Complaint.find(query)
    .populate('reporterId', 'name studentId')
    .populate('assignedDepartmentId', 'name code')
    .sort({ createdAt: -1 })
    .limit(2000);

  const headers = [
    'Complaint ID',
    'Title',
    'Category',
    'Location',
    'Reporter',
    'Anonymous',
    'Department',
    'Priority',
    'Status',
    'Moderation',
    'Submitted At',
    'Resolved At',
  ];

  const rows = complaints.map((doc) => {
    const safe = formatComplaintForViewer(doc, { viewerRole: ROLES.ADMIN });
    return [
      safe.complaintId,
      safe.title,
      safe.category,
      safe.location || 'N/A',
      safe.isAnonymous ? 'Anonymous Reporter' : safe.reporter?.name || 'Student',
      safe.isAnonymous ? 'Yes' : 'No',
      safe.assignedDepartmentId?.name || 'Unassigned',
      safe.priority,
      safe.status,
      safe.moderationStatus,
      new Date(safe.createdAt).toISOString(),
      safe.resolvedAt ? new Date(safe.resolvedAt).toISOString() : '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'REPORT_EXPORTED_CSV',
    entityType: 'Report',
    entityId: `csv-${Date.now()}`,
    metadata: { rowCount: complaints.length },
    ipAddress: req.ip,
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="kitseye-grievance-report-${Date.now()}.csv"`);
  res.send(csv);
});

const getUsers = asyncHandler(async (req, res) => {
  const { role = '', accountStatus = '', q = '' } = req.query;
  const query = { collegeId: req.collegeId };
  if (role) query.role = role;
  if (accountStatus) query.accountStatus = accountStatus;
  if (q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: regex }, { email: regex }, { studentId: regex }, { facultyId: regex }];
  }

  const users = await User.find(query)
    .populate('departmentId', 'name code')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    users: users.map((u) => u.toSafeJSON()),
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { accountStatus } = req.body;
  if (!Object.values(ACCOUNT_STATUS).includes(accountStatus)) {
    return res.status(400).json({ success: false, message: 'Invalid account status.' });
  }

  const targetUser = await User.findOne({ _id: req.params.id, collegeId: req.collegeId });
  if (!targetUser) {
    return res.status(404).json({ success: false, message: 'User not found in your college.' });
  }
  if (String(targetUser._id) === String(req.user._id) && accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    return res.status(400).json({ success: false, message: 'You cannot suspend your own administrator account.' });
  }

  targetUser.accountStatus = accountStatus;
  await targetUser.save();

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'USER_STATUS_UPDATED',
    entityType: 'User',
    entityId: String(targetUser._id),
    metadata: { accountStatus, targetRole: targetUser.role },
    ipAddress: req.ip,
  });

  if (accountStatus === ACCOUNT_STATUS.ACTIVE) {
    await notifyUser({
      recipientId: targetUser._id,
      collegeId: req.collegeId,
      title: 'Account Activated',
      message: 'Your institutional KitsEye account has been approved and activated.',
      type: 'account',
    });
  }

  const populated = await User.findById(targetUser._id).populate('departmentId', 'name code');
  res.json({
    success: true,
    message: `User account marked as ${accountStatus}.`,
    user: populated.toSafeJSON(),
  });
});

const provisionStaffUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, departmentId, facultyId, designation } = req.body;
  if (![ROLES.DEPARTMENT_HEAD, ROLES.FACULTY, ROLES.ADMIN].includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid institutional role.' });
  }
  if (!name || !email || !password || password.length < 6) {
    return res.status(400).json({ success: false, message: 'Name, email, and password (6+ chars) are required.' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    return res.status(409).json({ success: false, message: 'Email already registered.' });
  }

  let dept = null;
  if (departmentId && mongoose.isValidObjectId(departmentId)) {
    dept = await Department.findOne({ _id: departmentId, collegeId: req.collegeId });
    if (!dept) {
      return res.status(400).json({ success: false, message: 'Department not found in your college.' });
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const created = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    collegeId: req.collegeId,
    departmentId: dept?._id || null,
    facultyId: facultyId ? facultyId.trim().toUpperCase() : undefined,
    designation: designation || (role === ROLES.DEPARTMENT_HEAD ? 'Department Head' : 'Administrator'),
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  if (role === ROLES.DEPARTMENT_HEAD && dept) {
    dept.headId = created._id;
    await dept.save();
  }

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'STAFF_USER_PROVISIONED',
    entityType: 'User',
    entityId: String(created._id),
    metadata: { role, departmentId: dept?._id },
    ipAddress: req.ip,
  });

  const populated = await User.findById(created._id).populate('departmentId', 'name code');
  res.status(201).json({
    success: true,
    message: `${role.replace('_', ' ')} account created successfully.`,
    user: populated.toSafeJSON(),
  });
});

const getSettings = asyncHandler(async (req, res) => {
  const college = await College.findById(req.collegeId);
  res.json({ success: true, college });
});

const updateSettings = asyncHandler(async (req, res) => {
  const { name, address, contactEmail, settings } = req.body;
  const college = await College.findById(req.collegeId);
  if (!college) {
    return res.status(404).json({ success: false, message: 'College not found.' });
  }

  if (name && name.trim()) college.name = name.trim();
  if (typeof address === 'string') college.address = address.trim();
  if (contactEmail && contactEmail.trim()) college.contactEmail = contactEmail.trim().toLowerCase();

  if (settings && typeof settings === 'object') {
    if (Array.isArray(settings.complaintCategories)) {
      const cleaned = settings.complaintCategories.map((c) => String(c).trim()).filter(Boolean);
      if (cleaned.length > 0) college.settings.complaintCategories = cleaned;
    }
    if (Array.isArray(settings.moderationKeywords)) {
      college.settings.moderationKeywords = settings.moderationKeywords
        .map((k) => String(k).trim().toLowerCase())
        .filter(Boolean);
    }
    if (settings.overdueThresholdDays !== undefined) {
      college.settings.overdueThresholdDays = Math.min(60, Math.max(1, Number(settings.overdueThresholdDays) || 7));
    }
    if (typeof settings.allowAnonymous === 'boolean') {
      college.settings.allowAnonymous = settings.allowAnonymous;
    }
    if (typeof settings.requireFacultyApproval === 'boolean') {
      college.settings.requireFacultyApproval = settings.requireFacultyApproval;
    }
    if (typeof settings.brandingTagline === 'string' && settings.brandingTagline.trim()) {
      college.settings.brandingTagline = settings.brandingTagline.trim();
    }
  }

  await college.save();

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'INSTITUTION_SETTINGS_UPDATED',
    entityType: 'College',
    entityId: String(college._id),
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Institutional settings updated.', college });
});

const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find({ collegeId: req.collegeId })
    .populate('actorId', 'name email role')
    .sort({ timestamp: -1 })
    .limit(100);

  res.json({ success: true, logs });
});

// Isolated Faculty Complaints Management for Admins
const getAdminFacultyComplaints = asyncHandler(async (req, res) => {
  const { status = '', q = '' } = req.query;
  const query = { collegeId: req.collegeId };
  if (status) query.status = status;
  if (q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ complaintId: regex }, { title: regex }, { category: regex }];
  }

  const complaints = await FacultyComplaint.find(query)
    .populate('reporterId', 'name email facultyId designation departmentId')
    .populate({ path: 'reporterId', populate: { path: 'departmentId', select: 'name code' } })
    .sort({ createdAt: -1 });

  res.json({ success: true, complaints });
});

const getAdminFacultyComplaintById = asyncHandler(async (req, res) => {
  const complaint = await FacultyComplaint.findOne({ _id: req.params.id, collegeId: req.collegeId })
    .populate('reporterId', 'name email facultyId designation departmentId');

  if (!complaint) {
    return res.status(404).json({ success: false, message: 'Faculty grievance not found.' });
  }

  const history = await ComplaintHistory.find({
    complaintRef: complaint._id,
    complaintModel: 'FacultyComplaint',
    collegeId: req.collegeId,
  }).sort({ timestamp: 1 });

  res.json({ success: true, complaint, history });
});

const updateAdminFacultyComplaintStatus = asyncHandler(async (req, res) => {
  const { status, remarks = '', resolutionDetails = '', priority } = req.body;
  if (!COMPLAINT_STATUSES.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status.' });
  }

  const complaint = await FacultyComplaint.findOne({ _id: req.params.id, collegeId: req.collegeId });
  if (!complaint) {
    return res.status(404).json({ success: false, message: 'Faculty grievance not found.' });
  }

  if (status === 'Rejected' && !remarks.trim()) {
    return res.status(400).json({ success: false, message: 'Rejection reason is required.' });
  }

  const prevStatus = complaint.status;
  complaint.status = status;
  if (priority && PRIORITIES.includes(priority)) complaint.priority = priority;
  if (remarks.trim()) complaint.adminRemarks = remarks.trim();
  if (status === 'Rejected') complaint.rejectionReason = remarks.trim();
  if (status === 'Resolved') {
    complaint.resolutionDetails = resolutionDetails.trim() || remarks.trim() || 'Resolved by administration.';
    complaint.resolvedAt = new Date();
  }
  await complaint.save();

  await recordHistory({
    complaintRef: complaint._id,
    complaintModel: 'FacultyComplaint',
    complaintId: complaint.complaintId,
    collegeId: req.collegeId,
    previousStatus: prevStatus,
    newStatus: status,
    action: `Faculty Grievance ${status}`,
    performedBy: req.user._id,
    actorLabel: `${req.user.name} (Admin)`,
    remarks: resolutionDetails.trim() || remarks.trim() || `Status updated to ${status}.`,
  });

  await notifyUser({
    recipientId: complaint.reporterId,
    collegeId: req.collegeId,
    title: `Faculty Grievance Update: ${complaint.complaintId}`,
    message: `Status updated from "${prevStatus}" to "${status}".`,
    type: 'faculty',
    complaintId: complaint.complaintId,
    complaintRef: complaint._id,
    complaintModel: 'FacultyComplaint',
  });

  res.json({ success: true, message: 'Faculty grievance updated.', complaint });
});

module.exports = {
  getDashboardOverview,
  getAdminComplaints,
  approveComplaint,
  rejectComplaint,
  assignComplaint,
  updateComplaintStatus,
  markModerationReviewed,
  revealConfidentialIdentity,
  getAnalytics,
  getReports,
  exportReportsCsv,
  getUsers,
  updateUserStatus,
  provisionStaffUser,
  getSettings,
  updateSettings,
  getAuditLogs,
  getAdminFacultyComplaints,
  getAdminFacultyComplaintById,
  updateAdminFacultyComplaintStatus,
};
