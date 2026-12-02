const fs = require('fs');
const path = require('path');
const Complaint = require('../models/Complaint');
const FacultyComplaint = require('../models/FacultyComplaint');
const ConfidentialReporter = require('../models/ConfidentialReporter');
const { UPLOAD_ROOT } = require('../middleware/upload');
const { ROLES } = require('../config/constants');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * Serves uploaded evidence files only after verifying JWT authentication,
 * college isolation, and role/ownership authorization on the parent grievance.
 */
const downloadEvidence = asyncHandler(async (req, res) => {
  const { type, complaintId, attachmentId } = req.params;

  let record = null;
  let ownerMatch = false;

  if (type === 'student') {
    record = await Complaint.findOne({ _id: complaintId, collegeId: req.collegeId });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Grievance not found.' });
    }

    if (req.user.role === ROLES.ADMIN) {
      ownerMatch = true;
    } else if (req.user.role === ROLES.DEPARTMENT_HEAD) {
      const deptId = req.user.departmentId?._id || req.user.departmentId;
      ownerMatch =
        record.assignedDepartmentId &&
        String(record.assignedDepartmentId) === String(deptId);
    } else if (req.user.role === ROLES.STUDENT) {
      if (record.reporterId && String(record.reporterId) === String(req.user._id)) {
        ownerMatch = true;
      } else if (record.isAnonymous) {
        const link = await ConfidentialReporter.findOne({
          complaintRef: record._id,
          collegeId: req.collegeId,
          reporterId: req.user._id,
        });
        ownerMatch = Boolean(link);
      }
    }
  } else if (type === 'faculty') {
    record = await FacultyComplaint.findOne({ _id: complaintId, collegeId: req.collegeId });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Faculty grievance not found.' });
    }
    if (req.user.role === ROLES.ADMIN) {
      ownerMatch = true;
    } else if (req.user.role === ROLES.FACULTY) {
      ownerMatch = String(record.reporterId) === String(req.user._id);
    }
  } else {
    return res.status(400).json({ success: false, message: 'Invalid evidence category.' });
  }

  if (!ownerMatch) {
    return res.status(403).json({ success: false, message: 'Access to this attachment is forbidden.' });
  }

  const attachment = record.attachments.id(attachmentId);
  if (!attachment) {
    return res.status(404).json({ success: false, message: 'Attachment not found.' });
  }

  const collegeDir = path.resolve(UPLOAD_ROOT, String(req.collegeId));
  const filePath = path.resolve(collegeDir, path.basename(attachment.storedName));

  if (!filePath.startsWith(collegeDir) || !fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: 'Evidence file no longer exists on server.' });
  }

  res.setHeader('Content-Type', attachment.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(attachment.originalName)}"`);
  res.sendFile(filePath);
});

module.exports = { downloadEvidence };
