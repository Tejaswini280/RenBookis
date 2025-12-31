## RenBooks v2 – Findings and Phase Plan

### Scope
Enhance finance/HR modules, fix UX, ensure persistence, realtime updates, and add analytics/reporting with exports. Preserve existing behavior and integrity.

### Key Findings (current state)
- Auth/Login: Form already validated and animated; no hard-coded demo creds in UI. Backend had demo seeding; now gated via `SEED_DEMO`.
- Responsive Layout: `Sidebar` collapses on small screens and closes on route change. Header provides menu toggle. Further polish planned for mobile search overlay.
- Expenses/Categories: Full CRUD wired. Categories persisted in DB (`Category` model) with FE modal for add/edit/delete and real-time updates.
- Global Search: Implemented debounced search with fuzzy matching; now also searches projects, expenses, employees, and documents.
- Profile: Modal allows edit of name/phone/designation/avatar; persists via `/users/me` and syncs UI immediately.
- Expense Filters: Status/date/category/employee filters working; clear/reset implemented.
- Leave Requests: Date validation and type limits enforced client-side; server-side creation/updating in place.
- Payroll: Basic processing endpoint exists; simple monthly processing from Employees page (to be expanded with views/benefits).
- Realtime/No full refresh: Hooks use Socket.IO for expenses/employees/projects/time; state updates are immediate.
- Documents: Upload/list implemented with S3/local; inline preview added for PDF/images and Office docs via viewer; download/unlink/delete (soft) on FE.
- Settings/RBAC: Collapsible sections; role permission matrix with select-all and DB persistence via company settings.
- Projects/Time: Projects CRUD with assignments; time tracking routes present; analytics routes exist.

### Phase Plan (Task Manager)

#### Phase 1: Fixes and UX polish (High priority)
- Mobile search overlay in Header for small screens (improve discoverability).
- Profile avatar upload (reuse files/upload) and immediate avatar refresh.
- Documents: persist delete and share link generation; support DOCX/XLSX icons in list.
- Sidebar: add auto-collapse threshold fine-tuning and subtle animations.

Deliverables: Improved mobile UX; consistent profile updates; better document actions.

#### Phase 2: HR Enhancements
- Payroll View page: period selection, employee breakdown, totals (gross/net/deductions/benefits).
- Benefits administration: per-employee benefits config impacting payroll calculations.
- Org chart view using `/employees/hierarchy` (collapsible tree + quick actions).
- Department/Team management UI: create/update; cards with stats (employee count, projects, payroll cost).

Deliverables: Usable payroll/benefits; visual hierarchy; department/team ownership.

#### Phase 3: Projects & Resources
- Project analytics dashboard: budget vs actual, burn-up, expense/time linkage.
- Exports: project to PDF/Excel; timeline visuals; Gantt chart (read-only to start).
- Resource capacity: allocation heatmap per team/employee.

Deliverables: Insightful project analytics and planning tools.

#### Phase 4: Advanced Reporting & Integrations
- Reports: project profitability, employee utilization, time summary, department performance.
- Exports: CSV/PDF across reports; scheduled email (weekly/monthly).
- Integration hooks for accounting/payroll systems (scaffold endpoints, background jobs).

Deliverables: Executive-grade reporting and export workflows.

#### Phase 5: Performance & Reliability
- DB query optimization (indexes on frequent filters and foreign keys; pagination on heavy lists).
- Frontend performance (virtualized tables, code-splitting, memoization).
- Caching strategies (HTTP cache headers, server-side caching for reports, ETag/Last-Modified on static lists).

Deliverables: Faster UX at scale; stable reporting.

### Completed in v2 kickoff
- Gated demo seeding behind `SEED_DEMO` to remove implicit demo user.
- Expanded Global Search to include projects with debounce + fuzzy.
- Added Office document previews via Microsoft Office web viewer.

### Testing Plan
- Unit tests for utils/hooks; integration tests for key routes (expenses, employees, projects, documents).
- Playwright E2E for login, search, expense CRUD, profile save, document preview, and projects.

### Deployment Notes
- Set `SEED_DEMO=true` only in ephemeral/dev if demo data is required.
- Ensure S3 vars for documents: `S3_BUCKET`, `S3_REGION`, optional endpoint/style for MinIO.

### Tracking
Commits are atomic per feature. See TODOs in Cursor task list for live status.


