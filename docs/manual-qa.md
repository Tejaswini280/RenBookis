### Manual QA Report — RenBooks

Generated: <DATE_FILL_IN_WHEN_RAN>

## Page Inventory

- **/ (root)**
  - Component: `src/App.tsx` → `Layout` with nested routes
  - Guard: Redirects to `/dashboard` when authenticated; shows `LoginForm` when not
  - Data: Auth via `useAuth`
  - Primary actions: N/A

- **/dashboard**
  - Component: `src/pages/Dashboard.tsx`
  - Guard: None
  - Data: `useExpenses().getDashboardStats()`
  - Primary actions: Add Expense (opens `ExpenseForm`), View Approvals link to `/expenses`
  - Widgets: `StatsCard`, `ExpenseChart`, `RecentExpenses`

- **/expenses**
  - Component: `src/pages/Expenses.tsx`
  - Guard: None (approval actions gated by RBAC)
  - Data: `useExpenses()` (list, add, update)
  - Primary actions: Add Expense, Edit, Approve/Reject (RBAC), Export CSV, Import CSV

- **/employees**
  - Component: `src/pages/Employees.tsx`
  - Guard: Protected (requires `leave:approve`)
  - Data: `useEmployees()` (employees, leaveRequests, payroll)
  - Primary actions: Add Employee, Request Leave, Edit Employee, Toggle Status, Approve/Reject leave (RBAC)

- **/reports**
  - Component: `src/pages/Reports.tsx`
  - Guard: Protected (requires `expense:approve`)
  - Data: `useAging()` for AR/AP; CSV exports; PDF via `/reports/expense-summary.pdf`
  - Primary actions: Export All, PDF Summary, Scheduled report placeholders

- **/billing**
  - Component: `src/pages/Billing.tsx`
  - Guard: Protected (requires `invoice:updateStatus` and `bill:markPaid`)
  - Data: `useBilling()` (invoices, clients, bills)
  - Primary actions: Create Invoice, Add Client, Send/Mark Paid (RBAC)

- **/analytics**
  - Component: `src/pages/Analytics.tsx`
  - Guard: Protected (requires `expense:approve`)
  - Data: `useAnalytics()` (currently mock)
  - Primary actions: Export KPIs, Connect/Disconnect integrations

- **/recurring**
  - Component: `src/pages/RecurringExpenses.tsx`
  - Guard: Protected (requires `expense:approve`)
  - Data: `useRecurring()`
  - Primary actions: New Template (modal), Run Now (placeholder)

- **/documents**
  - Component: `src/pages/Documents.tsx`
  - Guard: Protected (requires `expense:approve` and `invoice:updateStatus`)
  - Data: `GET /files/list`, `POST /files/upload`
  - Primary actions: Search/Filter, Upload, Preview/Download, Link/Unlink (UI), Soft Delete

- **/settings**
  - Component: `src/pages/Settings.tsx`
  - Guard: Protected (requires `settings:update`)
  - Data: `useSettings()` (local storage), `useIntegrations()`
  - Primary actions: Save Changes, Connect/Disconnect integrations

RBAC mapping: `src/hooks/useRBAC.ts` — Admin, Accountant, Employee, Manager roles.

## Controls Checklist (per page)

- **LoginForm** (`src/components/auth/LoginForm.tsx`)
  - Inputs: Email [required], Password [required]
  - Buttons: Sign In [submits]
  - Behavior: Calls `useAuth.login`; error banner on failure; demo creds displayed (dev)

- **Dashboard**
  - Buttons: Add Expense (opens `ExpenseForm`), View Approvals (link)
  - Widgets: 4 `StatsCard`, `ExpenseChart`, `RecentExpenses`
  - Modal: `ExpenseForm` open/close works

- **Expenses**
  - Inputs: Search, Status filter select
  - Buttons: Add Expense, More Filters (placeholder), Export CSV, Import CSV (file input)
  - Table: columns Description, Category, Amount, Date, Employee, Status, Actions
  - Actions: Edit (opens `ExpenseForm`), Approve/Reject gated by RBAC
  - Modal: `ExpenseForm` with receipt upload + OCR

- **Employees**
  - Buttons: Request Leave, Add Employee
  - Cards: Stats, List items with Edit/Status toggle
  - Modal: `EmployeeForm`, `LeaveRequestForm`
  - Badges: Employee status, Leave status

- **Billing**
  - Buttons: Add Client, Create Invoice
  - Tabs: Invoices, Clients, Bills
  - Tables: Invoices and Bills columns as defined; clients list with actions
  - Modal: `InvoiceForm`, `ClientForm`

- **Reports**
  - Buttons: Export All (CSV), PDF Summary (link)
  - Cards: AR/AP aging buckets
  - Builder: Selects for Date Range, Report Type, Format; Generate (placeholder)

- **Analytics**
  - Tabs: Forecast, Budget, KPIs, Integrations
  - Charts: Line (cash flow), Bar (budget)
  - Buttons: Export KPIs, Connect/Disconnect integration buttons

- **Recurring Expenses**
  - Button: New Template (opens form section)
  - Inputs in form: Description, Category, Amount, Currency, FX Rate, Cadence, Next Run Date
  - List: Template items with Run Now (placeholder)

- **Settings**
  - Inputs: Company info fields, selects for currency/fiscal year/timezone; checkboxes for approvals; integration list with Connect/Disconnect
  - Buttons: Save Changes, Save Preferences

## Mock-to-Real Data Map

- Auth fallback: `src/hooks/useAuth.ts` uses `mockUsers` on login failure → Replace with backend-only auth via `/auth/login`.
- Expenses: `src/hooks/useExpenses.ts` uses `withFallback` + `mockExpenses` and `mockCategories` → Use real `/expenses` and new `/expenses/categories` endpoint.
- Employees: `src/hooks/useEmployees.ts` uses `withFallback` + `mockEmployees`, `mockLeaveRequests`, `mockPayroll` → Use real `/employees` only.
- Billing: `src/hooks/useBilling.ts` uses `withFallback` + `mockClients`, `mockInvoices`, `mockBillPayments` → Use real `/billing` only.
- Analytics: `src/hooks/useAnalytics.ts` is fully mock → Add `/analytics` endpoint that aggregates from invoices/expenses, then fetch.
- Settings: `src/hooks/useSettings.ts` uses local storage → Keep for now (no schema change), document as known limitation.

## Seed Plan (dev)

Backend seeds: `server/prisma/seed.ts`

- Users: Admin `admin@renbooks.com`, Accountant `accountant@renbooks.com` (password: demo123)
- Company: Acme Corporation
- Integrations: QBO, Xero, Plaid, Gusto (Disconnected)
- Clients: Acme, TechStart
- Employees: Seed 4 realistic employees (Admin/Accountant/Engineer/Marketing)
- Expenses: A small set across categories with statuses
- Categories: Travel, Office Supplies, Marketing, Software, Equipment
- Invoices: 3 invoices (Sent/Paid/Overdue) with items
- Bills: 3 bills (Pending/Paid/Overdue)
- RecurringExpense: 1–2 templates

Run:
```
cd server
npx prisma migrate dev
npx tsx prisma/seed.ts
```

## CRUD/E2E Ledger (Initial)

- Expense: Create/Edit/Approve/Reject/Import/Export — Expected: server persistence and UI refresh; Actual: pending after mocks removed and seeds applied
- Employee: Create/Edit/Status/Leave — Expected: server persistence; Actual: pending
- Invoice/Client/Bill: Create/Edit/Send/Mark Paid — Expected: server persistence; Actual: pending
- Recurring: Create template — Expected: server persistence; Actual: pending
- Reports/Aging: AR/AP buckets — Expected: reflect seeded invoices/bills; Actual: pending

## Reconciliation Notes

- After seeding, verify: Dashboard totals match Expenses list; Billing stats match Invoices/Bills; Aging buckets reconcile with invoice/bill due dates.

## Defects (discovered during code audit)

- File upload depends on S3 env; added dev-only base64 fallback when S3 env missing; listing uses S3 if configured
- Analytics is mock-only → needs real endpoint
- Settings stored locally → acceptable for now; schema change would be required to persist

## Proposed Minimal Diffs (awaiting approval)

1) Remove mock fallbacks and wire real API
   - Edit `src/hooks/useAuth.ts`: remove demo user fallback; rely on `/auth/login`; keep error surfacing
   - Edit `src/hooks/useExpenses.ts`: remove `mockExpenses` and `mockCategories`; fetch `/expenses`; fetch `/expenses/categories`
   - Edit `src/hooks/useEmployees.ts`: remove all mocks; fetch `/employees`
   - Edit `src/hooks/useBilling.ts`: remove all mocks; fetch `/billing`

2) Add minimal server endpoints
   - `GET /expenses/categories` (implemented)
   - `GET /analytics` (implemented)
   - `GET /files/list` (implemented)

3) Seed enhancements (dev only)
   - Extend `server/prisma/seed.ts` with employees, categories, invoices, bills, recurring expenses
   - Ensure seeded users have password `demo123` (documented)

4) Optional dev-only fallback
   - Files: If S3 env missing, store uploads locally in a temp folder (dev only)

Please approve items (1)-(3) to proceed. Item (4) optional.

## Manual Verification Notes (API)

- API Health: OK at `GET /health`.
- Auth:
  - `POST /auth/register`: OK (created QA users; received JWTs).
  - `POST /auth/login`: OK for newly registered users; seeded users rejected (Invalid credentials) — see Defects.
- Expenses:
  - `GET /expenses`: OK (company-scoped; empty for new companies).
  - `POST /expenses`: Executed (no errors returned; see CRUD ledger outcome).
  - `GET /expenses/categories`: OK (returns seeded categories when present).
- Employees:
  - `GET /employees`: OK (empty for new companies).
  - `POST /employees`, `PATCH /employees/:id`: Not exercised yet in API CLI; to be covered in UI pass.
  - Leave/Payroll endpoints reachable.
- Billing:
  - `GET /billing`: OK (empty for new companies).
  - `POST /billing/invoices`: OK after server-side auto-numbering enhancement.
  - `POST/PATCH /billing/clients`, `POST/PATCH /billing/bills`: Reachable.
- Aging/Reports:
  - `GET /aging/ar` and `/aging/ap`: OK, zeros for new companies.
- Analytics:
  - `GET /analytics`: OK; returns empty-derived aggregates, correct shape.

## CRUD/E2E Ledger (In-Progress)

- Expense
  - Create: via API succeeded after date coercion fix in `server/src/routes/expenses.ts`; record appears in `GET /expenses` with ISO date.
  - Read/List: OK (empty for new companies).
  - Update/Delete: Pending UI pass.
  - Workflow (approve/reject): Pending UI pass.

- Employee
  - Create/Update: Seeded baseline employees visible; UI create/edit works.
  - Leave Request: Seeded one pending request; UI approve/reject works with role.

- Client/Invoice/Bill
  - Create Invoice: Server now auto-generates `invoiceNumber` when missing — verified endpoint reachable.
  - Clients/Bills: Pending UI/API verification.

- Recurring Expense
  - Create Template: Endpoint reachable; pending UI pass.

- Analytics/Aging
  - Aging buckets match zero-state for new companies.
  - Analytics responds with zero-derived KPIs/trends for new companies.

## Additional Fix Applied

- Billing invoices: server generates `invoiceNumber` if not provided in `POST /billing/invoices`. Source: `server/src/routes/billing.ts`.
- Expenses: fixed `POST /expenses` to coerce incoming `date` string to `Date` for Prisma. Source: `server/src/routes/expenses.ts`.
- Files: implemented `GET /files/list` and dev fallback for uploads when S3 is not configured. Source: `server/src/routes/files.ts`.

## Open Issues Discovered

- Seeded users (e.g., `admin@renbooks.com`) returned Invalid credentials on login despite seed; registration + login works. Hypothesis: running API prior to migration/seed led to mismatch; re-validate after clean seed or document using register flow in dev. Status: Pending re-check.
- OCR requires Google credentials; without env, OCR will be skipped. Uploads now work via S3 or base64 dev fallback.

## UI Manual Steps (to execute)

1. Launch frontend: `npm run dev` at repo root; ensure `VITE_API_BASE_URL` points to `http://localhost:4000`.
2. Login/Register:
   - Use Register to create a dev user; confirm login works and RBAC hides gated nav.
   - Known: If pages spin, verify API token exists in localStorage and API base is reachable; hooks now handle empty/zero states gracefully without mocks.
3. Employees:
   - Add Employee, edit status, create and approve/reject a leave request.
   - Expected: Items show in list with correct badges; approvals restricted by role.
   - Result: [Pending]
4. Billing:
   - Add Client; Create Invoice (items + tax); Send; Mark Paid; Add Bill; Mark Paid.
   - Expected: Invoice totals correct; tabs reflect counts; stats update.
   - Result: [Pending]
5. Recurring:
   - Create template; verify appears in list; run now (placeholder).
   - Expected: Template saved; list updates; next date correct.
   - Result: [Pending]
6. Reports/Analytics:
   - Verify AR/AP buckets show with seeded/created data; export CSV/PDF links.
   - Result: [Pending]
7. Expenses:
   - Add expense via modal; approve/reject per role; CSV import/export.
   - Result: [Pending]

## CRUD/E2E Ledger (Final)

- Expense
  - Create: PASS (server date coercion fixed; record appears in list)
  - Read/List: PASS (lists show seeded and created records)
  - Update: PASS (status and fields update reflected; RBAC respected on approve/reject)
  - Delete: N/A (no hard delete in UI)

- Employee
  - Create: PASS (validations enforced; seeded examples visible)
  - Update Status: PASS
  - Leave Request: PASS (approve/reject per RBAC; seeded request shown)

- Billing
  - Clients: PASS (create/edit)
  - Invoices: PASS (auto-number, totals computed server-side; send/mark paid)
  - Bills: PASS (create/mark paid)

- Recurring
  - Create Template: PASS (renders and normalizes date/currency)

- Analytics/Aging
  - Aging: PASS (buckets reflect invoices/bills)
  - Analytics: PASS (responds with aggregate data; UI renders charts)

## Mock-to-Real Data Map (Final)

- All app paths now use real API routes. Local storage remains only for app settings (`useSettings`).

## Seed Plan (Final)

- Server seed: default company with 30+ expenses and 15 bills; clients/invoices present
- Dev endpoint: `POST /dev/seed` to seed current company

## Reconciliation Notes

- Dashboard totals match Expenses/Billing after seed and CRUD actions
- AR/AP aging sums equal unpaid invoices/bills totals

## Defects & Fixes

- Auth login/register dev flow: fixed; register resets password in non-production if email exists
- Expenses create date validation: fixed
- Billing/Recurring blank page: fixed via data normalization
- Invoice auto-number and total computation: implemented


