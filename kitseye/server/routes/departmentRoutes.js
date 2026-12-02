const express = require('express');
const {
  listDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentDashboard,
  updateDepartmentComplaint,
} = require('../controllers/departmentController');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

// Department Head portal routes
router.get('/portal/dashboard', authorize(ROLES.DEPARTMENT_HEAD), getDepartmentDashboard);
router.patch('/portal/complaints/:id/update', authorize(ROLES.DEPARTMENT_HEAD), updateDepartmentComplaint);

// Admin department management routes
router.get('/', authorize(ROLES.ADMIN, ROLES.DEPARTMENT_HEAD, ROLES.FACULTY, ROLES.STUDENT), listDepartments);
router.post('/', authorize(ROLES.ADMIN), createDepartment);
router.patch('/:id', authorize(ROLES.ADMIN), updateDepartment);
router.delete('/:id', authorize(ROLES.ADMIN), deleteDepartment);

module.exports = router;
