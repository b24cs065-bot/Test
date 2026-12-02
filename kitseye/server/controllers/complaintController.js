const mongoose = require('mongoose');
const Complaint = require('../models/Complaint');
const ConfidentialReporter = require('../models/ConfidentialReporter');
const ComplaintHistory = require('../models/ComplaintHistory');
const Department = require('../models/Department');
const College = require('../models/College');
const { nextComplaintId } = require('../models/Counter');
const { ROLES, CATEGORY_DEPARTMENT_MAP, PRIORITIES } = require('../config/constants');
const { asyncHandler } = require('../middleware/errorHandler');
const { analyzeContent } = require('../services/moderationService');
const { recordHistory, recordAudit } = require('../services/auditService');
const { notifyUser, notifyAdmins, notifyDepartmentHead } = require('../services/notificationService');
const { formatComplaintForViewer } = require('../utils/complaintHelpers');

async function findComplaintAuthorized(idParam, user, collegeId) {
  const query = mongoose.isValidObjectId(idParam)
    ? { _id: idParam, collegeId }
    : { complaintId: idParam, collegeId };

  const complaint = await Complaint.findOne(query)
    .populate('reporterId', 'name email studentId academicYear departmentId')
    .populate('suggestedDepartmentId', 'name code')
    .populate('assignedDepartmentId', 'name code')
    .populate('assignedTo', 'name email designation');

  if (!complaint) {
    return { errorStatus: 404, errorMessage: 'Complaint not found.' };
  }

  if (user.role === ROLES.ADMIN) {
    return { complaint };
  }

  if (user.role === ROLES.DEPARTMENT_HEAD) {
    const deptId = user.departmentId?._id || user.departmentId;
    if (
      !complaint.assignedDepartmentId ||
      String(complaint.assignedDepartmentId._id) !== String(deptId)
    ) {
      return { errorStatus: 403, errorMessage: 'You are not authorized to access another department’s complaint.' };
    }
    return { complaint };
  }

  if (user.role === ROLES.STUDENT) {
    if (complaint.reporterId && String(complaint.reporterId._id) === String(user._id)) {
      return { complaint };
    }
    if (complaint.isAnonymous) {
      const link = await ConfidentialReporter.findOne({
        complaintRef: complaint._id,
        collegeId,
        reporterId: user._id,
      });
      if (link) {
        return { complaint };
      }
    }
    return { errorStatus: 403, errorMessage: 'You are not authorized to access another student’s complaint.' };
  }

  return { errorStatus: 403, errorMessage: 'Unauthorized access.' };
}

const createComplaint = asyncHandler(async (req, res) => {
  const {
    title,
    category,
    description,
    location = '',
    suggestedDepartmentId,
    isAnonymous,
    isGenuineConfirmed,
    priority = 'Medium',
  } = req.body;

  const confirmed = isGenuineConfirmed === true || isGenuineConfirmed === 'true';
  if (!confirmed) {
    return res.status(400).json({
      success: false,
      message: 'You must confirm that the submitted grievance information is genuine.',
    });
  }

  if (!title || !title.trim() || !category || !description || !description.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Title, category, and detailed description are required.',
    });
  }

  const college = await College.findById(req.collegeId);
  const anonymousFlag = isAnonymous === true || isAnonymous === 'true';
  if (anonymousFlag && college?.settings?.allowAnonymous === false) {
    return res.status(403).json({
      success: false,
      message: 'Anonymous submissions are currently disabled by institution settings.',
    });
  }

  // Determine suggested department (validate within college or auto-suggest from category)
  let resolvedSuggestedDept = null;
  if (suggestedDepartmentId && mongoose.isValidObjectId(suggestedDepartmentId)) {
    resolvedSuggestedDept = await Department.findOne({
      _id: suggestedDepartmentId,
      collegeId: req.collegeId,
    });
  }
  if (!resolvedSuggestedDept) {
    const mappedCode = CATEGORY_DEPARTMENT_MAP[category] || 'ADMIN';
    resolvedSuggestedDept = await Department.findOne({
      collegeId: req.collegeId,
      code: mappedCode,
    });
  }

  const moderation = await analyzeContent({
    title: title.trim(),
    description: description.trim(),
    customKeywords: college?.settings?.moderationKeywords || [],
  });

  const attachments = (req.files || []).map((file) => ({
    originalName: file.originalname,
    storedName: file.filename,
    mimeType: file.mimetype,
    size: file.size,
  }));

  const safePriority = PRIORITIES.includes(priority) ? priority : 'Medium';
  const complaintId = await nextComplaintId(college.code, false);

  const complaint = await Complaint.create({
    complaintId,
    title: title.trim(),
    category: category.trim(),
    description: description.trim(),
    location: location.trim(),
    collegeId: req.collegeId,
    // Keep reporterId null for anonymous complaints so ordinary queries never expose identity
    reporterId: anonymousFlag ? null : req.user._id,
    isAnonymous: anonymousFlag,
    isGenuineConfirmed: true,
    suggestedDepartmentId: resolvedSuggestedDept?._id || null,
    status: 'Pending Review',
    priority: safePriority,
    attachments,
    moderationStatus: moderation.moderationStatus,
    moderationReason: moderation.moderationReason,
    flaggedKeywords: moderation.matchedKeywords,
  });

  if (anonymousFlag) {
    await ConfidentialReporter.create({
      complaintRef: complaint._id,
      collegeId: req.collegeId,
      reporterId: req.user._id,
    });
  }

  await recordHistory({
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
    complaintId,
    collegeId: req.collegeId,
    previousStatus: null,
    newStatus: 'Pending Review',
    action: 'Complaint Submitted',
    performedBy: anonymousFlag ? null : req.user._id,
    actorLabel: anonymousFlag ? 'Anonymous Reporter' : req.user.name,
    remarks: anonymousFlag
      ? 'Submitted in anonymous reporting mode.'
      : 'Submitted by student.',
  });

  await recordAudit({
    collegeId: req.collegeId,
    actorId: anonymousFlag ? null : req.user._id,
    actorRole: anonymousFlag ? 'anonymous_student' : req.user.role,
    action: 'COMPLAINT_SUBMITTED',
    entityType: 'Complaint',
    entityId: complaintId,
    metadata: { category, isAnonymous: anonymousFlag, moderationStatus: moderation.moderationStatus },
    ipAddress: req.ip,
  });

  await notifyUser({
    recipientId: req.user._id,
    collegeId: req.collegeId,
    title: 'Grievance Submitted Successfully',
    message: `Your grievance ${complaintId} ("${complaint.title}") has been received and is pending review.`,
    type: 'submission',
    complaintId,
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
  });

  await notifyAdmins({
    collegeId: req.collegeId,
    title: moderation.moderationStatus === 'Flagged' ? 'New Flagged Grievance Submitted' : 'New Grievance Pending Review',
    message:
      moderation.moderationStatus === 'Flagged'
        ? `Grievance ${complaintId} was flagged by moderation for admin review.`
        : `New ${category} grievance ${complaintId} submitted for review.`,
    type: moderation.moderationStatus === 'Flagged' ? 'moderation' : 'submission',
    complaintId,
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
  });

  const populated = await Complaint.findById(complaint._id)
    .populate('suggestedDepartmentId', 'name code')
    .populate('assignedDepartmentId', 'name code');

  res.status(201).json({
    success: true,
    message: 'Your grievance has been successfully submitted.',
    complaint: formatComplaintForViewer(populated, {
      viewerRole: req.user.role,
      viewerUserId: req.user._id,
    }),
  });
});

const getMyComplaints = asyncHandler(async (req, res) => {
  const {
    q = '',
    status = '',
    category = '',
    sort = 'newest',
    page = 1,
    limit = 10,
  } = req.query;

  const anonLinks = await ConfidentialReporter.find({
    collegeId: req.collegeId,
    reporterId: req.user._id,
  }).select('complaintRef');
  const anonIds = anonLinks.map((l) => l.complaintRef);

  const ownershipFilter = {
    collegeId: req.collegeId,
    $or: [{ reporterId: req.user._id }, { _id: { $in: anonIds } }],
  };

  // Live statistics from database for this student
  const allOwn = await Complaint.find(ownershipFilter).select('status');
  const stats = {
    total: allOwn.length,
    pendingReview: allOwn.filter((c) => c.status === 'Pending Review').length,
    inProgress: allOwn.filter((c) => ['Approved', 'In Progress', 'Awaiting Information'].includes(c.status)).length,
    resolved: allOwn.filter((c) => c.status === 'Resolved').length,
    rejected: allOwn.filter((c) => c.status === 'Rejected').length,
  };

  const query = { ...ownershipFilter };
  if (status) query.status = status;
  if (category) query.category = category;
  if (q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$and = [{ $or: [{ title: regex }, { complaintId: regex }, { location: regex }, { category: regex }] }];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    updated: { updatedAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [items, totalItems] = await Promise.all([
    Complaint.find(query)
      .populate('suggestedDepartmentId', 'name code')
      .populate('assignedDepartmentId', 'name code')
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum),
    Complaint.countDocuments(query),
  ]);

  const formatted = items.map((item) =>
    formatComplaintForViewer(item, { viewerRole: req.user.role, viewerUserId: req.user._id })
  );

  res.json({
    success: true,
    stats,
    complaints: formatted,
    pagination: {
      page: pageNum,
      limit: limitNum,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limitNum)),
    },
  });
});

const getComplaintById = asyncHandler(async (req, res) => {
  const { complaint, errorStatus, errorMessage } = await findComplaintAuthorized(
    req.params.id,
    req.user,
    req.collegeId
  );

  if (errorStatus) {
    return res.status(errorStatus).json({ success: false, message: errorMessage });
  }

  const history = await ComplaintHistory.find({
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
    collegeId: req.collegeId,
  }).sort({ timestamp: 1 });

  res.json({
    success: true,
    complaint: formatComplaintForViewer(complaint, {
      viewerRole: req.user.role,
      viewerUserId: req.user._id,
    }),
    history,
  });
});

const getComplaintHistory = asyncHandler(async (req, res) => {
  const { complaint, errorStatus, errorMessage } = await findComplaintAuthorized(
    req.params.id,
    req.user,
    req.collegeId
  );

  if (errorStatus) {
    return res.status(errorStatus).json({ success: false, message: errorMessage });
  }

  const history = await ComplaintHistory.find({
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
    collegeId: req.collegeId,
  }).sort({ timestamp: 1 });

  res.json({ success: true, history });
});

const submitFeedback = asyncHandler(async (req, res) => {
  const { complaint, errorStatus, errorMessage } = await findComplaintAuthorized(
    req.params.id,
    req.user,
    req.collegeId
  );

  if (errorStatus) {
    return res.status(errorStatus).json({ success: false, message: errorMessage });
  }

  if (complaint.status !== 'Resolved') {
    return res.status(400).json({
      success: false,
      message: 'Feedback can only be submitted after the complaint has been resolved.',
    });
  }

  const rating = Number(req.body.rating);
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
  }

  complaint.studentFeedback = {
    rating,
    comment: String(req.body.comment || '').trim().slice(0, 1000),
    submittedAt: new Date(),
  };
  await complaint.save();

  res.json({
    success: true,
    message: 'Thank you for your feedback.',
    complaint: formatComplaintForViewer(complaint, { viewerRole: req.user.role }),
  });
});

const respondToInfoRequest = asyncHandler(async (req, res) => {
  const { complaint, errorStatus, errorMessage } = await findComplaintAuthorized(
    req.params.id,
    req.user,
    req.collegeId
  );

  if (errorStatus) {
    return res.status(errorStatus).json({ success: false, message: errorMessage });
  }

  if (complaint.status !== 'Awaiting Information') {
    return res.status(400).json({
      success: false,
      message: 'Additional details can only be submitted when status is Awaiting Information.',
    });
  }

  const details = String(req.body.details || '').trim();
  if (!details) {
    return res.status(400).json({ success: false, message: 'Please provide the requested details.' });
  }

  const prevStatus = complaint.status;
  complaint.status = 'In Progress';
  complaint.description = `${complaint.description}\n\n[Reporter Clarification]: ${details}`;
  await complaint.save();

  await recordHistory({
    complaintRef: complaint._id,
    complaintModel: 'Complaint',
    complaintId: complaint.complaintId,
    collegeId: req.collegeId,
    previousStatus: prevStatus,
    newStatus: 'In Progress',
    action: 'Additional Information Provided',
    performedBy: complaint.isAnonymous ? null : req.user._id,
    actorLabel: complaint.isAnonymous ? 'Anonymous Reporter' : req.user.name,
    remarks: details,
  });

  if (complaint.assignedDepartmentId) {
    await notifyDepartmentHead({
      collegeId: req.collegeId,
      departmentId: complaint.assignedDepartmentId._id || complaint.assignedDepartmentId,
      title: `Clarification Received: ${complaint.complaintId}`,
      message: `The reporter responded to your information request on ${complaint.complaintId}.`,
      type: 'info_request',
      complaintId: complaint.complaintId,
      complaintRef: complaint._id,
    });
  }

  res.json({
    success: true,
    message: 'Your response has been added and the grievance is back in progress.',
    complaint: formatComplaintForViewer(complaint, { viewerRole: req.user.role }),
  });
});

module.exports = {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  getComplaintHistory,
  submitFeedback,
  respondToInfoRequest,
  findComplaintAuthorized,
};
