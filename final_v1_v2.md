## RenBooks v1/v2 – Final Validation & Task Manager

This document captures gaps validated directly against the source code and running API. It lists implemented items, partially implemented items, and missing/broken items, then defines a phase-wise task manager with detailed tasks and acceptance criteria.

### Implemented (validated in code)
- Auth (JWT), MFA endpoints, role checks in routes
- Security headers, CSP, sanitization, audit logging
- Rate limiting (effective in production), request size limiting
- Global Search (debounced) across expenses, employees, projects, invoices, documents
- Employees: leave create + PATCH; realtime emits wired
- Expenses CRUD with realtime
- Documents: upload (S3/local), list, DB link/unlink endpoint, inline preview (PDF/images/Office via web viewer)
- Integrations: list/connect/disconnect; realtime emits
- Reports: expense-summary.pdf
- Seeding: gated; comprehensive seed across domains; File records included

### Partial / Missing / Broken
- CSRF protection: middleware exists but not applied globally; no token lifecycle
- CSV exports: UI placeholders only; no backend CSV endpoints
- File upload validation: general upload lacks strict mimetype/extension/size validation
- RBAC matrix persistence vs enforcement: UI present, but not enforced at route/feature level
- Payroll math & leave quotas: advanced server-side enforcement missing
- Timesheet approval: approve route exists; end-to-end UI wiring may be limited; no CSV/exports
- DB constraints/indexes: File model indexed; broader FK/index hardening not comprehensive
- Prod-only rate limit: in dev/staging it's skipped; expected but worth noting

## Phase Plan & Task Manager

### Phase 1: Security & Integrity (P0)
1) Apply CSRF protection globally
   - Description: Wire `csrfProtection` into Express, add token issuance/rotation (double-submit cookie or header-based for SPA), document client usage.
   - Acceptance:
     - Non-GET API requests require valid CSRF token
     - Invalid/missing token returns 403 with retry guidance
     - Exclusions for auth/health as required documented

2) Harden file upload validation
   - Description: Enforce whitelist for mimetypes/extensions; max size limits per route; reject dangerous types; scan filename; normalize storage path.
   - Acceptance:
     - Upload rejects non-whitelisted types with 400
     - Size > limit → 413
     - PDF/PNG/JPG/DOCX/XLSX/PPTX pass; others fail

3) RBAC enforcement (server)
   - Description: Use saved RBAC matrix from company settings; authorize pages/actions server-side in middleware; central policy checker; extend `authMiddleware`.
   - Acceptance:
     - Attempt to perform unauthorized action returns 403
     - Unit tests for key actions (expense:approve, leave:approve, delete:records)

4) DB constraints/indexes sweep
   - Description: Add missing FK constraints and critical indexes across frequent filters; ensure cascade rules correct.
   - Acceptance:
     - Prisma validate/migrate passes
     - Queries on expenses(by date/company), employees(by company/department), invoices(by status) are indexed

### Phase 2: Reporting & Exports (P1)
5) CSV endpoints and downloads
   - Description: Add CSV for Expense Summary, AR/AP Aging, Category Analysis, Trend; consistent headers; date/amount formatting.
   - Acceptance:
     - GET routes return `text/csv`
     - Cover empty/data-rich cases; verified in smoke tests

6) Reports pagination and filters
   - Description: Query params for date range, status, category, employee; server-side pagination.
   - Acceptance:
     - Filtered CSV/PDF reflect params
     - Pagination metadata headers present

### Phase 3: HR & Time (P1)
7) Leave quota and balance (server-side)
   - Description: Enforce per-type limits from company settings; compute balances from approved requests; block over-quota with override for Admin.
   - Acceptance:
     - Over-quota non-admin request → 400 with details
     - Admin override allowed, logged in audit

8) Timesheet approval end-to-end
   - Description: Ensure FE wires to `PATCH /api/time/:id/approve`; add list of pending approvals; realtime updates; optional CSV export.
   - Acceptance:
     - Approve/reject flow works; socket event received in UI
     - CSV reflects approvals

### Phase 4: Performance & UX (P2)
9) Rate limiting profiles per route
   - Description: Tune limits for auth, uploads, general API; enable meaningful limits in staging for validation with env override.
   - Acceptance:
     - Configurable via env; staging can enable/disable
     - 429 includes `Retry-After`

10) Search scalability
   - Description: Add server-side pagination for `/api/search`; cap results per type; pre-index common fields.
   - Acceptance:
     - Response contains pagination; performance acceptable on 10k+ rows

### Phase 5: Data Quality & DX (P2)
11) Seed realism + fixtures
   - Description: Expand seeds with realistic distributions, edge cases; create deterministic fixtures for tests.
   - Acceptance:
     - Deterministic fixture script exists; smoke tests pass consistently

12) Error boundaries & monitoring
   - Description: Wrap primary routes in `ErrorBoundary`; plug production error reporting (SaaS or self-hosted).
   - Acceptance:
     - Intentional throw shows fallback; production logs error payload

## Acceptance Test Checklist (per task)
- API route unit/integration tests for success, validation, and error states
- Updated smoke script to cover new routes (CSRF, CSV, approvals)
- Documentation updates (technical_reference.md) for new endpoints and security

## Execution Notes
- Prioritize Phase 1 before any feature work
- Keep seeding gated (staging or ENABLE_SEED=true)
- Ensure no production seeding; secrets from AWS in prod


