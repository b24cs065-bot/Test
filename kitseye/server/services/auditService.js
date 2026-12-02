const AuditLog = require('../models/AuditLog');
const ComplaintHistory = require('../models/ComplaintHistory');

async function recordAudit({
  collegeId,
  actorId = null,
  actorRole = 'system',
  action,
  entityType,
  entityId,
  metadata = {},
  ipAddress = '',
}) {
  try {
    return await AuditLog.create({
      collegeId,
      actorId,
      actorRole,
      action,
      entityType,
      entityId: String(entityId),
      metadata,
      ipAddress,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('AuditLog write failed:', err.message);
    }
    return null;
  }
}

async function recordHistory({
  complaintRef,
  complaintModel = 'Complaint',
  complaintId,
  collegeId,
  previousStatus = null,
  newStatus,
  action,
  performedBy = null,
  actorLabel,
  remarks = '',
}) {
  return ComplaintHistory.create({
    complaintRef,
    complaintModel,
    complaintId,
    collegeId,
    previousStatus,
    newStatus,
    action,
    performedBy,
    actorLabel,
    remarks,
  });
}

module.exports = {
  recordAudit,
  recordHistory,
};
