# RenBooks Application Summary

## Overview
RenBooks is a multi-tenant expense management, billing, HR, projects, time tracking, analytics, and documents platform. It comprises a React + TypeScript frontend (Vite) and an Express + Prisma + PostgreSQL backend with Socket.IO realtime updates and optional S3-based file storage.

## Technical Stack
- Frontend: React 18, TypeScript, Vite, React Router, Tailwind CSS, Chart.js, react-hook-form, zod
- Backend: Node.js, Express, Prisma ORM, PostgreSQL, JWT auth, Socket.IO
- Integrations: AWS S3 (uploads), Google Cloud Vision (OCR)
- Tooling: ESLint, Vitest/Testing Library, Playwright (declared), Docker, Terraform (infra), GitHub Actions (CI/CD indicated)

## Frontend Pages and Features
- Dashboard (`/dashboard`)
  - Components: `StatsCard`, `ExpenseChart`, `RecentExpenses`, `ExpenseForm`, buttons (Add Expense, Seed Database)
  - Data: Aggregated from `useExpenses` hook (local computations) and realtime events `expense:*`
  - Actions: Create expenses, trigger dev comprehensive seed (non-prod/staging)
- Expenses (`/expenses`)
  - Components: Filters (`Input`, `Select`), `Card`, `Badge`, `ExpenseForm`, CSV import/export
  - Features: Search, filters, status changes (approve/reject/pending), CSV import (client-side validation), CSV export
  - Data: `useExpenses` hook, server endpoints `/api/expenses`, `/api/expenses/categories`
  - Realtime: `expense:created`, `expense:updated`, `expense:deleted`
- Employees (`/employees`)
  - Components: `EmployeeForm`, `LeaveRequestForm`, `EmployeeProfile`, `OrganizationChart`, `Modal`
  - Features: List employees, basic benefits admin (client state), leave request approvals, payroll processing (client-side calc + POST)
  - Data: `useEmployees` hook -> `/api/employees` (returns {employees, leaveRequests, payroll})
  - Realtime: subscribeEmployees expects `employee:updated`, `leave:created`, `leave:updated` (server currently does not emit these)
- Projects (`/projects`)
  - Components: inline form, project cards, Gantt-like modal, capacity modal
  - Features: CRUD projects, assignments, export CSV, modals for visualization
  - Data: `useProjects` hook -> `/api/projects`, `/api/projects/:id/assignments`
  - Realtime: `project:created|updated|deleted`
- Time Tracking (`/time-tracking`)
  - Components: time entry form/cards, approve actions for managers
  - Features: CRUD time entries, approve/reject, summaries via helper methods
  - Data: `useTimeTracking` hook -> `/api/time`, `/api/time/:id`, `/api/time/:id/approve`, summary endpoints
  - Realtime: `time:created|updated|deleted|approved`
- Reports (`/reports`)
  - Components: cards for quick reports, buttons, PDF export
  - Features: AR/AP aging visualization (client-side render), PDF Expense Summary via `/api/reports/expense-summary.pdf`
  - Data: `useAging` hook (AR/AP) and direct link to reports
- Billing (`/billing`)
  - Components: `InvoiceForm`, `ClientForm`, tables
  - Features: CRUD invoices, clients, bill payments; status transitions (Send, Paid), export
  - Data: `useBilling` -> `/api/billing`, `/api/billing/*`
  - Realtime: `invoice:created|updated`, `bill:updated`
- Analytics (`/analytics`)
  - Components: multiple charts (Line/Bar), KPI cards, integrations list
  - Features: Cash flow forecast, budget vs actual, project/time/department stats, integration connect/disconnect (client-side only)
  - Data: `/api/analytics` aggregates across entities
- Recurring Expenses (`/recurring`)
  - Components: simple list + inline editor
  - Features: List/create recurring templates
  - Data: `/api/recurring-expenses` (alias to `/api/expenses/recurring`)
- Documents (`/documents`)
  - Components: file table, preview modal, upload, share, delete
  - Features: Upload to S3/local, list, share link, delete
  - Data: `/api/files/upload`, `/api/files/list`, `/api/files/:id`, `/api/files/share`
- Settings (`/settings`)
  - Components: `PermissionMatrix`, company/financial/preferences/notifications/security forms
  - Features: Edit company settings and RBAC overrides
  - Data: `/api/companies/me` GET/PATCH

## Backend API Surface (by router)
- Auth (`/api/auth`): `POST /login`, `POST /register`, MFA: `/mfa/setup|verify|login|disable`, dev: `/dev/promote-superadmin`
- Expenses (`/api/expenses`): `GET /`, `GET /categories`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`; categories: `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id`
- Recurring (`/api/expenses/recurring` and `/api/recurring-expenses`): `GET /`, `POST /`
- Files (`/api/files`): `POST /upload`, `POST /upload/avatar`, `OPTIONS /avatar/:filename`, `GET /avatar/:filename`, `GET /list`, `DELETE /:id`, `POST /share`, `GET /public`
- Reports (`/api/reports`): `GET /expense-summary.pdf`
- Employees (`/api/employees`): `GET /`, `GET /hierarchy`, `POST /`, `PATCH /:id`, `DELETE /:id`, `POST /leave`, `POST /payroll`
- Users (`/api/users`): `GET /me`, `PATCH /me`, `GET /`, `POST /`, `PATCH /:id`, `POST /:id/assign-company`
- Billing (`/api/billing`): `GET /`, clients: `POST /clients`, `PATCH /clients/:id`, invoices: `POST /invoices`, `PATCH /invoices/:id`, bills: `POST /bills`, `PATCH /bills/:id`
- Analytics (`/api/analytics`): `GET /`, project-specific `GET /projects/:projectId`, department `GET /departments`
- Aging (`/api/aging`): `GET /ar`, `GET /ap`, `GET /ar/list`, `GET /ap/list`
- Projects (`/api/projects`): `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id`, assignments: `GET /:id/assignments`, `POST /:id/assignments`, `DELETE /:id/assignments/:assignmentId`
- Time (`/api/time`): `GET /`, `POST /`, `PATCH /:id`, `PATCH /:id/approve`, `DELETE /:id`, `GET /summary/:employeeId`
- Companies (`/api/companies`): `GET /me`, `PATCH /me`, SuperAdmin `GET /`, `POST /`
- Search (`/api/search`): `GET /` (typed), `GET /quick`
- Integrations (`/api/integrations`): `GET /`, `POST /:id/connect`, `POST /:id/disconnect`
- OCR (`/api/ocr`): `POST /extract`
- Dev (`/api/dev`): `GET|POST /seed`, `GET|POST /comprehensive-seed`, `POST /create-company`, staging-only `GET|POST /seed-staging`

## Data Model (Prisma)
Key models: `Company, User, Expense, RecurringExpense, Category, Client, Invoice(+InvoiceItem), BillPayment, Employee(+LeaveRequest, +Payroll), Integration, Project(+ProjectAssignment), TimeEntry` with multi-tenant scoping via `companyId`.

## Realtime Channels
Emitted: `expense:*`, `invoice:*`, `bill:updated`, `project:*`, `time:*`. Expected but not present: `employee:updated`, `leave:*`.

## Security
- JWT auth with issuer/audience, role-based `authMiddleware(roles)`
- Helmet CSP, security headers, rate limiting (lenient in dev/staging), input sanitization, basic CSRF token header check

## Workflows
- Expense submission/approval: Employees create, Managers/Admin/Accountant approve; status transitions enforced server-side
- Invoicing: Create/edit, compute totals server-side, emit realtime events; mark sent/paid from UI
- Time tracking: Employees add, Managers/Admin approve; summary endpoints provided
- Employees: CRUD, leave requests, payroll creation (basic validation and calculations client-side)
- Settings: Company + RBAC overrides persisted via `/companies/me`

## Limitations & Known Gaps
- Employees realtime events not emitted (UI subscribes); add `req.io.emit` in employees routes
- Employees leave update endpoint missing (`PATCH /employees/leave/:id` not implemented but used in UI)
- Integrations connect/disconnect are client-side only in UI (server endpoints exist but UI not wired to call them)
- Search: documents search is placeholder (returns empty)
- Security: JWT secret default is insecure; enforce setting in production
- Dev seeding endpoints exposed under `/api/dev` but guarded by env; ensure `ENABLE_SEED` in prod gating

## Environments
- Frontend config derives from `VITE_API_BASE_URL` and `VITE_APP_ENV`
- Backend config via `NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_SECRET`, S3 vars (`S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE`)

## UI/UX Structure
- Shared layout with `Header`, `Sidebar`, `MobileNavigation`, `UserProfileModal`
- Notification system provider at app root
- RBAC-protected routes (`ProtectedRoute`) verifying page access and actions
