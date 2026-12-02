const express = require('express');
const { getColleges } = require('../controllers/publicController');

const router = express.Router();

router.get('/colleges', getColleges);

module.exports = router;
