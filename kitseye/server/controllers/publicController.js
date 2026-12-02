const College = require('../models/College');
const Department = require('../models/Department');
const { asyncHandler } = require('../middleware/errorHandler');

const getColleges = asyncHandler(async (req, res) => {
  const colleges = await College.find({ subscriptionStatus: { $in: ['active', 'trialing'] } })
    .select('name code address contactEmail logo settings.complaintCategories settings.allowAnonymous settings.brandingTagline')
    .sort({ name: 1 });

  const collegeIds = colleges.map((c) => c._id);
  const departments = await Department.find({ collegeId: { $in: collegeIds }, isActive: true })
    .select('name code collegeId description')
    .sort({ name: 1 });

  const deptByCollege = {};
  for (const dept of departments) {
    const cid = String(dept.collegeId);
    if (!deptByCollege[cid]) deptByCollege[cid] = [];
    deptByCollege[cid].push(dept);
  }

  const data = colleges.map((c) => ({
    ...c.toObject(),
    departments: deptByCollege[String(c._id)] || [],
  }));

  res.json({ success: true, colleges: data });
});

module.exports = { getColleges };
