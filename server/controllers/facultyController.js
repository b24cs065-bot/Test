const mongoose = require('mongoose');
const FacultyComplaint = require('../models/FacultyComplaint');
const ComplaintHistory = require('../models/ComplaintHistory');
const College = require('../models/College');
const { nextComplaintId } = require('../models/Counter');
const { PRIORITIES, FACULTY_CATEGORIES } = require('../config/constants');
const { asyncHandler } = require('../middleware/errorHandler');
const { recordHistory, recordAudit } = require('../services/auditService');
const { notifyUser, notifyAdmins } = require('../services/notificationService');

const createFacultyComplaint = asyncHandler(async (req, res) => {
  const { title, category, description, location = '', priority = 'Medium', isConfidential = true } = req.body;

  if (!title || !title.trim() || !description || !description.trim() || !FACULTY_CATEGORIES.includes(category)) {
    return res.status(400).json({
      success: false,
      message: 'Valid title, faculty grievance category, and detailed description are required.',
    });
  }

  const college = await College.findById(req.collegeId);
  const complaintId = await nextComplaintId(college.code, true);
  const attachments = (req.files || []).map((file) => ({
    originalName: file.originalname,
    storedName: file.filename,
    mimeType: file.mimetype,
    size: file.size,
  }));

  const complaint = await FacultyComplaint.create({
    complaintId,
    title: title.trim(),
    category,
    description: description.trim(),
    location: location.trim(),
    collegeId: req.collegeId,
    reporterId: req.user._id,
    isConfidential: isConfidential === true || isConfidential === 'true',
    priority: PRIORITIES.includes(priority) ? priority : 'Medium',
    attachments,
    status: 'Pending Review',
  });

  await recordHistory({
    complaintRef: complaint._id,
    complaintModel: 'FacultyComplaint',
    complaintId,
    collegeId: req.collegeId,
    previousStatus: null,
    newStatus: 'Pending Review',
    action: 'Faculty Grievance Submitted',
    performedBy: req.user._id,
    actorLabel: req.user.name,
    remarks: 'Submitted via isolated faculty grievance channel.',
  });

  await recordAudit({
    collegeId: req.collegeId,
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'FACULTY_COMPLAINT_SUBMITTED',
    entityType: 'FacultyComplaint',
    entityId: complaintId,
    metadata: { category },
    ipAddress: req.ip,
  });

  await notifyUser({
    recipientId: req.user._id,
    collegeId: req.collegeId,
    title: 'Faculty Grievance Submitted',
    message: `Your confidential faculty grievance ${complaintId} has been logged.`,
    type: 'faculty',
    complaintId,
    complaintRef: complaint._id,
    complaintModel: 'FacultyComplaint',
  });

  await notifyAdmins({
    collegeId: req.collegeId,
    title: 'New Faculty Grievance Submitted',
    message: `Confidential faculty grievance ${complaintId} (${category}) awaits administrative review.`,
    type: 'faculty',
    complaintId,
    complaintRef: complaint._id,
    complaintModel: 'FacultyComplaint',
  });

  res.status(201).json({
    success: true,
    message: 'Faculty grievance submitted through confidential workflow.',
    complaint,
  });
});

const getMyFacultyComplaints = asyncHandler(async (req, res) => {
  const { status = '', q = '' } = req.query;
  const baseFilter = { collegeId: req.collegeId, reporterId: req.user._id };

  const allOwn = await FacultyComplaint.find(baseFilter).select('status');
  const stats = {
    total: allOwn.length,
    pendingReview: allOwn.filter((c) => c.status === 'Pending Review').length,
    inProgress: allOwn.filter((c) => ['Approved', 'In Progress', 'Awaiting Information'].includes(c.status)).length,
    resolved: allOwn.filter((c) => c.status === 'Resolved').length,
  };

  const query = { ...baseFilter };
  if (status) query.status = status;
  if (q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ complaintId: regex }, { title: regex }, { category: regex }];
  }

  const complaints = await FacultyComplaint.find(query).sort({ createdAt: -1 });
  res.json({ success: true, stats, complaints });
});

const getFacultyComplaintById = asyncHandler(async (req, res) => {
  const query = mongoose.isValidObjectId(req.params.id)
    ? { _id: req.params.id, collegeId: req.collegeId }
    : { complaintId: req.params.id, collegeId: req.collegeId };

  const complaint = await FacultyComplaint.findOne(query).populate(
    'reporterId',
    'name email facultyId designation departmentId'
  );

  if (!complaint) {
    return res.status(404).json({ success: false, message: 'Faculty grievance not found.' });
  }

  // Strictly only the submitting faculty member (or college admin via admin endpoint)
  if (String(complaint.reporterId._id) !== String(req.user._id)) {
    return res.status(403).json({
      success: false,
      message: 'Confidential faculty grievances can only be viewed by the submitting faculty member.',
    });
  }

  const history = await ComplaintHistory.find({
    complaintRef: complaint._id,
    complaintModel: 'FacultyComplaint',
    collegeId: req.collegeId,
  }).sort({ timestamp: 1 });

  res.json({ success: true, complaint, history });
});

module.exports = {
  createFacultyComplaint,
  getMyFacultyComplaints,
  getFacultyComplaintById,
};
