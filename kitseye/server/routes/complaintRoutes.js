const express = require('express');
const {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  getComplaintHistory,
  submitFeedback,
  respondToInfoRequest,
} = require('../controllers/complaintController');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadEvidence } = require('../middleware/upload');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorize(ROLES.STUDENT),
  uploadEvidence.array('attachments', 5),
  createComplaint
);

router.get('/my', authorize(ROLES.STUDENT), getMyComplaints);
router.get('/:id', getComplaintById);
router.get('/:id/history', getComplaintHistory);
router.post('/:id/feedback', authorize(ROLES.STUDENT), submitFeedback);
router.post('/:id/respond-info', authorize(ROLES.STUDENT), respondToInfoRequest);

module.exports = router;
