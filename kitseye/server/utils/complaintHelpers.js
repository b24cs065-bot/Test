/**
 * Sanitizes a Complaint document for API output.
 * Ensures anonymous complaints NEVER expose reporter identity to admin, department, or exports.
 */
function formatComplaintForViewer(doc, { viewerRole, viewerUserId } = {}) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };

  if (obj.isAnonymous) {
    delete obj.reporterId;
    obj.reporter = {
      name: 'Anonymous Reporter',
      label: 'Anonymous Reporter',
      isAnonymous: true,
    };
  } else if (obj.reporterId && typeof obj.reporterId === 'object') {
    obj.reporter = {
      _id: obj.reporterId._id,
      name: obj.reporterId.name,
      email: obj.reporterId.email,
      studentId: obj.reporterId.studentId,
      academicYear: obj.reporterId.academicYear,
      departmentId: obj.reporterId.departmentId,
      isAnonymous: false,
    };
  } else {
    obj.reporter = {
      name: 'Student Reporter',
      isAnonymous: false,
    };
  }

  // Only show moderation internal details to admin
  if (viewerRole !== 'admin') {
    delete obj.flaggedKeywords;
    delete obj.moderationReason;
  }

  return obj;
}

/**
 * Escapes CSV cell values and guards against spreadsheet formula injection (=, +, -, @).
 */
function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  let str = String(value);
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

module.exports = {
  formatComplaintForViewer,
  escapeCsvCell,
};
