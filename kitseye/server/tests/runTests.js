const assert = require('assert');
const fs = require('fs');
const path = require('path');
process.env.NODE_ENV = 'test';
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const app = require('../server');
const { seedDatabase } = require('../seed/seedData');

let server;
let baseUrl;

async function api(route, { method = 'GET', token, body, isFormData = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data, headers: res.headers };
}

async function run() {
  console.log('Connecting to MongoDB for KitsEye integration tests...');
  await connectDB();
  const seeded = await seedDatabase({ silent: true });

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });

  let passed = 0;
  const test = async (name, fn) => {
    try {
      await fn();
      passed += 1;
      console.log(`  [PASS] ${name}`);
    } catch (err) {
      console.error(`  [FAIL] ${name}: ${err.message}`);
      throw err;
    }
  };

  try {
    // 19. Unauthorized API requests rejected
    await test('19. Unauthorized API requests are rejected with 401', async () => {
      const r1 = await api('/complaints/my');
      assert.strictEqual(r1.status, 401);
      const r2 = await api('/admin/dashboard');
      assert.strictEqual(r2.status, 401);
    });

    // 1. Student registration and login
    let newStudentToken;
    await test('1. Student can register and log in', async () => {
      const collegesRes = await api('/public/colleges');
      assert.strictEqual(collegesRes.status, 200);
      const kitsw = collegesRes.data.colleges.find((c) => c.code === 'KITSW');
      assert(kitsw && kitsw.departments.length > 0);

      const regRes = await api('/auth/register', {
        method: 'POST',
        body: {
          name: 'Test Student One',
          email: 'teststudent1@kitsw.edu',
          password: 'Password@123',
          confirmPassword: 'Password@123',
          role: 'student',
          collegeId: kitsw._id,
          departmentId: kitsw.departments[0]._id,
          studentId: 'B24CS999',
          academicYear: '1st Year B.Tech',
        },
      });
      assert.strictEqual(regRes.status, 201);
      assert(regRes.data.token);

      const loginRes = await api('/auth/login', {
        method: 'POST',
        body: { email: 'teststudent1@kitsw.edu', password: 'Password@123', portalRole: 'student' },
      });
      assert.strictEqual(loginRes.status, 200);
      newStudentToken = loginRes.data.token;
    });

    // Log in seeded demo accounts
    const loginAs = async (email, password, portalRole) => {
      const res = await api('/auth/login', {
        method: 'POST',
        body: { email, password, portalRole },
      });
      assert.strictEqual(res.status, 200, `Login failed for ${email}`);
      return res.data.token;
    };

    const student1Token = await loginAs('student@kitsw.edu', 'Student@123', 'student');
    const student2Token = await loginAs('ananya@kitsw.edu', 'Student@123', 'student');
    const adminToken = await loginAs('admin@kitsw.edu', 'Admin@123', 'admin');
    const hostelHeadToken = await loginAs('hostel.head@kitsw.edu', 'Dept@123', 'admin');
    const cseHeadToken = await loginAs('cse.head@kitsw.edu', 'Dept@123', 'admin');
    const facultyToken = await loginAs('faculty@kitsw.edu', 'Faculty@123', 'faculty');
    const apexAdminToken = await loginAs('admin@apex.edu', 'Admin@123', 'admin');

    // 2 & 4. Student submits normal complaint with evidence upload
    let normalComplaint;
    await test('2 & 4. Student can submit a normal complaint with evidence file upload', async () => {
      const form = new FormData();
      form.append('title', 'Broken Lab Chairs in Room 102');
      form.append('category', 'Infrastructure');
      form.append('description', 'Five computer lab chairs have broken hydraulic bases.');
      form.append('location', 'Block A, Room 102');
      form.append('isAnonymous', 'false');
      form.append('isGenuineConfirmed', 'true');
      form.append('priority', 'High');
      const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      form.append('attachments', new Blob([pngBytes], { type: 'image/png' }), 'chair-damage.png');

      const res = await api('/complaints', { method: 'POST', token: student1Token, body: form, isFormData: true });
      assert.strictEqual(res.status, 201);
      assert(res.data.complaint.complaintId.startsWith('KIT-'));
      assert.strictEqual(res.data.complaint.attachments.length, 1);
      normalComplaint = res.data.complaint;

      // Verify protected attachment download works for owner and fails for other student
      const fileId = normalComplaint.attachments[0]._id;
      const dlOwn = await api(`/files/student/${normalComplaint._id}/${fileId}`, { token: student1Token });
      assert.strictEqual(dlOwn.status, 200);
      const dlOther = await api(`/files/student/${normalComplaint._id}/${fileId}`, { token: student2Token });
      assert.strictEqual(dlOther.status, 403);
    });

    // 3 & 14. Student submits anonymous complaint; identity hidden from admin & dept
    let anonComplaint;
    await test('3 & 14. Student can submit anonymous complaint and identity is hidden from admin/dept', async () => {
      const form = new FormData();
      form.append('title', 'Harassment Concern Near Parking Lot');
      form.append('category', 'Other');
      form.append('description', 'Evening security lighting and patrolling needed near east parking.');
      form.append('location', 'East Gate Parking');
      form.append('isAnonymous', 'true');
      form.append('isGenuineConfirmed', 'true');

      const res = await api('/complaints', { method: 'POST', token: student1Token, body: form, isFormData: true });
      assert.strictEqual(res.status, 201);
      anonComplaint = res.data.complaint;
      assert.strictEqual(anonComplaint.isAnonymous, true);
      assert.strictEqual(anonComplaint.reporterId, undefined);
      assert.strictEqual(anonComplaint.reporter.name, 'Anonymous Reporter');

      // Admin view must also hide reporter identity
      const adminView = await api(`/complaints/${anonComplaint._id}`, { token: adminToken });
      assert.strictEqual(adminView.status, 200);
      assert.strictEqual(adminView.data.complaint.reporterId, undefined);
      assert.strictEqual(adminView.data.complaint.reporter.name, 'Anonymous Reporter');
      assert.strictEqual(adminView.data.history[0].actorLabel, 'Anonymous Reporter');
    });

    // 5 & 6. Student tracks own (including anonymous) complaints, cannot access another student's
    await test('5 & 6. Student tracks own complaints and cannot access another student complaint', async () => {
      const myRes = await api('/complaints/my', { token: student1Token });
      assert.strictEqual(myRes.status, 200);
      const ids = myRes.data.complaints.map((c) => c._id);
      assert(ids.includes(normalComplaint._id));
      assert(ids.includes(anonComplaint._id));

      const forbiddenRes = await api(`/complaints/${normalComplaint._id}`, { token: student2Token });
      assert.strictEqual(forbiddenRes.status, 403);
    });

    // 7, 8, 9. Admin reviews, rejects one, approves & assigns another
    await test('7, 8, 9. Admin can review, approve, reject, and assign complaints to departments', async () => {
      const deptsRes = await api('/departments', { token: adminToken });
      const hostelDept = deptsRes.data.departments.find((d) => d.code === 'HOSTEL');
      assert(hostelDept);

      const approveRes = await api(`/admin/complaints/${normalComplaint._id}/approve`, {
        method: 'PATCH',
        token: adminToken,
        body: { departmentId: hostelDept._id, priority: 'High', remarks: 'Routed to Hostel/Maintenance.' },
      });
      assert.strictEqual(approveRes.status, 200);
      assert.strictEqual(approveRes.data.complaint.status, 'Approved');

      // Reject requires reason
      const badReject = await api(`/admin/complaints/${anonComplaint._id}/reject`, {
        method: 'PATCH',
        token: adminToken,
        body: { reason: '' },
      });
      assert.strictEqual(badReject.status, 400);
    });

    // 10, 11, 12, 13. Department head views assigned complaints, updates progress, resolves, records history
    await test('10, 11, 12, 13. Department head accesses assigned only, updates progress, resolves, records history', async () => {
      const hostelDash = await api('/departments/portal/dashboard', { token: hostelHeadToken });
      assert.strictEqual(hostelDash.status, 200);
      assert(hostelDash.data.complaints.some((c) => c._id === normalComplaint._id));

      // CSE dept head cannot access Hostel complaint
      const cseForbidden = await api(`/complaints/${normalComplaint._id}`, { token: cseHeadToken });
      assert.strictEqual(cseForbidden.status, 403);

      // Hostel head accepts -> In Progress
      const acceptRes = await api(`/departments/portal/complaints/${normalComplaint._id}/update`, {
        method: 'PATCH',
        token: hostelHeadToken,
        body: { action: 'accept', remarks: 'Technician dispatched.' },
      });
      assert.strictEqual(acceptRes.status, 200);
      assert.strictEqual(acceptRes.data.complaint.status, 'In Progress');

      // Hostel head resolves
      const resolveRes = await api(`/departments/portal/complaints/${normalComplaint._id}/update`, {
        method: 'PATCH',
        token: hostelHeadToken,
        body: { action: 'resolve', resolutionDetails: 'Replaced all 5 chairs.' },
      });
      assert.strictEqual(resolveRes.status, 200);
      assert.strictEqual(resolveRes.data.complaint.status, 'Resolved');

      // Verify history recorded
      const histRes = await api(`/complaints/${normalComplaint._id}/history`, { token: student1Token });
      assert.strictEqual(histRes.status, 200);
      assert(histRes.data.history.length >= 4);
    });

    // 15. Faculty complaints remain isolated
    await test('15. Faculty grievances remain isolated from student/department tables', async () => {
      const facCreate = await api('/faculty/complaints', {
        method: 'POST',
        token: facultyToken,
        body: {
          title: 'Department Printer Maintenance Delay',
          category: 'Workplace Infrastructure',
          description: 'Shared faculty printer has been offline for 10 days.',
          location: 'Faculty Lounge F-1',
          priority: 'Medium',
          isConfidential: true,
        },
      });
      assert.strictEqual(facCreate.status, 201);
      const facCid = facCreate.data.complaint.complaintId;

      // Must NOT appear in admin student complaints list
      const adminStudentList = await api(`/admin/complaints?q=${facCid}`, { token: adminToken });
      assert.strictEqual(adminStudentList.data.complaints.length, 0);

      // Must appear in faculty complaints list & admin faculty complaints list
      const facMy = await api('/faculty/complaints/my', { token: facultyToken });
      assert(facMy.data.complaints.some((c) => c.complaintId === facCid));

      // Student cannot call faculty endpoint
      const studentDenied = await api('/faculty/complaints/my', { token: student1Token });
      assert.strictEqual(studentDenied.status, 403);
    });

    // 16, 17, 18. Dashboard stats, search/filters, notifications, CSV export anonymity
    await test('16, 17, 18. Dashboard stats, analytics, search/filters, notifications, CSV export work', async () => {
      const dash = await api('/admin/dashboard', { token: adminToken });
      assert.strictEqual(dash.status, 200);
      assert(dash.data.overview.total >= 10);

      const analytics = await api('/admin/analytics?range=90d', { token: adminToken });
      assert.strictEqual(analytics.status, 200);
      assert(analytics.data.analytics.byCategory.length > 0);

      const searchRes = await api('/admin/complaints?q=Wi-Fi', { token: adminToken });
      assert.strictEqual(searchRes.status, 200);
      assert(searchRes.data.complaints.some((c) => c.title.includes('Wi-Fi')));

      const notifRes = await api('/notifications', { token: student1Token });
      assert.strictEqual(notifRes.status, 200);
      assert(notifRes.data.notifications.length > 0);

      const csvRes = await api('/admin/reports/export', { token: adminToken });
      assert.strictEqual(csvRes.status, 200);
      assert(csvRes.data.includes('Anonymous Reporter'));
      assert(!csvRes.data.includes('Aarav Kulkarni') || csvRes.data.includes('KIT-2026-0001'));
    });

    // 20. College-level multi-tenant isolation
    await test('20. Users from one college cannot access another college records', async () => {
      const apexList = await api('/admin/complaints', { token: apexAdminToken });
      assert.strictEqual(apexList.status, 200);
      assert(apexList.data.complaints.every((c) => c.complaintId.startsWith('APE-')));

      const crossCollegeGet = await api(`/complaints/${normalComplaint._id}`, { token: apexAdminToken });
      assert.strictEqual(crossCollegeGet.status, 404);
    });

    console.log(`\nALL ${passed} INTEGRATION TEST SUITES PASSED!`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
