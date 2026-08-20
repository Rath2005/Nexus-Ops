# OpsPilot – Business Operations Command Center

OpsPilot is a production-quality, multi-tenant enterprise SaaS platform designed to run company-wide business operations from a single dashboard. Built using Node.js, Express, MongoDB, EJS templates, Bootstrap 5, and Chart.js, it features role-based access control, real-time sync via Socket.IO, Google Gemini AI business reporting, and downloadable PDF/Excel summaries.

---

## 🚀 Key Modules & Capabilities

1. **Dashboard Command Center**: 8 KPI Cards (Revenue, Profit, Headcounts, Projects, Leaves, Assets, Stock limits) + 5 Chart.js data visualizations (Financial curves, Project distributions, Attendance blocks, Department metrics, Expenses categories).
2. **Employee Roster & Directory**: Detailed team profile files containing contract terms, leave balance allocations, job details, and emergency logs.
3. **Project Kanban Boards**: Board task cards layout with drag-drop status hooks, task assignment, checklist items, activity logs, and sub-resource attachments.
4. **Finance Tracker Ledger**: Income invoices logger (with automatic sequence numbering), expense claims filing (with manager approval workflows), and department budgets progress metrics.
5. **Human Resources Hub**: Leave applications system, attendance logging with instant clock-in/out stamps, salary payroll registers, and recruiting job openings.
6. **Hardware Assets Tracker**: Serialized equipment tracking, assignment logs, and maintenance logs.
7. **Inventory & Supplies**: SKU counts tracking, stock adjustment forms, PO workflows, and supplier vendor catalogs.
8. **Calendar Planner**: Interactive days grid showing events, RSVP states, and company holidays.
9. **Global Search**: Instant Ctrl+K query bar matching across Employees, Projects, and Tasks.
10. **AI Summary Narrative**: Monthly/weekly narratives powered by Gemini API with structured HTML table fallback.

---

## 📂 Backend Architecture

```
OpsPilot/
├── config/              # Constants, db client configuration
├── controllers/         # Mongoose business controllers scoped to req.companyId
├── middleware/          # JWT auth, RBAC middleware, rate limiters, audit loggers
├── models/              # 31 Mongoose schemas (multi-tenant isolated)
├── public/              # Shared client styles, JS libraries, images
├── routes/              # Routing groups: /auth, /api, /api/search, /api/reports, /api/ai
├── services/            # PDF compiling, Excel rendering, Gemini API services
├── utils/               # HTTP response formatting helpers, token managers
├── validators/          # Input schema validators (Joi)
├── views/               # EJS template components (main.ejs shell + module views)
└── server.js            # Main application entry point
```

---

## ⚙️ Environment Variables (`.env`)

Configure the following variables in `.env` (copied from `.env.example`):

| Variable | Description |
|---|---|
| `PORT` | Listening port (Default `5000`) |
| `MONGODB_URI` | MongoDB connection string (local or MongoDB Atlas) |
| `JWT_ACCESS_SECRET` | 32-character secret key for access token encryption |
| `JWT_REFRESH_SECRET` | 32-character secret key for refresh token encryption |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary name for document/avatar uploads |
| `EMAIL_USER` / `EMAIL_PASS` | SMTP user and application password for resets and alerts |
| `GEMINI_API_KEY` | Google AI key for weekly business summaries |
| `SUPER_ADMIN_EMAIL` | Default credentials used for DB seeding on startup |

---

## 🔒 Security & Multi-Tenancy Scoping

- **Tenant Isolation**: Every database collection (except cross-workspace user entities) contains a `company` ObjectId reference. Controllers enforce scoping on all requests by referencing `req.companyId`.
- **JWT Secret Rotation**: Enforces short-lived 15-minute access tokens with 7-day HTTP-Only cookies rotate tokens.
- **Lockout Safeguard**: Accounts automatically lock for 2 hours after 5 consecutive failed logins.
- **Audit Logs**: Sensitive transactions log performing IP Address, User Agents, and detail scopes.
- **XSS & Injection Safeguards**: Protected via `helmet`, `mongo-sanitize`, and Joi schema validation.

---

## 🏃 Getting Started

### 1. Installation
Install core dependencies:
```bash
npm install
```

### 2. Configure Environment
Create your `.env` file:
```bash
copy .env.example .env
```

### 3. Run Dev Server
Launch the development environment (seeds the default Super Admin on first connection):
```bash
npm run dev
```

The Command Center will be available at [http://localhost:5000](http://localhost:5000). Use the seeded `superadmin@opspilot.com` to log in and create workspaces.
