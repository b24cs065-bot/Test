const express = require('express');
const { downloadEvidence } = require('../controllers/fileController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/:type/:complaintId/:attachmentId', authenticate, downloadEvidence);

module.exports = router;
