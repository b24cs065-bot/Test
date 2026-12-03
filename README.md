# KitsEye — College Grievance Management Platform

**Raise Your Voice. Build a Better Campus.**

KitsEye is a full-stack MERN-based college grievance management platform designed to simplify grievance reporting, improve institutional accountability, and create a transparent communication channel between students, faculty, departments, and college administration.

The platform provides role-based dashboards, complaint tracking, department-level management, protected anonymous reporting, and administrative analytics through a centralized system.

---

## Key Features

### Student Portal
- Submit grievances with descriptions, categories, and supporting evidence.
- Track complaint status and resolution progress.
- Submit complaints anonymously.
- Receive notifications about complaint updates.
- View complaint history.

### Faculty Portal
- Dedicated faculty grievance submission system.
- Track submitted faculty complaints.
- View complaint status and updates.
- Maintain separation between faculty and student grievance workflows.

### Department Management
- Department-specific complaint management.
- Review and process assigned grievances.
- Update complaint statuses.
- Monitor pending and overdue complaints.
- Maintain complaint resolution history.

### Administrator Dashboard
- Centralized grievance management.
- Manage students, faculty, departments, and complaints.
- Monitor institutional grievance statistics.
- Access administrative analytics.
- Maintain audit trails for sensitive administrative actions.

---

## Security & Privacy

KitsEye incorporates multiple security and privacy mechanisms:

1. **Anonymous Reporting:** Reporter identity is stored separately from ordinary complaint records through a dedicated `ConfidentialReporter` collection.
2. **Controlled Identity Access:** Access to confidential reporter information requires an authorized escalation endpoint and mandatory justification.
3. **Protected File Access:** Uploaded evidence is served through authenticated endpoints with authorization checks.
4. **Role-Based Access Control:** Access to resources and operations is restricted according to user roles.
5. **Multi-College Data Isolation:** Database queries are scoped using the authenticated user's college context.
6. **Faculty Data Isolation:** Faculty grievances are maintained separately from student complaints.
7. **Audit Logging:** Sensitive administrative operations are recorded.
8. **Input Validation & Rate Limiting:** Backend protections help reduce invalid requests and abuse.
9. **Human-Reviewed Moderation:** Configurable multilingual keyword moderation flags potentially inappropriate language for review rather than automatically rejecting genuine grievances.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite |
| Routing | React Router v6 |
| HTTP Client | Axios |
| UI & Icons | Lucide React |
| Charts | Recharts |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JWT, bcryptjs |
| File Handling | Multer |
| Security | Helmet, Express Rate Limiting |

---

## Architecture Overview

```text
              ┌─────────────────────────┐
              │       React Client      │
              │      (Vite + React)     │
              └────────────┬────────────┘
                           │
                       Axios API
                           │
              ┌────────────▼────────────┐
              │     Express Server      │
              │     REST API Layer      │
              └────────────┬────────────┘
                           │
              ┌────────────▼────────────┐
              │ Authentication & RBAC   │
              │ Validation & Security   │
              └────────────┬────────────┘
                           │
              ┌────────────▼────────────┐
              │       MongoDB           │
              │                         │
              │ Users & Departments     │
              │ Complaints & History    │
              │ Notifications            │
              │ Audit Logs               │
              │ Confidential Reporters  │
              └─────────────────────────┘
```

### Core Database Collections

- `College`
- `Department`
- `User`
- `Complaint`
- `ConfidentialReporter`
- `ComplaintHistory`
- `FacultyComplaint`
- `Notification`
- `AuditLog`
- `Counter`

---

## Project Structure

```text
KitsEye/
│
├── client/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── uploads/
│   ├── scripts/
│   └── package.json
│
├── .env.example
├── .gitignore
└── README.md
```

*The exact directory structure may vary with future development.*

---

## Getting Started

### Prerequisites

Install the following:

- Node.js and npm
- MongoDB Community Server or MongoDB Atlas
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/syedzain-codes/KitsEye.git
cd KitsEye
```

### 2. Install Dependencies

```bash
npm install --prefix server
npm install --prefix client
```

### 3. Configure Environment Variables

Create a `.env` file inside the `server/` directory.

Use `.env.example` as the configuration template and provide your own local environment values.

**Important:** Never upload actual `.env` files, database credentials, JWT secrets, or other sensitive information to GitHub.

### 4. Start MongoDB

Ensure your MongoDB server is running and your connection URI is correctly configured.

### 5. Seed Development Data

```bash
npm run seed --prefix server
```

This initializes demonstration data for local development, if supported by the current seed configuration.

### 6. Start the Backend

```bash
npm run dev --prefix server
```

### 7. Start the Frontend

Open another terminal:

```bash
npm run dev --prefix client
```

The Vite development server will display the frontend URL in your terminal.

---

## Testing & Production Build

### Backend Tests

```bash
npm test --prefix server
```

### Frontend Production Build

```bash
npm run build --prefix client
```

---

## Environment & Deployment

KitsEye requires environment-specific configuration for its frontend, backend, database, authentication, and file storage.

Production deployment should use:

- A managed MongoDB database.
- A secure backend hosting environment.
- A frontend hosting platform.
- Environment variables configured through hosting provider dashboards.
- HTTPS and appropriate CORS configuration.
- Persistent, access-controlled storage for uploaded evidence.

Never use development credentials or predictable seed accounts in production.

---

## Future Enhancements

- AI-assisted multilingual grievance classification.
- Advanced grievance analytics and reporting.
- Automated escalation and resolution workflows.
- Email and real-time notification integrations.
- Improved accessibility and multilingual support.
- Enhanced institutional performance dashboards.

---

## Project Goals

KitsEye aims to make institutional grievance management more accessible, structured, transparent, and accountable while protecting the privacy of individuals who report genuine concerns.

**Built with the MERN Stack. Designed for a more accountable campus.**

---

## Author

**Syed Zain Ahmed**

B.Tech — Computer Science and Engineering

GitHub: [@syedzain-codes](https://github.com/syedzain-codes)

---

*This project is developed for academic and educational purposes.*


## Local ports and Vercel deployment

For local development, the API listens on port `5001` by default. The Vite dev server at `http://localhost:5173` proxies `/api` requests to `http://localhost:5001`. Put local backend secrets in `server/.env`; use the root `.env.example` as the template.

For separate Vercel projects, set the frontend project Root Directory to `client` and the backend project Root Directory to `server`. In the frontend Vercel project, add `VITE_API_URL=https://<your-backend-project>.vercel.app/api` under Project Settings → Environment Variables. In the backend Vercel project, add `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `CLIENT_ORIGIN` (the exact deployed frontend origin, such as `https://<your-frontend-project>.vercel.app`). Add SMTP variables there if email notifications are enabled. Keep database credentials and JWT secrets only in backend environment variables; do not put them in `client` or any `VITE_*` variable. Vercel supplies the deployed function URL, so `PORT=5001` is for local development and should not be set to expose a port on Vercel. Redeploy the frontend after changing `VITE_API_URL`, since Vite embeds it at build time.
