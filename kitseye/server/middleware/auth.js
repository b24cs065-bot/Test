const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ACCOUNT_STATUS } = require('../config/constants');

/**
 * Verifies JWT token, loads user from MongoDB, and attaches req.user.
 * Never trusts role or collegeId from request body/query.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ success: false, message: 'Server auth configuration missing.' });
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.userId)
      .populate('collegeId', 'name code contactEmail logo settings subscriptionPlan subscriptionStatus')
      .populate('departmentId', 'name code');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid session. Account not found.' });
    }

    if (user.accountStatus === ACCOUNT_STATUS.PENDING) {
      return res.status(403).json({
        success: false,
        message: 'Your account is pending administrator approval.',
      });
    }

    if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Contact your college administrator.',
      });
    }

    req.user = user;
    req.collegeId = user.collegeId?._id || user.collegeId;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
  }
}

/**
 * Enforces role-based authorization on routes.
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to perform this action.',
      });
    }
    next();
  };
}

module.exports = {
  authenticate,
  authorize,
};
