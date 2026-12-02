const express = require('express');
const {
  createFacultyComplaint,
  getMyFacultyComplaints,
  getFacultyComplaintById,
} = require('../controllers/facultyController');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadEvidence } = require('../middleware/upload');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate, authorize(ROLES.FACULTY));

router.post('/complaints', uploadEvidence.array('attachments', 5), createFacultyComplaint);
router.get('/complaints/my', getMyFacultyComplaints);
router.get('/complaints/:id', getFacultyComplaintById);

module.exports = router;
