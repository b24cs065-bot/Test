const ROLES = {
  STUDENT: 'student',
  FACULTY: 'faculty',
  DEPARTMENT_HEAD: 'department_head',
  ADMIN: 'admin',
};

const ACCOUNT_STATUS = {
  PENDING: 'pending',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
};

const COMPLAINT_STATUSES = [
  'Pending Review',
  'Approved',
  'In Progress',
  'Awaiting Information',
  'Resolved',
  'Rejected',
];

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const STUDENT_CATEGORIES = [
  'Academic',
  'Infrastructure',
  'Hostel',
  'Transport',
  'Cleanliness',
  'IT & Network',
  'Faculty Related',
  'Other',
];

const FACULTY_CATEGORIES = [
  'Workplace Infrastructure',
  'Administrative Issues',
  'Departmental Concerns',
  'Workplace Safety',
  'Facilities',
  'Other',
];

const MODERATION_STATUSES = ['Clean', 'Flagged', 'Reviewed'];

// Maps complaint categories to likely department codes for auto-suggestion
const CATEGORY_DEPARTMENT_MAP = {
  Academic: 'CSE',
  Infrastructure: 'ADMIN',
  Hostel: 'HOSTEL',
  Transport: 'TRANS',
  Cleanliness: 'ADMIN',
  'IT & Network': 'IT',
  'Faculty Related': 'ADMIN',
  Other: 'ADMIN',
};

const DEFAULT_MODERATION_KEYWORDS = [
  // English abusive / threatening terms
  'idiot',
  'stupid',
  'bastard',
  'moron',
  'trash',
  'corrupt',
  'scam',
  'bloody',
  'damn',
  'hell',
  'kill',
  'attack',
  'threat',
  'abuse',
  // Common Hindi / Telugu transliterated profanity foundations (configurable per college)
  'bakwas',
  'bewakoof',
  'ghatiya',
  'kamchor',
  'harami',
  'gadha',
  'chetha',
  'waste fellow',
  'pichoda',
];

module.exports = {
  ROLES,
  ACCOUNT_STATUS,
  COMPLAINT_STATUSES,
  PRIORITIES,
  STUDENT_CATEGORIES,
  FACULTY_CATEGORIES,
  MODERATION_STATUSES,
  CATEGORY_DEPARTMENT_MAP,
  DEFAULT_MODERATION_KEYWORDS,
};
