const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const College = require('../models/College');
const Department = require('../models/Department');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const ConfidentialReporter = require('../models/ConfidentialReporter');
const ComplaintHistory = require('../models/ComplaintHistory');
const FacultyComplaint = require('../models/FacultyComplaint');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const { Counter, nextComplaintId } = require('../models/Counter');
const { ROLES, ACCOUNT_STATUS } = require('../config/constants');

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

async function seedDatabase({ silent = false } = {}) {
  await Promise.all([
    College.deleteMany({}),
    Department.deleteMany({}),
    User.deleteMany({}),
    Complaint.deleteMany({}),
    ConfidentialReporter.deleteMany({}),
    ComplaintHistory.deleteMany({}),
    FacultyComplaint.deleteMany({}),
    Notification.deleteMany({}),
    AuditLog.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  // 1. Colleges
  const kitsw = await College.create({
    name: 'Kakatiya Institute of Technology & Science, Warangal',
    code: 'KITSW',
    address: 'Opp. Yerragattu Gutta, Hasanparthy, Warangal, Telangana 506015',
    contactEmail: 'grievance@kitsw.edu',
    subscriptionPlan: 'annual_b2b',
    subscriptionStatus: 'active',
  });

  const apex = await College.create({
    name: 'Apex Institute of Engineering & Technology',
    code: 'APEX',
    address: 'Tech Park Road, Hyderabad, Telangana 500081',
    contactEmail: 'support@apex.edu',
    subscriptionPlan: 'trial',
    subscriptionStatus: 'trialing',
  });

  // 2. Departments for KITSW
  const deptSpecs = [
    { name: 'Computer Science & Engineering', code: 'CSE', description: 'Academic curriculum, labs, and CSE departmental affairs.' },
    { name: 'Information Technology', code: 'IT', description: 'Campus Wi-Fi, LMS, network infrastructure, and IT systems.' },
    { name: 'Electronics & Communication', code: 'ECE', description: 'ECE labs, instrumentation, and academic matters.' },
    { name: 'Electrical & Electronics', code: 'EEE', description: 'Power backup, electrical maintenance, and EEE department.' },
    { name: 'Mechanical Engineering', code: 'MECH', description: 'Workshops, machinery safety, and MECH department.' },
    { name: 'Civil Engineering', code: 'CIVIL', description: 'Structural maintenance, classrooms, and civil works.' },
    { name: 'Administration', code: 'ADMIN', description: 'Institutional administration, sanitation, security, and general campus facilities.' },
    { name: 'Hostel Administration', code: 'HOSTEL', description: 'Hostel rooms, mess quality, water supply, and residential welfare.' },
    { name: 'Transport Department', code: 'TRANS', description: 'College buses, routes, scheduling, and transport safety.' },
  ];

  const kitswDepts = {};
  for (const spec of deptSpecs) {
    kitswDepts[spec.code] = await Department.create({
      ...spec,
      collegeId: kitsw._id,
    });
  }

  const apexAdminDept = await Department.create({
    name: 'Administration',
    code: 'ADMIN',
    description: 'General campus administration.',
    collegeId: apex._id,
  });

  // 3. Users (hashed passwords)
  const hash = (pw) => bcrypt.hashSync(pw, 10);

  const kitswAdmin = await User.create({
    name: 'Dr. Ramesh Rao',
    email: 'admin@kitsw.edu',
    passwordHash: hash('Admin@123'),
    role: ROLES.ADMIN,
    collegeId: kitsw._id,
    facultyId: 'KIT-ADM-001',
    departmentId: kitswDepts.ADMIN._id,
    designation: 'Dean of Student Affairs & Nodal Officer',
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  const cseHead = await User.create({
    name: 'Prof. Kavitha Reddy',
    email: 'cse.head@kitsw.edu',
    passwordHash: hash('Dept@123'),
    role: ROLES.DEPARTMENT_HEAD,
    collegeId: kitsw._id,
    facultyId: 'KIT-CSE-001',
    departmentId: kitswDepts.CSE._id,
    designation: 'Head of Department (CSE)',
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  const hostelHead = await User.create({
    name: 'Mr. Srinivas Goud',
    email: 'hostel.head@kitsw.edu',
    passwordHash: hash('Dept@123'),
    role: ROLES.DEPARTMENT_HEAD,
    collegeId: kitsw._id,
    facultyId: 'KIT-HST-001',
    departmentId: kitswDepts.HOSTEL._id,
    designation: 'Chief Hostel Warden',
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  const itHead = await User.create({
    name: 'Mr. Vikram Nair',
    email: 'it.head@kitsw.edu',
    passwordHash: hash('Dept@123'),
    role: ROLES.DEPARTMENT_HEAD,
    collegeId: kitsw._id,
    facultyId: 'KIT-IT-001',
    departmentId: kitswDepts.IT._id,
    designation: 'Head of IT & Campus Networks',
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  // Link heads to departments
  await Department.findByIdAndUpdate(kitswDepts.CSE._id, { headId: cseHead._id });
  await Department.findByIdAndUpdate(kitswDepts.HOSTEL._id, { headId: hostelHead._id });
  await Department.findByIdAndUpdate(kitswDepts.IT._id, { headId: itHead._id });

  const kitswFaculty = await User.create({
    name: 'Dr. Aravind Sharma',
    email: 'faculty@kitsw.edu',
    passwordHash: hash('Faculty@123'),
    role: ROLES.FACULTY,
    collegeId: kitsw._id,
    facultyId: 'KIT-FAC-104',
    departmentId: kitswDepts.CSE._id,
    designation: 'Associate Professor',
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  await User.create({
    name: 'Ms. Deepika Verma',
    email: 'pending.faculty@kitsw.edu',
    passwordHash: hash('Faculty@123'),
    role: ROLES.FACULTY,
    collegeId: kitsw._id,
    facultyId: 'KIT-FAC-209',
    departmentId: kitswDepts.ECE._id,
    designation: 'Assistant Professor',
    accountStatus: ACCOUNT_STATUS.PENDING,
  });

  const student1 = await User.create({
    name: 'Aarav Kulkarni',
    email: 'student@kitsw.edu',
    passwordHash: hash('Student@123'),
    role: ROLES.STUDENT,
    collegeId: kitsw._id,
    studentId: 'B22CS042',
    departmentId: kitswDepts.CSE._id,
    academicYear: '3rd Year B.Tech',
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  const student2 = await User.create({
    name: 'Ananya Deshmukh',
    email: 'ananya@kitsw.edu',
    passwordHash: hash('Student@123'),
    role: ROLES.STUDENT,
    collegeId: kitsw._id,
    studentId: 'B23IT019',
    departmentId: kitswDepts.IT._id,
    academicYear: '2nd Year B.Tech',
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  // APEX isolation users
  await User.create({
    name: 'Dr. Meera Iyer',
    email: 'admin@apex.edu',
    passwordHash: hash('Admin@123'),
    role: ROLES.ADMIN,
    collegeId: apex._id,
    facultyId: 'APX-ADM-001',
    departmentId: apexAdminDept._id,
    designation: 'Principal',
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  const apexStudent = await User.create({
    name: 'Rohan Menon',
    email: 'student@apex.edu',
    passwordHash: hash('Student@123'),
    role: ROLES.STUDENT,
    collegeId: apex._id,
    studentId: 'APX22011',
    departmentId: apexAdminDept._id,
    academicYear: '3rd Year B.Tech',
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

  // 4. Sample Student Complaints for KITSW
  const sampleComplaints = [
    {
      title: 'Frequent Wi-Fi Disconnections in Block-B Seminar Hall & Labs',
      category: 'IT & Network',
      description: 'Campus Wi-Fi drops every 15 minutes during afternoon lab sessions in Block-B 2nd floor, preventing students from accessing coding portals and LMS quizzes.',
      location: 'Block-B, 2nd Floor Labs',
      reporter: student1,
      isAnonymous: false,
      suggestedDept: kitswDepts.IT,
      assignedDept: kitswDepts.IT,
      status: 'In Progress',
      priority: 'High',
      adminRemarks: 'Approved and routed to IT Network team for access point inspection.',
      departmentRemarks: 'Access point firmware audit scheduled; replacing faulty switch on 2nd floor.',
      createdDaysAgo: 4,
    },
    {
      title: 'Water Cooler & Drinking Water Contamination Concern in Boys Hostel Block 2',
      category: 'Hostel',
      description: 'The RO water dispenser on the ground floor of Hostel Block 2 has an unusual taste and the filter indicator has been blinking red for two weeks.',
      location: 'Boys Hostel Block 2, Ground Floor',
      reporter: student1,
      isAnonymous: true,
      suggestedDept: kitswDepts.HOSTEL,
      assignedDept: kitswDepts.HOSTEL,
      status: 'Approved',
      priority: 'Critical',
      adminRemarks: 'High priority sanitation request. Assigned to Chief Hostel Warden.',
      createdDaysAgo: 2,
    },
    {
      title: 'Projector Malfunction and Broken AC Vent in Classroom CS-304',
      category: 'Infrastructure',
      description: 'The ceiling projector flickers heavily and loses HDMI signal, making lecture slides unreadable from the back rows.',
      location: 'Academic Block 1, Room CS-304',
      reporter: student2,
      isAnonymous: false,
      suggestedDept: kitswDepts.ADMIN,
      assignedDept: kitswDepts.CSE,
      status: 'Resolved',
      priority: 'Medium',
      adminRemarks: 'Forwarded to CSE lab & classroom maintenance.',
      departmentRemarks: 'Replaced HDMI cable and projector lamp module.',
      resolutionDetails: 'Projector lamp and HDMI wall port replaced and tested with faculty.',
      createdDaysAgo: 18,
      resolvedDaysAgo: 14,
      feedback: { rating: 5, comment: 'Fixed quickly before mid-term presentations. Thank you!' },
    },
    {
      title: 'Route-4 Morning Bus Arriving 25 Minutes Late Consistently',
      category: 'Transport',
      description: 'Bus Route-4 (Hanamkonda Chowrastha pickup) has been arriving 20-25 minutes past schedule since Monday, causing students to miss first-hour attendance.',
      location: 'Route-4 / Main Gate Pickup',
      reporter: student1,
      isAnonymous: false,
      suggestedDept: kitswDepts.TRANS,
      assignedDept: null,
      status: 'Pending Review',
      priority: 'Medium',
      createdDaysAgo: 1,
    },
    {
      title: 'Restroom Sanitation & Exhaust Fan Repair Needed on 3rd Floor Library Wing',
      category: 'Cleanliness',
      description: 'Washrooms near the central library reading hall lack regular afternoon cleaning and the exhaust fan is non-functional.',
      location: 'Central Library, 3rd Floor',
      reporter: student2,
      isAnonymous: false,
      suggestedDept: kitswDepts.ADMIN,
      assignedDept: kitswDepts.ADMIN,
      status: 'Resolved',
      priority: 'High',
      adminRemarks: 'Assigned to housekeeping supervisor.',
      departmentRemarks: 'Exhaust fan motor replaced and cleaning roster updated to twice daily.',
      resolutionDetails: 'Sanitation deep-clean completed and new exhaust fan installed.',
      createdDaysAgo: 35,
      resolvedDaysAgo: 31,
    },
    {
      title: 'Delayed Internal Lab Marks Publication for 5th Semester',
      category: 'Academic',
      description: 'Internal assessment marks for OS Lab have not been updated on the student portal before exam form verification deadline.',
      location: 'CSE Department Notice Board / Portal',
      reporter: student1,
      isAnonymous: false,
      suggestedDept: kitswDepts.CSE,
      assignedDept: kitswDepts.CSE,
      status: 'Awaiting Information',
      priority: 'Medium',
      adminRemarks: 'Assigned to CSE HOD for verification.',
      departmentRemarks: 'Please specify the batch section (A/B/C) so we can verify with the lab coordinator.',
      createdDaysAgo: 9,
    },
    {
      title: 'Hostel Mess Hygiene Issue - Stupid Delay in Addressing Pest Control',
      category: 'Hostel',
      description: 'Students noticed insects near the grain storage area. Repeated verbal complaints were ignored like trash by the mess contractor.',
      location: 'Central Hostel Mess Kitchen',
      reporter: student2,
      isAnonymous: true,
      suggestedDept: kitswDepts.HOSTEL,
      assignedDept: null,
      status: 'Pending Review',
      priority: 'High',
      moderationStatus: 'Flagged',
      flaggedKeywords: ['stupid', 'trash'],
      moderationReason: 'Matched configurable moderation keyword(s): stupid, trash',
      createdDaysAgo: 1,
    },
    {
      title: 'Request to Extend Canteen Parking for Bicycles Outside Scope',
      category: 'Other',
      description: 'Requesting personal reserved parking slot for private four-wheeler inside faculty-only courtyard.',
      location: 'Main Courtyard',
      reporter: student2,
      isAnonymous: false,
      suggestedDept: kitswDepts.ADMIN,
      assignedDept: null,
      status: 'Rejected',
      priority: 'Low',
      rejectionReason: 'Student four-wheeler parking is restricted to the designated Outer Gate Parking Zone per campus safety policy.',
      adminRemarks: 'Reviewed with campus security office.',
      createdDaysAgo: 25,
    },
    {
      title: 'Streetlight Outage Along Girls Hostel Pathway',
      category: 'Infrastructure',
      description: 'Three LED poles between the library exit and Girls Hostel gate have been dark since heavy rain last week, creating safety concerns after 7 PM.',
      location: 'Library to Girls Hostel Walkway',
      reporter: student2,
      isAnonymous: false,
      suggestedDept: kitswDepts.ADMIN,
      assignedDept: kitswDepts.ADMIN,
      status: 'Resolved',
      priority: 'Critical',
      adminRemarks: 'Urgent safety repair approved.',
      departmentRemarks: 'Replaced underground cable junction and 3 LED fixtures.',
      resolutionDetails: 'All walkway lights restored and verified operational.',
      createdDaysAgo: 52,
      resolvedDaysAgo: 50,
    },
  ];

  for (const item of sampleComplaints) {
    const cid = await nextComplaintId(kitsw.code, false);
    const createdAt = daysAgo(item.createdDaysAgo);
    const resolvedAt = item.resolvedDaysAgo ? daysAgo(item.resolvedDaysAgo) : null;

    const complaint = await Complaint.create({
      complaintId: cid,
      title: item.title,
      category: item.category,
      description: item.description,
      location: item.location,
      collegeId: kitsw._id,
      reporterId: item.isAnonymous ? null : item.reporter._id,
      isAnonymous: item.isAnonymous,
      isGenuineConfirmed: true,
      suggestedDepartmentId: item.suggestedDept?._id || null,
      assignedDepartmentId: item.assignedDept?._id || null,
      status: item.status,
      priority: item.priority,
      moderationStatus: item.moderationStatus || 'Clean',
      moderationReason: item.moderationReason || '',
      flaggedKeywords: item.flaggedKeywords || [],
      rejectionReason: item.rejectionReason || '',
      adminRemarks: item.adminRemarks || '',
      departmentRemarks: item.departmentRemarks || '',
      resolutionDetails: item.resolutionDetails || '',
      studentFeedback: item.feedback ? { ...item.feedback, submittedAt: resolvedAt } : undefined,
      resolvedAt,
      createdAt,
      updatedAt: resolvedAt || createdAt,
    });

    if (item.isAnonymous) {
      await ConfidentialReporter.create({
        complaintRef: complaint._id,
        collegeId: kitsw._id,
        reporterId: item.reporter._id,
      });
    }

    // Build chronological history
    await ComplaintHistory.create({
      complaintRef: complaint._id,
      complaintModel: 'Complaint',
      complaintId: cid,
      collegeId: kitsw._id,
      previousStatus: null,
      newStatus: 'Pending Review',
      action: 'Complaint Submitted',
      performedBy: item.isAnonymous ? null : item.reporter._id,
      actorLabel: item.isAnonymous ? 'Anonymous Reporter' : item.reporter.name,
      remarks: item.isAnonymous ? 'Submitted via anonymous reporting mode.' : 'Submitted by student.',
      timestamp: createdAt,
    });

    if (item.status !== 'Pending Review') {
      if (item.status === 'Rejected') {
        await ComplaintHistory.create({
          complaintRef: complaint._id,
          complaintModel: 'Complaint',
          complaintId: cid,
          collegeId: kitsw._id,
          previousStatus: 'Pending Review',
          newStatus: 'Rejected',
          action: 'Complaint Rejected',
          performedBy: kitswAdmin._id,
          actorLabel: `${kitswAdmin.name} (Admin)`,
          remarks: item.rejectionReason,
          timestamp: new Date(createdAt.getTime() + 6 * 3600 * 1000),
        });
      } else {
        await ComplaintHistory.create({
          complaintRef: complaint._id,
          complaintModel: 'Complaint',
          complaintId: cid,
          collegeId: kitsw._id,
          previousStatus: 'Pending Review',
          newStatus: 'Approved',
          action: 'Approved & Assigned',
          performedBy: kitswAdmin._id,
          actorLabel: `${kitswAdmin.name} (Admin)`,
          remarks: item.adminRemarks || 'Approved for departmental resolution.',
          timestamp: new Date(createdAt.getTime() + 4 * 3600 * 1000),
        });

        if (['In Progress', 'Awaiting Information', 'Resolved'].includes(item.status)) {
          await ComplaintHistory.create({
            complaintRef: complaint._id,
            complaintModel: 'Complaint',
            complaintId: cid,
            collegeId: kitsw._id,
            previousStatus: 'Approved',
            newStatus: item.status === 'Resolved' ? 'In Progress' : item.status,
            action: item.status === 'Awaiting Information' ? 'Additional Information Requested' : 'Work Started',
            performedBy: kitswAdmin._id,
            actorLabel: `${item.assignedDept?.name || 'Department'} Coordinator`,
            remarks: item.departmentRemarks || 'Department review in progress.',
            timestamp: new Date(createdAt.getTime() + 18 * 3600 * 1000),
          });
        }

        if (item.status === 'Resolved') {
          await ComplaintHistory.create({
            complaintRef: complaint._id,
            complaintModel: 'Complaint',
            complaintId: cid,
            collegeId: kitsw._id,
            previousStatus: 'In Progress',
            newStatus: 'Resolved',
            action: 'Complaint Resolved',
            performedBy: kitswAdmin._id,
            actorLabel: `${item.assignedDept?.name || 'Department'} Coordinator`,
            remarks: item.resolutionDetails,
            timestamp: resolvedAt,
          });
        }
      }
    }
  }

  // 5. Sample APEX Complaint (to verify multi-college isolation)
  const apexCid = await nextComplaintId(apex.code, false);
  await Complaint.create({
    complaintId: apexCid,
    title: 'Apex Library Air Conditioning Failure',
    category: 'Infrastructure',
    description: 'AC units in Apex Reading Hall B are shut down.',
    location: 'Apex Main Library',
    collegeId: apex._id,
    reporterId: apexStudent._id,
    isAnonymous: false,
    isGenuineConfirmed: true,
    assignedDepartmentId: apexAdminDept._id,
    status: 'Pending Review',
    priority: 'High',
  });

  // 6. Isolated Faculty Grievances
  const facCid1 = await nextComplaintId(kitsw.code, true);
  const fac1 = await FacultyComplaint.create({
    complaintId: facCid1,
    title: 'Research Lab Server UPS Battery Degradation',
    category: 'Workplace Infrastructure',
    description: 'The AI & Systems research lab UPS fails during power switchovers, risking data corruption during long model training runs.',
    location: 'Research Block R-202',
    collegeId: kitsw._id,
    reporterId: kitswFaculty._id,
    isConfidential: true,
    status: 'In Progress',
    priority: 'High',
    adminRemarks: 'Escalated to Electrical & Procurement committee.',
    createdAt: daysAgo(5),
  });

  await ComplaintHistory.create({
    complaintRef: fac1._id,
    complaintModel: 'FacultyComplaint',
    complaintId: facCid1,
    collegeId: kitsw._id,
    previousStatus: null,
    newStatus: 'Pending Review',
    action: 'Faculty Grievance Submitted',
    performedBy: kitswFaculty._id,
    actorLabel: kitswFaculty.name,
    remarks: 'Submitted via confidential faculty channel.',
    timestamp: daysAgo(5),
  });

  // 7. Notifications
  await Notification.create([
    {
      recipientId: student1._id,
      collegeId: kitsw._id,
      title: 'Grievance Update: In Progress',
      message: 'IT Department has started replacing the faulty network switch in Block-B.',
      type: 'status_change',
      complaintId: 'KIT-2026-0001',
      isRead: false,
    },
    {
      recipientId: kitswAdmin._id,
      collegeId: kitsw._id,
      title: 'Moderation Review Required',
      message: 'A new hostel complaint was flagged by the keyword moderation filter for admin review.',
      type: 'moderation',
      complaintId: 'KIT-2026-0007',
      isRead: false,
    },
    {
      recipientId: kitswAdmin._id,
      collegeId: kitsw._id,
      title: 'Pending Faculty Account Approval',
      message: 'Ms. Deepika Verma (ECE) registered as faculty and awaits administrator approval.',
      type: 'account',
      isRead: false,
    },
  ]);

  // 8. Initial Audit Log
  await AuditLog.create({
    collegeId: kitsw._id,
    actorId: kitswAdmin._id,
    actorRole: 'admin',
    action: 'SYSTEM_SEED_INITIALIZED',
    entityType: 'College',
    entityId: String(kitsw._id),
    metadata: { collegeCode: kitsw.code },
  });

  if (!silent) {
    console.log('Seed completed successfully.');
    console.log('Demo accounts (KITSW):');
    console.log('  Admin:     admin@kitsw.edu / Admin@123');
    console.log('  Dept Head: hostel.head@kitsw.edu / Dept@123  (or cse.head@kitsw.edu, it.head@kitsw.edu)');
    console.log('  Faculty:   faculty@kitsw.edu / Faculty@123');
    console.log('  Student:   student@kitsw.edu / Student@123');
  }

  return { kitsw, apex, kitswAdmin, student1, student2, hostelHead, cseHead, kitswFaculty, apexStudent };
}

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase())
    .then(() => mongoose.disconnect())
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
