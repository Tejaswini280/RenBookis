# RenBooks - Expense Management & Business Intelligence Platform

A comprehensive expense management and business intelligence platform built with React, TypeScript, Node.js, and PostgreSQL.

## 📚 Documentation Index
- application_summary.md — Features, stack, UI/UX, workflows, limitations
- implemented_vs_documented.md — What’s implemented vs documented, status, defects
- secrets_and_env.md — Environment and secrets setup for dev/staging/prod
- technical_reference.md — Infra, CI/CD, security, DB schema, Docker, ops
- version1_fixes_and_enhancements.md — Immediate fixes and quality improvements
- version2_implementation.md — Roadmap, AI/agentic features, scalability

## 🚀 Features

- **Expense Management**: Track, categorize, and approve expenses
- **Employee Management**: Manage team members, roles, and permissions
- **Project Tracking**: Monitor project budgets and time tracking
- **Analytics Dashboard**: Real-time insights and reporting
- **Receipt Processing**: OCR-powered receipt scanning
- **Multi-Company Support**: SaaS-ready with company isolation
- **Role-Based Access Control**: Granular permissions system with RBAC
- **Real-time Notifications**: Live updates and alerts via Socket.io
- **OAuth Integration**: Connect with GitHub, Slack, Jira, and more
- **Anomaly Detection**: AI-powered expense anomaly detection
- **Export/Import**: CSV, Excel, and JSON data handling
- **Performance Monitoring**: Web vitals and performance tracking
- **Advanced Analytics**: Business intelligence and reporting

## 🛠 Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **React Router DOM** for client-side routing
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **Zod** for validation schemas
- **Playwright** for E2E testing

### Backend
- **Node.js** with TypeScript
- **Express.js** with modular architecture (app.ts, server.ts, routes/index.ts)
- **Prisma** as ORM with optimized connection pooling
- **PostgreSQL** for database with advanced indexing
- **JWT** with Redis-based token blacklisting
- **Socket.io** for real-time features with company-scoped rooms
- **AWS S3** for file storage with fallback to local
- **Google Cloud Vision** for OCR processing
- **OAuth 2.0** integration with GitHub, Slack, Jira

### DevOps
- **Docker** for containerization
- **Terraform** for infrastructure
- **AWS ECS** for deployment
- **AWS CodePipeline** for CI/CD

## 🏗️ Architecture

### Backend Architecture (Modular)
```
server/
├── app.ts                 # Express app configuration & middleware
├── server.ts              # HTTP server & Socket.IO setup
├── routes/
│   ├── index.ts          # Route registration & modular routing
│   ├── auth.ts           # Authentication endpoints
│   ├── employees.ts      # Employee management
│   ├── expenses.ts       # Expense tracking
│   ├── integrations.ts   # OAuth integrations (GitHub, Slack, Jira)
│   └── ...               # Other domain routes
├── config/
│   ├── database.ts       # Prisma client with connection pooling
│   ├── environment.ts    # Environment configuration
│   └── redis.ts          # Redis service initialization
└── services/
    ├── anomalyDetectionService.ts  # AI-powered anomaly detection
    ├── advancedSecurityService.ts  # Security monitoring
    ├── businessIntelligenceService.ts # Analytics & reporting
    └── ...                        # Domain services
```

### Key Features
- **Modular Architecture**: Separated concerns with app/server/route layers
- **Real-time Communication**: Socket.io with company-scoped rooms
- **OAuth Integration**: Secure OAuth 2.0 flows with state validation
- **Anomaly Detection**: Statistical analysis for expense monitoring
- **Connection Pooling**: Optimized database connections
- **Security**: JWT with Redis blacklisting, rate limiting, CSP

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- Docker (optional)
- AWS CLI (for deployment)

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/renbooks.git
   cd renbooks
   ```

2. **Install dependencies**
   ```bash
   # Frontend dependencies
   npm install
   
   # Backend dependencies
   cd server
   npm install
   cd ..
   ```

3. **Set up environment variables**
   ```bash
   # Use the automated setup script (recommended)
   ./scripts/setup-env.sh
   
   # Or manually copy example environment files
   cp docs/env.example .env
   cp docs/env.development.example .env.development
   cp docs/env.production.example .env.production
   cp server/docs/env.example server/.env
   
   # Edit the files with your configuration
   ```

4. **Set up the database**
   ```bash
   cd server
   npx prisma migrate dev
   npx prisma generate
   npx tsx prisma/seed.ts
   cd ..
   ```

5. **Start the development servers**
   ```bash
   # Terminal 1: Start backend
   cd server
   npm run dev
   
   # Terminal 2: Start frontend
   npm run dev
   ```

6. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:4000
   - Default admin: admin@renbooks.com / demo123

## 🏗 Project Structure

```
renbooks/
├── src/                    # Frontend source code
│   ├── components/         # React components
│   ├── hooks/             # Custom React hooks
│   ├── pages/             # Page components
│   ├── utils/             # Utility functions
│   └── types/             # TypeScript type definitions
├── server/                # Backend source code
│   ├── src/
│   │   ├── routes/        # API route handlers
│   │   ├── middleware/    # Express middleware
│   │   └── config/        # Configuration files
│   └── prisma/           # Database schema and migrations
├── QA/                   # Quality assurance artifacts
├── infra/               # Infrastructure as code
└── docs/               # Documentation
```

## 🔧 Configuration

See `secrets_and_env.md` for consolidated environment guidance.

### Feature Flags

- Global Search: Toggle via `localStorage.renbooks_search_enabled` (`'true'`/`'false'`). Also configurable from Settings → Preferences.
- Documents Search: Toggle via `localStorage.renbooks_docs_search_enabled` (`'true'`/`'false'`). Settings → Preferences exposes a checkbox. When disabled, document results are hidden from global search.
- Theme: Persisted via `localStorage.renbooks_theme` (`'light'`/`'dark'`). Toggle in the header.

## 🧪 Testing

### Frontend Tests
```bash
# Unit tests
npm test

# E2E tests (if configured)
npm run test:e2e
```

### Backend Tests
```bash
cd server
npm test
```

## 🚀 Deployment

- Docker Compose or ECS/Terraform; see `technical_reference.md` and `infra/`.

## 🔒 Security

- **Enhanced Security Features**: Defense-in-depth approach with multiple layers
- **Authentication**: JWT with enhanced validation, MFA support, secure token handling
- **Authorization**: Role-Based Access Control (RBAC) with granular permissions
- **Input Security**: DOMPurify XSS prevention, SQL injection protection, input sanitization
- **Network Security**: CSP (Content Security Policy), CORS, rate limiting, security headers
- **Data Protection**: PII masking, secure cookies, audit logging, CSRF protection
- **Database Security**: Row Level Security (RLS), parameterized queries, constraint validation
- **Monitoring**: Security event logging, anomaly detection, real-time alerts

See `technical_reference.md` for detailed security configuration and `QA/security_checklist.md` for compliance details.

## 📝 API Documentation

Use the `/api/*` namespace. Key domains include: auth, users, expenses, employees, projects, time, billing, files, analytics, aging, companies, search, integrations, reports, ocr, dev. For a complete inventory, see `application_summary.md`.

## 🐛 Troubleshooting

Common issues and commands remain the same; verify `DATABASE_URL`, `JWT_SECRET`, CORS origins, and S3 credentials.

---

## 📖 Feature Matrix & Page-by-Page Details

This section documents implemented features, flows, and primary sub-functions across the app. When in doubt, review the route handlers in `server/src/routes/*` and the page components in `src/pages/*`.

### System Flow Overview
- Authentication
  - Email/password login issues JWT; user state stored client-side (`localStorage` key `renbooks_token`).
  - Optional MFA setup/verify/login available under `/api/auth/*`.
  - FE `src/lib/api.ts` automatically attaches `Authorization: Bearer <token>` and manages CSRF token (`X-CSRF-Token`) via double-submit cookie.
- CSRF
  - Double-submit cookie strategy. Server sets `XSRF-TOKEN` cookie on safe requests; client echoes via `X-CSRF-Token` for mutating requests.
  - Exclusions: `/api/auth/*`, `/api/health`, `/api/dev/*`, `/api/monitoring/error`.
- RBAC
  - UI RBAC guards via `src/hooks/useRBAC` and `ProtectedRoute` in `src/App.tsx`.
  - Server-side enforcement with `authorizeAction` and `canPerformAction` using `Company.rbac` JSON.
- Realtime
  - Socket.IO used for push events (e.g., expense/time create/update/approve). Server emits events like `expense:created`, `time:approved`.
- Security & Middleware (`server/src/middleware/security.ts`)
  - Security headers & CSP (development allows HTTP and WS to localhost:4000).
  - Rate limiting (auth and route-scoped). Env toggles: `ENABLE_RATE_LIMIT`, `RATE_LIMIT_AUTH_MAX`.
  - Request size limits, input sanitization, audit logging, CORS.

### Dashboard
- Overview widgets fed by domain list endpoints (expenses, employees, projects, etc.).
- Quick Search for recent items: `GET /api/search/quick`.

### Expenses (`src/pages/Expenses.tsx` ↔ `server/src/routes/expenses.ts`)
- List: `GET /api/expenses` (company scoped, newest first).
- Categories
  - List: `GET /api/expenses/categories`
  - Create: `POST /api/expenses/categories` (Admin/Accountant/Manager)
  - Update: `PATCH /api/expenses/categories/:id` (Admin/Accountant/Manager)
  - Delete: `DELETE /api/expenses/categories/:id` (Admin/Accountant/Manager)
- CRUD
  - Create: `POST /api/expenses` (Admin/Accountant/Employee/Manager). Auto-resolves employee by user when missing.
  - Update: `PATCH /api/expenses/:id` (role checks; status updates require elevated role and `expense:approve` via RBAC).
  - Delete: `DELETE /api/expenses/:id` (Admin/Accountant/Manager + RBAC `delete:records`).
- Realtime events: `expense:created`, `expense:updated`, `expense:deleted`.

### Employees & HR (`src/pages/Employees.tsx` ↔ `server/src/routes/employees.ts`)
- Aggregate view: `GET /api/employees` returns employees, leave requests, payroll.
- Hierarchy: `GET /api/employees/hierarchy`.
- Employees
  - Create: `POST /api/employees` (Admin/Manager/HR/Accountant)
  - Update: `PATCH /api/employees/:id` (Admin/Manager/HR/Accountant)
  - Delete: `DELETE /api/employees/:id` (Admin)
- Leave Management
  - Create request: `POST /api/employees/leave` (Admin/Manager/HR/Employee + RBAC `leave:create`)
  - Update/Approve: `PATCH /api/employees/leave/:id` (Admin/Manager/HR + RBAC `leave:approve`)
  - Quotas: server enforces per-type quotas from `Company.security.leaveQuotas` for non-admins.
- Payroll
  - Create payroll entry: `POST /api/employees/payroll` (Admin/Accountant); validates math consistency.
- Realtime events: `employee:updated`, `leave:created`, `leave:updated`.

### Projects (`src/pages/Projects.tsx` ↔ `server/src/routes/projects.ts`)
- Projects listing and management (create/update/status/budget, assignments) scoped to company.
- Often used with time tracking and expenses for allocations and reporting.

### Time Tracking (`src/pages/TimeTracking.tsx` ↔ `server/src/routes/time.ts`)
- List: `GET /api/time` with filters `employeeId`, `projectId`, `startDate`, `endDate`.
- Create: `POST /api/time` (employees create for self; admins/managers can specify employee).
- Update: `PATCH /api/time/:id` (ownership checks for employees).
- Delete: `DELETE /api/time/:id` (ownership checks for employees).
- Approve/Reject: `PATCH /api/time/:id/approve` (Admin/Manager + RBAC `time:approve`).
- Summary: `GET /api/time/summary/:employeeId` with optional range.
- Realtime events: `time:created`, `time:updated`, `time:approved`, `time:deleted`.

### Reports (`src/pages/Reports.tsx` ↔ `server/src/routes/reports.ts`)
- Expense Summary PDF: `GET /api/reports/expense-summary.pdf` (supports filters via query: `start`, `end`, `status`, `category`, `employeeId`).
- CSV endpoints (Content-Type `text/csv` + pagination headers `X-Total-Count`, `X-Page-Count`)
  - Expense Summary: `GET /api/reports/expense-summary.csv`
  - Aging (AR/AP via invoices): `GET /api/reports/aging.csv`
  - Category Analysis: `GET /api/reports/category-analysis.csv`
  - Trend (monthly): `GET /api/reports/trend.csv`

### Billing (`src/pages/Billing.tsx` ↔ `server/src/routes/billing.ts`)
- Invoices and bill payments domain (list/create/update/status). See route file for details and filters.

### Analytics (`src/pages/Analytics.tsx` ↔ `server/src/routes/analytics.ts`)
- KPIs and chart endpoints. See route for aggregation logic.

### Documents (`src/pages/Documents.tsx` ↔ `server/src/routes/files.ts`)
- Upload (S3 or local fallback)
  - Receipts: `POST /api/files/upload` (whitelist mimetypes; 10MB; name sanitization)
  - Avatar: `POST /api/files/upload/avatar` (images only; 5MB)
- List: `GET /api/files/list` (S3 listing with presigned URLs or local directory listing).
- Delete: `DELETE /api/files/:id` (S3 or local).
- Share link: `POST /api/files/share` (S3 presigned or absolute local URL).
- Link/Unlink DB record: `POST /api/files/link` (persist `File` record and optional entity linkage).
- Serve avatar: `GET /api/files/avatar/:filename` with proper CORS and content type.
- Public redirect (legacy S3): `GET /api/files/public?key=...|url=...`.

### Global Search (`src/pages/Dashboard.tsx` etc. ↔ `server/src/routes/search.ts`)
- Full search: `GET /api/search` with query `q`, optional `types`, `dateStart`, `dateEnd`, `amountMin`, `amountMax`, `page`, `pageSize`.
- Returns relevance-scored results across expenses, employees, documents, projects, invoices (capped & paginated).
- Quick search: `GET /api/search/quick` recent items per domain.

### Integrations (`src/pages/Documents.tsx` and others ↔ `server/src/routes/integrations.ts`)
- List: `GET /api/integrations`
- Connect: `POST /api/integrations/:id/connect`
- Disconnect: `POST /api/integrations/:id/disconnect`

### Aging (`src/pages/Reports.tsx` ↔ `server/src/routes/aging.ts`)
- AR aging buckets: `GET /api/aging/ar`
- AP aging buckets: `GET /api/aging/ap`
- Detail lists by bucket: `GET /api/aging/ar/list`, `GET /api/aging/ap/list`

### Settings (`src/pages/Settings.tsx`)
- Company-level configurations (e.g., `Company.rbac`, `Company.security.leaveQuotas`).
- RBAC persists to `Company.rbac` JSON; server uses to authorize `authorizeAction` checks.

### Recurring Expenses (`src/pages/RecurringExpenses.tsx` ↔ `server/src/routes/expenses.recurring.ts`)
- Manage recurring expenses definitions and next run dates for automation.

### OCR (`src/pages/Documents.tsx` ↔ `server/src/routes/ocr.ts`)
- OCR endpoints for receipt parsing (Google Vision). See route for request/response shape.

### Dev Utilities (`server/src/routes/dev.ts`)
- Seed data (idempotent): `POST /api/dev/seed`
- Comprehensive seed: `POST /api/dev/comprehensive-seed`
- Create company: `POST /api/dev/create-company`
- Staging seed shortcuts: `POST /api/dev/seed-staging`
  - In production these require `ENABLE_SEED=true`; otherwise require auth.

### Monitoring & Error Handling
- Client error reporting endpoint: `POST /api/monitoring/error` (non-blocking, CSRF-exempt).
- Frontend `ErrorBoundary` (`src/components/ErrorBoundary.tsx`) wraps primary shells and pages.

## 🔐 Enhanced Security & Middleware Summary

### Authentication & Authorization
- **Enhanced JWT Validation**: Issuer/audience checks, token expiration handling, secure token storage
- **Multi-Factor Authentication**: TOTP-based MFA with secure backup codes
- **Role-Based Access Control**: Granular permissions with company-level isolation
- **Privilege Escalation Prevention**: Secure role updates with audit logging
- **Session Management**: Configurable timeouts, secure logout, concurrent session limits

### Network Security
- **Content Security Policy**: Granular CSP with violation reporting and development allowances
- **CORS Protection**: Environment-specific allowed origins with comprehensive headers
- **Rate Limiting**: Auth-specific and general profiles with configurable thresholds
- **Security Headers**: HSTS, XSS protection, noSniff, frame options, referrer policy
- **CSRF Protection**: Double-submit cookie pattern with secure token generation

### Data Security
- **Input Sanitization**: DOMPurify XSS prevention, SQL injection protection, file upload security
- **PII Masking**: Sensitive data protection in logs and responses
- **Audit Logging**: Comprehensive security event tracking and anomaly detection
- **Database Security**: Parameterized queries, constraint validation, RLS enforcement
- **File Security**: MIME type validation, filename sanitization, size limits

### Monitoring & Compliance
- **Security Event Logging**: Real-time security incident tracking
- **Health Monitoring**: Database connectivity and performance metrics
- **Error Handling**: Structured error responses with client-side error reporting
- **Compliance**: SOC2-ready audit trails and security controls

## 📂 Primary Backend Routes Inventory
- Auth: `/api/auth/*` — login/register/MFA; dev-only promote to SuperAdmin.
- Users: `/api/users/*`
- Companies: `/api/companies/*`
- Expenses: `/api/expenses/*` (+ `/api/expenses/categories`)
- Recurring: `/api/expenses/recurring/*` and alias `/api/recurring-expenses/*`
- Employees/HR: `/api/employees/*`
- Time: `/api/time/*`
- Projects: `/api/projects/*`
- Billing: `/api/billing/*`
- Invoices: see billing & `/api/reports/*` for exports
- Files/Documents: `/api/files/*`
- Search: `/api/search`, `/api/search/quick`
- Reports: `/api/reports/*` (PDF/CSV)
- Aging: `/api/aging/*`
- Analytics: `/api/analytics/*`
- Integrations: `/api/integrations/*`
- OCR: `/api/ocr/*`
- Dev: `/api/dev/*`

## 🧰 Seeding & Fixtures
- Local dev seed:
  - `cd server && npm run db:seed`
  - Deterministic fixtures: `cd server && npm run db:fixtures` (sets `DETERMINISTIC=true`)
- Staging comprehensive seed (from a whitelisted host):
  - `cd server && node seed-staging-db.js`
- Dev API seeding endpoints (non-prod or `ENABLE_SEED=true`):
  - `POST /api/dev/seed`, `POST /api/dev/comprehensive-seed`
- Default users (dev/staging seeds):
  - `admin@renbooks.com` (Admin) / `demo123`
  - `accountant@renbooks.com` (Accountant) / `demo123`
  - `employee@renbooks.com` (Employee) / `demo123`
  - `manager@renbooks.com` (Manager) / `demo123`
  - `rounie.samel@renbooks.ai` (SuperAdmin) / `demo123`

---

If you extend features or add pages, please keep this README in sync and consider adding details to `application_summary.md` and `technical_reference.md`.
