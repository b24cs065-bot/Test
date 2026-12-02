# KitsEye — College Grievance Management & Institutional Accountability Platform

**"Raise Your Voice. Build a Better Campus."**

KitsEye is a full-stack MERN institutional grievance management SaaS platform designed for colleges and universities to centralize student and faculty grievance reporting, enforce department accountability, protect anonymous reporters, and deliver data-driven analytics to college administration.

---

## Architecture Overview

- **Frontend (`client/`)**: React 18 + Vite + React Router v6 + Axios + Recharts + Lucide React.
- **Backend (`server/`)**: Node.js + Express.js + Mongoose ODM + JWT + bcryptjs + Multer + Helmet + Rate Limiting.
- **Database**: MongoDB (multi-college scoped collections: `College`, `Department`, `User`, `Complaint`, `ConfidentialReporter`, `ComplaintHistory`, `FacultyComplaint`, `Notification`, `AuditLog`, `Counter`).

### Key Security & Privacy Controls

1. **Separated Anonymity Vault (`ConfidentialReporter`)**: When a student submits an anonymous complaint, `Complaint.reporterId` is stored as `null`. The authenticated link is stored separately so the student can track their complaint, while ordinary admin views, department views, analytics, and CSV exports never expose the reporter's identity. Only an audited escalation endpoint (`POST /api/admin/complaints/:id/confidential-identity`) with a mandatory justification logs and accesses the link.
2. **Protected Evidence Files**: Supporting images and PDFs are stored outside public directories and served solely through `GET /api/files/:type/:complaintId/:attachmentId` after verifying JWT authentication, college isolation, and ownership/department authorization.
3. **Multi-College Isolation**: Every database query uses `req.collegeId` derived from the verified user's JWT/DB record—never trusting client-supplied `collegeId`, `role`, or `reporterId`.
4. **Faculty Isolation**: Faculty grievances live in a dedicated `FacultyComplaint` collection and isolated `/api/faculty/*` endpoints.
5. **Non-Censoring Moderation Foundation**: Configurable multilingual keyword moderation flags strong language for human review without auto-rejecting genuine complaints, and exposes `registerAiModerationProvider()` for future AI/NLP services.

---

## Environment Configuration

Copy `.env.example` to `server/.env` and configure:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/kitseye
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
MAX_FILE_SIZE_MB=5
OVERDUE_THRESHOLD_DAYS=7
```

---

## Setup & Run Instructions

### 1. Install Dependencies
```bash
npm install --prefix server
npm install --prefix client
```

### 2. Ensure MongoDB is Running
Start your local MongoDB daemon (e.g., on Windows with MongoDB 8.3):
```powershell
"C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe" --dbpath "C:\data\db"
```

### 3. Seed Demonstration Data
```bash
npm run seed --prefix server
```

### 4. Start Backend & Frontend
In terminal 1 (Backend API on port `5000`):
```bash
npm run dev --prefix server
```
In terminal 2 (React Frontend on port `5173`):
```bash
npm run dev --prefix client
```

### 5. Run Integration Test Suite
```bash
npm test --prefix server
```

### 6. Production Build
```bash
npm run build --prefix client
```

---

## Demo Accounts (Seed Data — KITSW)

| Role | Email | Password | Portal |
|---|---|---|---|
| Student | `student@kitsw.edu` | `Student@123` | `/login/student` |
| Faculty | `faculty@kitsw.edu` | `Faculty@123` | `/login/faculty` |
| Department Head (Hostel) | `hostel.head@kitsw.edu` | `Dept@123` | `/login/admin` |
| Department Head (CSE) | `cse.head@kitsw.edu` | `Dept@123` | `/login/admin` |
| Administrator | `admin@kitsw.edu` | `Admin@123` | `/login/admin` |
