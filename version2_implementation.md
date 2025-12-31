# Version 2 - Implementation Roadmap

## Pending Features / Gaps to Implement
1. Employees: `PATCH /api/employees/leave/:id` route + realtime emissions
2. Employees: realtime `employee:updated`, `leave:*` events
3. Documents: persistence for entity linking (introduce File model)
4. Search: implement documents search or remove it from FE until ready
5. Integrations: wire FE to backend connect/disconnect endpoints

## AI/Agentic Enhancements
1. Receipt AI Agent
   - Pipeline: Upload → OCR (Vision API) → LLM extraction → category prediction → confidence UI
   - Auto-suggest amount/date/merchant/category; learn from corrections
2. Anomaly Detection & Policy Guardrails
   - Train rules/ML to flag outliers (amounts, categories, velocity)
   - Auto-route for approval when breach detected
3. Forecasting & Scenario Planning
   - Cash flow forecasting using time-series (Prophet/ARIMA) + LLM commentary
   - Scenario editor with knobs (revenue ±%, expense ±%) and saved scenarios
4. Decisioning Agent for Approvals
   - Encodes company policy, budget, employee history; proposes approve/reject with rationale
   - Human-in-the-loop with override and feedback loop
5. Multi-agent Workspace
   - Expense Agent (ingestion), Policy Agent (review), Finance Agent (reconcile), Insights Agent (explain)

## Competitor-inspired Improvements
- Expensify/Concur: Mobile capture, auto-receipt parsing, policy violations
- Zoho Expense: Multi-currency rates, per diem, mileage tracking
- QuickBooks/Xero: Deep accounting sync, bank feeds, reconciliation
- Ramp/Brex: Card controls, real-time budget enforcement, receipt matching

Planned:
1. Mileage tracking component and reimbursement rules
2. Multi-currency with daily FX rates (ingestion + reporting in base currency)
3. Basic bank import (CSV) and rules engine to map to categories/projects

## Scalability & Performance
1. Pagination and server-side filtering for large lists with indices validated
2. Background jobs for analytics aggregation (queue + worker)
3. CDN for static assets and signed URLs for documents
4. Caching layer (Redis) for common queries (dashboard, analytics)

## Platform & DevEx
1. Expand test coverage (unit/API/E2E), add smoke tests in CI
2. Observability: structured JSON logs, tracing, error reporting (Sentry)
3. Hardening security: strict CSP, OAuth provider SSO (optional), rotate secrets

## Milestones
- M2.1 (Stability): Employees fixes, Integrations wiring, README/API sync
- M2.2 (Docs & Files): File model + linking + document search
- M2.3 (AI Alpha): Receipt Agent MVP + anomaly detection basics
- M2.4 (Scale): Pagination, caching, background analytics


## Phase-wise End-to-End Plan (Frontend, Backend, DB, Middleware, DevOps)

### Phase 1: Foundations, RBAC UI, Employee Onboarding, OCR MVP (4–6 weeks)

- Frontend
  - Build Roles & Permissions UI (page → sub-page → feature → action matrix) with optimistic updates
  - Employees: Onboarding wizard (Personal, Professional, Banking, Documents) with resume upload and auto-fill UX
  - Expenses: Receipt upload flow (drag/drop), progress indicators, confidence preview panel
  - Billing: Invoice PDF preview/download, email send modal with templates
  - Global: Theme toggle (light/dark), command palette (cmd-k), skeletons and micro-interactions (Framer Motion)
- Backend (API)
  - RBAC service: CRUD on `Company.rbac` and `authorizeAction` alignment for actions/pages
  - Employees: Resume parse endpoint (file → extraction → normalized fields)
  - Expenses: OCR extraction endpoint (uploads → text/fields); webhooks for processing
  - Billing: PDF generation endpoint and transactional email hook (stub)
- Database (Prisma)
  - Add `Company.rbac` structure (JSON) finalized; migrations for `File` already present → add `entityType/entityId` indexes if missing
  - Add `Employee` extended fields: banking JSON (secure storage reference), documents linkage
- Middleware & Services
  - Introduce worker queue (BullMQ/Redis) for OCR processing and email dispatch
  - S3-compatible storage for files (fallback to local in dev)
- DevOps/Infra
  - Dockerized worker service; Redis in docker-compose; S3 creds/envs; signed URL policy
  - CI: build + unit/API smoke; artifact for worker and web
- QA/E2E
  - Cypress flow: onboarding wizard; expense with receipt → OCR → review → save; RBAC page permissions gates

Exit Criteria
- RBAC UI fully manages page/action access and reflects in both FE guards and BE `authorizeAction`
- Employee onboarding creates complete profile; resume auto-fill works for common templates
- Receipt OCR MVP extracts amount/date/merchant/category with confidence scores
- Invoice PDFs downloadable; emails stubbed/sent in non-prod


### Phase 2: Bank Feeds, Reconciliation, Anomaly Detection, Projects/Time AI (4–6 weeks)

- Frontend
  - Bank feeds UI: connection status, import viewer, rule suggestions, reconcile view
  - Projects: tasks/subtasks, Gantt and capacity modals refinements; rate cards per role
  - Time tracking: auto-log suggestions (calendar/commit metadata), approval UX streamlining
  - Analytics: interactive drill-down charts (Recharts/ECharts), pivot-like table for budget/variance
- Backend (API)
  - Bank feed ingestion (Plaid or CSV fallback), rules engine (map merchant→category/project)
  - Reconciliation endpoints: match expenses ↔ transactions; state transitions
  - ML anomaly detector (basic): velocity, amount outliers, duplicate receipts
  - Projects: tasks model + CRUD; rate cards; summaries
- Database (Prisma)
  - Add `BankTransaction`, `BankRule`, `ProjectTask`, `RateCard` models with proper indices
- Middleware & Services
  - Scheduled jobs: nightly sync, retraining anomaly thresholds from labeled data
- DevOps/Infra
  - Secrets for Plaid; alerting on job failures; cost caps in non-prod
- QA/E2E
  - Scenario tests: import → rules apply → reconcile → post-expense status changes; time auto-suggestion accept/deny

Exit Criteria
- Bank transactions ingest and display; reconcile completes and marks expenses matched
- Basic anomaly alerts visible in expenses; actions logged
- Projects tasks usable; rate cards reflected in time/billing summaries


### Phase 3: Payments, Accounting Sync, Forecasting & Dunning (4–6 weeks)

- Frontend
  - Billing payments: capture UX (Stripe) and status; dunning schedules; templates
  - Analytics: cash flow forecast charts; scenario planning panel
- Backend (API)
  - Stripe payments webhooks; dunning scheduler; invoice email templating
  - Accounting sync (Xero/QBO): push invoices, pull payments; conflict resolution strategy
  - Forecasting endpoints (Prophet/ARIMA wrapper or service) + narrative insights
- Database (Prisma)
  - Add `Payment`, `DunningSchedule`, `SyncLedger` tables
- Middleware & Services
  - Webhook signature verification; sync workers; report generation workers
- DevOps/Infra
  - Webhook endpoints exposure; multi-env Stripe keys; rate-limit & retry policy
- QA/E2E
  - Payment flow happy-path + retries; dunning cadence; Xero/QBO sandbox synchronization

Exit Criteria
- Accept payments and mark invoices appropriately; automated reminders operational
- Accounting sync achieves parity on invoices and payments with audit trail
- Forecasts and scenarios available in analytics with export


### Phase 4: Hardening, Performance, Compliance, Mobile-readiness (3–4 weeks)

- Frontend
  - Virtualized tables (TanStack) across heavy lists; offline-safe toasts and retries
  - Accessibility audit fixes; mobile layouts polish
- Backend (API)
  - Pagination/filters on all list endpoints; cache dashboards
  - Audit exports (CSV/JSONL) for permissions, actions
- Database (Prisma)
  - Indices verified; partitioning consideration for logs/time series if needed
- Middleware & Services
  - Tracing (OpenTelemetry), structured logs; Sentry alerts
- DevOps/Infra
  - WAF rules; backup/restore runbooks; canary deploys; perf SLOs
- QA/E2E
  - Load tests on key endpoints; chaos/retry tests; a11y tests

Exit Criteria
- P95 under target for core pages; audits exportable; a11y meets thresholds


## Detailed Task Manager (Backlog with Dependencies)

Legend: [ID] Area • Priority • Depends → Next

- [RBAC-UI] FE • High • — → Bind to BE `Company.rbac` CRUD; gate routes
- [RBAC-BE] BE • High • — → Expose `GET/PUT /companies/:id/rbac`; integrate `authorizeAction`
- [EMP-ONB] FE • High • — → Wizard + validations; resume upload
- [EMP-PARSE] BE/Worker • High • S3/Queue → Parse resume → fields mapping
- [EMP-DB] DB • High • — → Migrate banking/documents fields
- [EXP-OCR-FE] FE • High • — → Upload UI + progress + confidence
- [EXP-OCR-BE] BE/Worker • High • S3/Queue → OCR → extraction → store
- [BILL-PDF] FE/BE • Medium • — → PDF generation + download
- [EMAIL-TX] BE/Worker • Medium • Queue → Email send + templates
- [BANK-INGEST] BE • High • Redis → Import (Plaid/CSV) + rules engine
- [BANK-UI] FE • High • BANK-INGEST → Reconcile screen w/ match actions
- [ANOM-ML] BE/Worker • High • EXP-OCR-BE → Outlier detection + labels
- [PROJ-TASKS] FE/BE/DB • Medium • — → Tasks model + CRUD + Gantt
- [TIME-AI] FE/BE • Medium • — → Auto-log suggestions
- [PAY-STRIPE] BE • High • — → Webhooks + status updates
- [DUNNING] BE/Worker • Medium • EMAIL-TX → Reminder scheduler
- [ACCT-SYNC] BE/Worker • High • PAY-STRIPE → Xero/QBO sync (push/pull)
- [FCST] BE/Worker • Medium • — → Forecast API + insights
- [ANALYTICS-DRILL] FE • Medium • — → Interactive charts + pivots
- [PERF-CACHE] BE • Medium • — → Cache dashboards; indexes
- [OBS] DevOps • Medium • — → Tracing, logs, alerts
- [SEC] DevOps • Medium • — → WAF, backups, canary


## Module Map (from code)

- Auth/MFA/JWT, CSRF, rate limits; roles: SuperAdmin, Admin, Accountant, Manager, Employee
- Employees: CRUD, hierarchy, leave, payroll entries
- Expenses: CRUD, categories, statuses, CSV import/export, OCR route
- Projects & Time: projects, assignments, budgets, time CRUD + approvals
- Billing: clients, invoices (items), bills; statuses, PDFs planned
- Analytics: cash flow, budget vs actual, project/time, departments, integrations
- Files, Integrations, Search, Aging, Reports (routes present)


## RBAC Blueprint (pages → features → actions)

- Inheritance: SuperAdmin > Admin > Manager > Accountant > Employee
- Storage: `Company.rbac` JSON; FE reads; BE enforces via `authorizeAction`
- Example actions: view/create/update/delete/approve/export/upload/configure


## AI-Powered Enhancements (by module)

- Employees: resume/LinkedIn parse; suggested role/department; onboarding checklist
- Expenses: receipt OCR, auto-category, policy violation and anomaly alerts
- Billing: line-item extraction; payment risk; smart reminders
- Projects/Time: auto time suggestions from calendar/commits; task classification
- Analytics: forecasts; scenarios; variance explanations
- Settings: AI recommendations for access based on usage patterns


## UI/UX Component Upgrade Recommendations

- Libraries: shadcn/Radix, Tailwind, TanStack Table, React Hook Form + Zod
- Interactions: Framer Motion micro-interactions, Lottie cues, optimistic UI
- Charts: Recharts/ECharts; heatmaps; drill-down + export
- Theming: CSS variables; dark/light toggle; persisted per user
- Accessibility: focus states, reduced motion, color contrast
- Performance: list virtualization, route code-splitting, image/CDN caching


## Competitor Feature Matrix Template

### 1. Overview Table (Module-Level Comparison)

| Module / Feature Area | Our Product (Status) | Competitor 1 | Competitor 2 | Competitor 3 | Competitor 4 | Competitor 5 | Gap Identified | Enhancement Suggestions |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Employee Management | ✅ Basic employee info | ✅ Advanced (docs, KYC) | ✅ Resume Parsing | ❌ Limited | ✅ Banking & Docs | ✅ Onboarding automation | Missing Resume Parsing | Add AI-based Resume → Auto-Fill |
| Settings (Roles & Permissions) | ⚠️ Limited (only page-level) | ✅ Granular RBAC | ✅ Policy-based | ✅ Hierarchy support | ❌ Basic only | ✅ Audit Logs | No granular access control | Implement Role → Page → Sub-page → Feature → Action matrix |
| Billing & Expenses | ✅ Manual entry | ✅ OCR Receipts | ✅ Automated categorization | ❌ Limited | ✅ AI-based anomaly detection | ✅ Forecasting | Lacks OCR/AI | Add receipt scanner + anomaly detection |
| Analytics Dashboard | ⚠️ Limited charts | ✅ Drill-down dashboards | ✅ Predictive analytics | ✅ AI insights | ❌ Static reports | ✅ Real-time KPIs | Static & non-interactive | Add AI-driven forecasting + interactive charts |
| Projects & Timesheets | ✅ Tasks & Timesheets | ✅ AI task suggestion | ✅ Auto-logging | ✅ Integrated calendar | ✅ Mobile-friendly | ❌ Basic | No AI task support | Add AI auto-log, Gantt, predictive project risks |


### 2. Detailed Feature Breakdown (Component-Level)

| Module | Sub-Feature | Our Product | Competitor Example | Gap | Enhancement Plan |
| --- | --- | --- | --- | --- | --- |
| Employee | Personal Info | ✅ | ✅ | None | Maintain |
| Employee | Professional Info | ✅ | ✅ | None | Maintain |
| Employee | Banking Details | ❌ | ✅ (Comp. 2, 4) | Missing | Add secure banking data storage |
| Employee | Resume Upload & Auto-Fill | ❌ | ✅ (Comp. 1, 2) | Missing | Integrate Resume Parser + AI auto-fill |
| Settings | Role Permissions | ⚠️ Page-level only | ✅ (Comp. 1, 3) | Missing depth | Add page → sub-page → feature → action permissions |
| Billing | Expense OCR | ❌ | ✅ (Comp. 2, 4) | Missing | Add OCR + AI classification |
| Billing | Anomaly Detection | ❌ | ✅ (Comp. 4) | Missing | Implement ML-based anomaly alerts |
| Analytics | Forecasting | ❌ | ✅ (Comp. 3, 5) | Missing | Add AI-based predictions |
| Projects | Auto Task Suggestions | ❌ | ✅ (Comp. 2) | Missing | LLM-based task breakdown |
| Timesheets | AI Auto-Logging | ❌ | ✅ (Comp. 2, 3) | Missing | Track activity → auto log times |


### 3. Role-Based Access Control (RBAC) Blueprint Matrix

| Role | Pages Accessible | Sub-Pages | Actions (View/Edit/Delete/Export) | AI Recommendations |
| --- | --- | --- | --- | --- |
| Admin | All | All | All | Suggest delegation & anomaly alerts |
| HR Manager | Employee, Projects, Timesheets | Employee Docs, Onboarding | View, Edit, Upload | Auto-detect missing docs |
| Finance | Billing, Expenses, Analytics | Payments, Reports | View, Edit, Export | AI-based fraud alerts |
| Project Manager | Projects, Timesheets | Tasks, Milestones | View, Edit | AI task auto-generation |
| Employee | Self Profile, Timesheets | Personal, Banking | View/Edit Self | AI suggestions for missing fields |


### 4. UI/UX Component Upgrade Matrix

| Component | Current State | Competitors | Enhancement |
| --- | --- | --- | --- |
| Cards | Basic info only | Interactive, Expand/Collapse, Hover Animations | Add collapsible, animated, interactive cards |
| Tabs | Static | Animated, Multi-level | Add fancy animated tabs + nested tabs |
| Buttons | Standard | Gradient, Floating, Icon-based | Upgrade with fancy icons, micro-interactions |
| Theme | Single Light | Dark Mode, Theme Toggles | Add theme toggle with minimal performance hit |
| Charts | Static Bar/Pie | Drill-down, Interactive | Add D3.js / Recharts for interactive dashboards |


## Implementation Notes & Safeguards

- Security: Keep CSRF, rate limits, CSP; strict file-type/size checks; webhook verification
- Performance: pagination and indexing; background jobs; caching at analytics layer
- Observability: structured logs, tracing, error budgets; dashboards for queues and jobs
- Migrations: backwards-compatible, include data backfills and rollback plans


## Deliverables (This Document Captures)

- Phase-wise plan with E2E scope across FE, BE, DB, Middleware, DevOps
- Detailed task manager (IDs/dependencies)
- Competitor feature matrix templates (overview + component-level)
- RBAC blueprint matrix
- UI/UX component upgrade matrix
- AI roadmap by module


## Explicit Enhancements (as requested)

### Employee
- Add sections: Personal, Professional, Banking, Documents
- Resume Upload with AI auto-parse that maps extracted fields into form inputs (review & accept flow)
- Backend: endpoints for document upload, parsed field suggestion API, secure-at-rest storage for banking details (tokenized) with masked display on FE
- Validation: Zod schemas for all sections; audit logging on changes

### Settings → Roles & Permissions (Enterprise RBAC)
- Role-based access model: Pages → Sub-pages → Features → Actions (View/Edit/Delete/Export/Approve/Configure/Upload)
- Inheritance & custom policies: `SuperAdmin > Admin > Manager > Accountant > Employee` with per-company overrides
- FE: Role matrix management UI; import/export JSON; inline search; diff view for changes
- BE: `Company.rbac` CRUD; `authorizeAction(...)` enforcement; comprehensive audit trail and export

### Projects / Timesheets (AI-assisted)
- Auto-logging suggestions from calendar/commits/meeting metadata with user review (privacy safeguards)
- Task categorization and productivity analytics; rate-card awareness for billable time
- Endpoints: suggestions feed, accept/deny actions, reason logging for model feedback


## UI/UX Revamp (2024–2025) Enhancements

- Components: Cards, Tabs, Divs, Toggles, Animated Buttons, Fancy Dropdowns, Collapsible Sections, Progress Indicators, Micro-interactions
- Themes: Add dark theme and theme toggle without breaking current theme (CSS variables, persisted preference)
- Animations: Framer Motion and Lottie where lightweight; respect prefers-reduced-motion
- Dashboards & Analytics: modern charts, heatmaps, and drill-downs using Recharts/ECharts (D3.js where needed)
- Principles: elegant, interactive, sophisticated; mobile-first responsive; AI-powered (auto-suggestions, smart defaults, contextual help)


## CSV Exports

The following CSVs are generated under `docs/` for immediate use:
- `docs/competitor_overview.csv`
- `docs/competitor_detailed.csv`


## Product Feature Deep Dive

### Core Modules & Current Features

- Employees & HR: Employee CRUD, hierarchy, payroll, leave mgmt.
- Expenses: Categorization, approval workflows, recurring expenses, OCR.
- Projects & Time Tracking: Budget, task allocation, timesheets, approvals.
- Billing & Invoices: Invoice mgmt, AR/AP aging, bill payments.
- Analytics & Reports: KPIs, CSV/PDF exports, category/trend analysis.
- Documents: Uploads, linking to entities, S3 storage, OCR receipts.
- Company/Settings: RBAC, leave quotas, multi-company support.
- Integrations: API endpoints for external services.
- Notifications & Monitoring: Real-time via Socket.io, error tracking.

### Suggested Enhancements

Employee Module
- Add Profile sections: Personal, Professional, Banking, Emergency Contacts.
- Resume upload → AI-powered parsing (auto-fill skills, work history).
- Career progression tracker (internal promotions, certifications).

Expenses
- AI-driven auto-categorization & fraud detection.
- Policy engine (flag out-of-policy expenses).
- Integration with credit card feeds.

Projects/Timesheets
- AI auto-logging of tasks from emails/calendar/Slack.
- Productivity analytics: billable vs non-billable time.

Analytics
- Predictive forecasts (cash flow, budget overrun risks).
- Heatmaps, drill-down dashboards, anomaly detection.

Settings (RBAC)
- Enterprise-grade hierarchy: Role → Page → Sub-page → Feature → Action (View/Edit/Delete/Export).
- Custom policy builder (JSON + UI).

Documents
- Smart search with embeddings (semantic search).
- Doc classification: receipts, invoices, contracts.


## Competitor Research

### Top 5 Competitors

- Expensify – Expense reporting, receipt scanning, integrations with accounting tools.
- Zoho Expense – Multi-currency, policy enforcement, travel booking integration.
- SAP Concur – Enterprise-grade T&E management, AI for fraud detection, mobile-first.
- FreshBooks – Invoicing, expenses, time tracking for SMBs, intuitive UI.
- QuickBooks Online Advanced – Expenses, payroll, analytics, strong integrations.

### Benchmark Comparison

| Feature | RenBooks (Now) | Competitors | Gap/Opportunity |
| --- | --- | --- | --- |
| OCR Receipt | ✅ Google Vision | ✅ All | ✅ Match |
| AI Categorization | ❌ | ✅ Concur, Zoho | Add AI-driven auto-expense classification |
| Mobile App | ❌ | ✅ All | Mobile-first design needed |
| Multi-currency | Limited | ✅ Zoho, Expensify | Add FX conversions & real-time rates |
| RBAC | ✅ JSON-based | ✅ Concur (advanced) | UI for granular RBAC builder |
| Analytics | Basic KPIs | ✅ Concur predictive, Zoho insights | Add AI forecasting + drilldowns |
| Integrations | Basic API | ✅ Competitors offer 100+ | Expand marketplace integrations |
| Travel Mgmt | ❌ | ✅ Concur, Zoho | Add travel booking integration |
| UI/UX | Good but standard | Modern, mobile-first | Add modern cards, animations, micro-interactions |


## UI/UX Revamp Recommendations

### Latest Trends (2024–25)
- Neo-brutalism cards + glassmorphism overlays.
- Micro-interactions: subtle hover states, animated loaders, contextual tooltips.
- Collapsible sections: smoother transitions with Framer Motion.
- Dashboards: Recharts/D3.js with heatmaps, drilldowns, tree maps.
- Dark/Light Theme toggle.

### Responsive Design
- Mobile-first layouts.
- Progressive web app (PWA) option.

### Interactive Elements
- Fancy dropdowns with icons.
- AI-powered smart suggestions (expense categories, report templates).
- Animated progress indicators for approvals, reports.


## AI-Powered Enhancements

- Employees: Resume/LinkedIn parsing → Auto-onboarding.
- Expenses: Auto-detect anomalies/fraud, suggest corrections.
- Billing: AI for payment reminders & predicted delays.
- Projects/Time: Natural language input (“log 2 hrs on Project X”) → auto-time entry.
- Analytics: GPT-powered narrative insights: “Your expenses rose 15% due to X.”
- Settings: AI suggests RBAC templates based on company type/size.


## Deliverables (Expanded)

A. Module-wise Feature Matrix
- Current vs Competitors vs Suggested Enhancements (see CSVs in `docs/`).

B. RBAC Blueprint
- Role → Page → Sub-page → Feature → Action
- Inheritance & custom JSON policies
- UI policy editor with preview

C. UI/UX Component Library
- Tailwind + Framer Motion + Lottie
- Cards, Tabs, Divs, Animated Dropdowns
- Drilldown charts, heatmaps
- Dark/light toggle theme

D. Next-Gen AI Roadmap
- Phase 1 (MVP+): AI categorization, resume parsing, anomaly detection
- Phase 2 (Scale): Forecasting dashboards, smart defaults, AI chat assistant
- Phase 3 (Enterprise): Travel integrations, full AI-driven expense auditing

E. Implementation Stack
- Frontend: React + Tailwind + Framer Motion + Recharts/D3.js
- Backend: Node.js + Prisma + PostgreSQL + Redis (caching AI insights)
- AI/ML: Bedrock (Claude, Titan Embeddings), Google Vision, custom anomaly models
- DevOps: AWS ECS, Terraform, GitHub Actions CI/CD

## Task Manager (MVP → Phases → Epics → Stories → Tasks)

Conventions

ID format: {PHASE}-{EPIC}-{STORY}-{TASK} (e.g., P1-RBAC-S1-T2).

Roles: SA (SuperAdmin), ADM (Admin), FIN (Finance), PM (Project Manager), HR (HR Manager), EMP (Employee).

DoD (Definition of Done) for every task (implicit unless overridden):

- Code + tests merged to main with green CI
- Lint/typecheck pass
- API/DB migrations reviewed, reversible
- Telemetry (logs, errors) in place
- Security checks (CSP, authz, PII handling)
- Docs updated (README/API) + changelog
- E2E happy path covered in CI

MVP (Phase 1: Foundations, RBAC UI, Employee Onboarding, OCR MVP)
EPIC P1-RBAC: Enterprise Roles & Permissions (UI + BE)

Goal: Granular auth (page → sub-page → feature → action) aligned FE/BE.

User Stories

P1-RBAC-S1 As an SA, I can define a role’s permissions down to action level so I can limit access precisely.

P1-RBAC-S2 As an ADM, I can export/import RBAC JSON to replicate policies across companies.

P1-RBAC-S3 As a DEV, FE guards and BE authorizeAction(...) use the same source of truth.

Tasks

P1-RBAC-S1-T1 RBAC JSON schema finalize + Prisma mapping

Sub-tasks

T1-a: Design Company.rbac JSON (inheritance, overrides, audit)

T1-b: Migration with sample seed & rollback

T1-c: Add indices for frequent lookups (companyId, role)

Acceptance Criteria

Company.rbac validates against Zod schema; invalid writes rejected

Seeded roles: SuperAdmin, Admin, Manager, Accountant, Employee

P1-RBAC-S1-T2 RBAC UI Matrix (FE)

Sub-tasks

T2-a: Page → sub-page → feature → action grid with search/filter

T2-b: Optimistic updates + diff/undo; keyboard nav + a11y

T2-c: Import/Export JSON; preview changes

Acceptance Criteria

Toggling an action updates the JSON and persists; FE guards reflect instantly

P1-RBAC-S3-T3 BE Enforcement + FE Guards

Sub-tasks

T3-a: GET/PUT /companies/:id/rbac endpoints

T3-b: authorizeAction(user, company, page, action) middleware

T3-c: FE route guards + component-level hides/disable

Acceptance Criteria

Unauthorized calls return 403 with audit log; authorized flows pass

FE cannot navigate to forbidden routes even via direct URL

EPIC P1-EMP: Employee Onboarding & Leave Fixes

Goal: Complete employee profile, resume auto-fill, leave PATCH route, realtime events.

User Stories

P1-EMP-S1 As HR, I can onboard employees via a wizard with sections (Personal/Professional/Banking/Documents).

P1-EMP-S2 As HR, I can upload a resume to auto-fill fields.

P1-EMP-S3 As ADM/HR, employee updates & leaves emit realtime events for live UI.

P1-EMP-S4 As HR, I can update leave via PATCH /api/employees/leave/:id.

Tasks

P1-EMP-S1-T1 Onboarding Wizard (FE)

Sub-tasks

T1-a: Multi-step form + progress + save-draft

T1-b: Zod validation; masked banking fields; secure hints only

T1-c: Document uploader (PDF/IMG), S3 signed URLs

Acceptance Criteria

Creating employee via wizard persists all sections; drafts resumable

P1-EMP-S2-T2 Resume Parse (BE + Worker)

Sub-tasks

T2-a: Upload → queue (BullMQ) → parse (Vision/LLM)

T2-b: Mapping to normalized fields; confidence per field

T2-c: FE review & accept-into-form

Acceptance Criteria

Common resumes (DOCX/PDF) auto-fill name, email, phone, last 3 roles, skills with ≥0.7 confidence

P1-EMP-S3-T3 Realtime Events (Socket.io)

Sub-tasks

T3-a: employee:updated payload spec + auth channel

T3-b: leave:* (created|updated|deleted) events

T3-c: FE subscriptions + toasts, list refresh

Acceptance Criteria

Updating an employee or leave emits events; another browser sees changes within 1s

P1-EMP-S4-T4 PATCH /api/employees/leave/:id

Sub-tasks

T4-a: Route + DTO validation (dates, overlaps)

T4-b: Audit log + event emission

T4-c: E2E tests for conflicts/quota checks

Acceptance Criteria

Patch enforces leave quotas; errors include actionable messages

EPIC P1-FILE: File Model & Entity Linking + Document Search (Toggle)

Goal: Persist files with links to any entity; enable search or hide FE until ready.

User Stories

P1-FILE-S1 As any role, I can attach files to employees/expenses/projects/invoices.

P1-FILE-S2 As a user, I can search documents by name/type/entity (or feature hidden until done).

Tasks

P1-FILE-S1-T1 File Model

Sub-tasks

T1-a: Prisma File (id, key, mime, size, entityType, entityId, tags[])

T1-b: Indices on entityType+entityId

T1-c: S3 lifecycle + signed URL policy

Acceptance Criteria

Uploads >10MB chunked; MIME whitelist; virus scan hook (stub ok in MVP)

P1-FILE-S2-T2 Search (Phase-gated)

Sub-tasks

T2-a: Keyword search (ILIKE) with filters; pagination

T2-b: FE search bar + empty-state; debounce

T2-c: Feature flag: hide search UI if BE disabled

Acceptance Criteria

Search returns results under 300ms for top 10; flag cleanly hides feature

EPIC P1-EXP: Receipt OCR MVP (FE/BE/Worker)

Goal: Upload → OCR → Extract (amount/date/merchant/category) with confidence UI.

User Stories

P1-EXP-S1 As EMP, I upload a receipt and see extracted fields with confidence.

P1-EXP-S2 As FIN, model learns from corrections to improve suggestions.

Tasks

P1-EXP-S1-T1 FE Flow

Sub-tasks

T1-a: Drag-drop + progress; retry; file status chips

T1-b: Confidence panel with accept/override per field

T1-c: “Send for approval” CTA gated by required fields

Acceptance Criteria

For clear receipts, 4 fields populated; user can override/save

P1-EXP-S1-T2 BE & Worker

Sub-tasks

T2-a: /expenses/ocr webhook; enqueue job with fileKey

T2-b: Vision OCR + LLM parse; store raw + normalized + confidences

T2-c: Feedback endpoint to log corrections (feature store)

Acceptance Criteria

Median processing <5s; failures produce actionable error + retry

EPIC P1-BILL: Invoice PDFs & Email Stubs

User Stories

P1-BILL-S1 As FIN, I can preview/download invoice PDFs.

P1-BILL-S2 As FIN, I can send invoice emails (stub in non-prod).

Tasks

P1-BILL-S1-T1 PDF Service

Sub-tasks

T1-a: Server-side render (wkhtmltopdf/Playwright)

T1-b: Templates + logo; currency/locale

T1-c: Versioned renders (audit)

Acceptance Criteria

Pixel-consistent A4; totals match DB; file linked to invoice

P1-BILL-S2-T2 Email Stub

Sub-tasks

T2-a: Template + attachments; sandbox transport

T2-b: Queue for send; status callbacks

T2-c: FE modal with recipients + preview

Acceptance Criteria

Non-prod: emails captured; Prod-ready config behind secret

EPIC P1-INT: Integrations Wiring (FE ↔ BE)

User Stories

P1-INT-S1 As ADM, I can connect/disconnect integrations from FE and see status.

Tasks

P1-INT-S1-T1 FE Connectors Page

Sub-tasks

T1-a: List providers; connect/disconnect buttons

T1-b: Show tokens/expiry/status (masked)

T1-c: Error states + retries

Acceptance Criteria

FE calls BE endpoints; status reflects within 2s after action

EPIC P1-OPS: Infra, Queue, Storage, Observability (MVP slice)

Tasks

P1-OPS-T1 Dockerized worker + Redis compose

P1-OPS-T2 S3 config (envs, IAM, bucket policy, signed URLs)

P1-OPS-T3 CI smoke: build, unit/API minimal E2E (Cypress: onboarding, OCR happy path)
Acceptance Criteria

Pipelines green; basic dashboards for worker/queue; error reporting wired (Sentry DSN env)

Phase 2: Bank Feeds, Reconciliation, Anomaly Detection, Projects/Time AI
EPIC P2-BANK: Ingestion & Rules

Stories

P2-BANK-S1 As FIN, I can import bank transactions via Plaid or CSV.

P2-BANK-S2 As FIN, merchant → category/project rules auto-apply.

Tasks

P2-BANK-S1-T1 Models: BankTransaction, BankRule (+ indices)

P2-BANK-S1-T2 Plaid adapter + CSV fallback + mapping UI

P2-BANK-S2-T3 Rules engine (priority, test harness)
Acceptance Criteria

5k CSV rows import <10s; rule hit/miss summary displayed

EPIC P2-REC: Reconciliation

Stories

P2-REC-S1 As FIN, I can match expenses to bank txns (1-to-1, many-to-1).

Tasks

T1 Endpoints for suggest/match/unmatch; state transitions

T2 FE reconcile grid with confidence + quick actions
Acceptance Criteria

Matching updates both sides; audit entries created; undo supported

EPIC P2-ANOM: Basic Anomaly Detection

Stories

P2-ANOM-S1 As FIN, I see outliers/duplicates/velocity alerts with rationale.

Tasks

T1 Feature generation (amount z-score, merchant frequency, duplicate hash)

T2 Thresholds + nightly refresh job + labels (feedback)

T3 FE alerts panel; mark as reviewed/false-positive
Acceptance Criteria

Precision/recall baseline documented; false-positive rate <15% on seed set

EPIC P2-PROJ: Tasks/Rate Cards; P2-TIME: Auto-log Suggestions

Stories

PROJ-S1 As PM, I CRUD tasks/subtasks; rate cards per role.

TIME-S1 As EMP, I get auto-log suggestions from calendar/commits.

Tasks

PROJ-T1 Models ProjectTask, RateCard; Gantt & capacity modal

TIME-T1 Suggestion service (connectors stubs) + accept/deny endpoints + UI
Acceptance Criteria

Accepting suggestion creates timesheet with provenance; rate cards used in summaries

Phase 3: Payments, Accounting Sync, Forecasting & Dunning
EPIC P3-PAY: Stripe Payments & Dunning

Stories

S1 As FIN, I can accept invoice payments and track status.

S2 As FIN, dunning cadence sends reminders until paid.

Tasks

T1 Stripe webhooks (sig verification), retries, idempotency

T2 Dunning scheduler + templates + pause/skip
Acceptance Criteria

Payment status mirrors Stripe within 30s; audit trail complete

EPIC P3-ACCT: Xero/QBO Sync

Stories

S1 As FIN, invoices and payments sync bi-directionally with conflict resolution.

Tasks

T1 OAuth dance; sandbox envs

T2 Sync workers + mapping table (SyncLedger) + diffs viewer
Acceptance Criteria

Two-way parity on invoices/payments in sandbox; conflicts resolvable in UI

EPIC P3-FCST: Forecasting & Scenarios

Stories

S1 As ADM, I view cash flow forecast;

S2 As ADM, I tweak scenarios (rev/exp ±%) and save.

Tasks

T1 TS models (Prophet/ARIMA wrapper) + aggregation job

T2 Narrative insights (LLM) + charts + scenario save/load
Acceptance Criteria

Forecast error (MAPE) baseline documented; scenarios persist and compare

Phase 4: Hardening, Performance, Compliance, Mobile/A11y
EPIC P4-PERF: Scale & Cache

Tasks

T1 Pagination + server filters on all lists; verified indices

T2 Cache dashboard/analytics (Redis) + busting
Acceptance Criteria

P95 < 500ms (lists) on 100k rows dataset

EPIC P4-OBS: Observability & Security

Tasks

T1 OTel tracing spans; structured JSON logs; error sampling

T2 Strict CSP; secrets rotation runbook; WAF rules
Acceptance Criteria

Trace coverage for 80% of API calls; no mixed-content/CSP violations

EPIC P4-UXMOB: A11y & Mobile Polish

Tasks

T1 Virtualized tables; offline-safe toasts/retries

T2 A11y audit fixes (ARIA, contrast, tab order)
Acceptance Criteria

Passes axe-core CI checks; responsive at key breakpoints

Cross-Cutting Acceptance Criteria (Story-level Gherkin Samples)

OCR extraction (P1-EXP-S1)

Given a clear receipt image (JPEG, 72–300 DPI)
When the user uploads it
Then the system extracts amount, date, merchant, and category
And shows confidence per field
And the user can accept/override each field
And saving persists values and links the file to the expense


RBAC enforcement (P1-RBAC-S3)

Given a Manager without "delete" on Employees
When they call DELETE /api/employees/:id
Then the API returns 403 with an audit entry
And the UI hides the Delete button on Employee pages


Leave patch & events (P1-EMP-S4, P1-EMP-S3)

Given an existing approved leave and a user with update permission
When PATCH /api/employees/leave/:id adjusts the dates
Then overlapping dates are rejected with a message
And on success an audit entry is created
And "leave:updated" emits to authorized sockets only


Bank import (P2-BANK-S1)

Given a valid CSV with 5,000 rows
When the FIN user uploads it
Then rows import in under 10 seconds
And rules auto-apply, showing hit/miss counts


Payments & dunning (P3-PAY-S1, S2)

Given an open invoice
When a Stripe webhook for "payment_intent.succeeded" is received
Then the invoice status becomes "paid" within 30 seconds
And dunning for that invoice is cancelled

Dependencies Map (sample)

P1-EMP-S4-T4 (leave PATCH) → P1-EMP-S3-T3 (realtime) for live UI

P1-EXP-S1-T2 (OCR BE) → P1-OPS-T1 (worker/queue) & P1-OPS-T2 (S3)

P2-REC depends on P2-BANK

P3-ACCT depends on P3-PAY

P3-FCST depends on stable Billing/Expenses data model

Backlog (Ready but Not in MVP)

Mileage tracking: rates per region, odometer capture, route calc + reimbursement rules

Multi-currency: FX ingestion (daily), reporting in base currency, reval rules

Decisioning Agent: approval rationale using policy/budget/history; HITL override

Multi-Agent Workspace: Expense/Policy/Finance/Insights agents with event bus

QA & CI Checklists (attach to each Epic)

RBAC

Unit: schema validation, inheritance, deny-by-default

API: 200/403 paths, audit writes

E2E: role matrix edit → FE guards live reflect

Employees/Leave

Unit: overlap logic, quota

API: PATCH validation, audit, events

E2E: wizard happy path, resume parse accept

OCR

Unit: parser on fixtures; confidence thresholds

Worker: retry, poison queue handling

E2E: upload → extract → override → save

Bank/Recon

Unit: CSV mapping; rule application

E2E: import → rule suggest → reconcile → audit trail

Payments/Sync/Forecast

Webhooks idempotency; sandbox sync parity

Forecast MAPE baseline & scenario compare

Suggested Jira/Linear Epics & Estimates (high-level)
Epic	P	Est.
P1-RBAC	High	8–10d
P1-EMP	High	8–12d
P1-EXP	High	8–10d
P1-FILE	High	5–7d
P1-BILL	Med	4–6d
P1-INT	Med	3–4d
P1-OPS	High	4–6d
P2-BANK	High	8–10d
P2-REC	High	5–7d
P2-ANOM	High	7–9d
P2-PROJ/TIME	Med	7–10d
P3-PAY	High	6–8d
P3-ACCT	High	8–12d
P3-FCST	Med	7–10d
P4-PERF/OBS/UX	Med	8–12d
