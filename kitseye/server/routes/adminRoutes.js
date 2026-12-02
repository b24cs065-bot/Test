const express = require('express');
const {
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
} = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/dashboard', getDashboardOverview);
router.get('/complaints', getAdminComplaints);
router.patch('/complaints/:id/approve', approveComplaint);
router.patch('/complaints/:id/reject', rejectComplaint);
router.patch('/complaints/:id/assign', assignComplaint);
router.patch('/complaints/:id/status', updateComplaintStatus);
router.patch('/complaints/:id/moderation', markModerationReviewed);
router.post('/complaints/:id/confidential-identity', revealConfidentialIdentity);

router.get('/analytics', getAnalytics);
router.get('/reports', getReports);
router.get('/reports/export', exportReportsCsv);

router.get('/users', getUsers);
router.post('/users', provisionStaffUser);
router.patch('/users/:id/status', updateUserStatus);

router.get('/settings', getSettings);
router.patch('/settings', updateSettings);
router.get('/audit-logs', getAuditLogs);

router.get('/faculty-complaints', getAdminFacultyComplaints);
router.get('/faculty-complaints/:id', getAdminFacultyComplaintById);
router.patch('/faculty-complaints/:id/status', updateAdminFacultyComplaintStatus);

module.exports = router;
