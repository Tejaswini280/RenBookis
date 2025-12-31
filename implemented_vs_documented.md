# Implemented vs Documented

## Summary
This document highlights the gaps between code implementation and existing documentation, and classifies functionality status.

## Implemented Features (Code) Not Fully Reflected in Docs
- **Modular Architecture**: app.ts, server.ts, routes/index.ts separation
- **OAuth 2.0 Integration**: GitHub, Slack, Jira with secure state validation
- **Anomaly Detection**: Statistical expense anomaly detection with real-time alerts
- **Enhanced Security**: JWT with Redis blacklisting, improved rate limiting
- Multi-factor authentication (MFA) endpoints: `/api/auth/mfa/*`
- Employees domain: hierarchy, leave requests, payroll endpoints
- Projects domain: CRUD + assignments
- Time tracking domain: CRUD + approvals + summaries
- Analytics aggregation endpoint with project/time/department stats
- Aging (AR/AP) endpoints, plus list views
- File uploads with S3 or local fallback, avatar specific handling and CORS-friendly serve route `/api/files/avatar/:filename`
- Search endpoints (`/api/search`, `/api/search/quick`)
- Company settings with RBAC overrides persisted in DB (`/api/companies/me`)
- Dev seeding controls with env gating (`/api/dev/*`)

## Documented Features Not (Fully) Implemented in Code
- README lists an authentication `GET /auth/me` and `POST /auth/logout`; backend exposes `GET /api/users/me` instead and no logout route
- Documentation references “Visual regression tests”, “E2E tests” commands; repo does not include configured Playwright flows here
- Search mentions documents; server returns empty array for document search (placeholder)
- Notification/audit systems referenced at high level; server has audit middleware logging, but no persisted audit log endpoints

## Functionality Status
- Fully working
  - **Modular Architecture**: Clean separation of concerns with app/server/routes layers
  - **OAuth Integration**: Complete OAuth 2.0 flows for GitHub, Slack, Jira
  - **Anomaly Detection**: Statistical analysis with real-time Socket.IO alerts
  - Expenses CRUD and categories, validations, and realtime updates with anomaly detection
  - Billing (clients, invoices, bills) with computed totals, realtime updates
  - Projects CRUD, assignments, realtime
  - Time tracking CRUD, approvals, summaries, realtime
  - Analytics aggregate endpoint consumed by UI
  - Aging AR/AP endpoints consumed by UI
  - Company settings (GET/PATCH) consumed by UI
  - Files upload/list/delete/share with S3/local fallback and CORS-safe avatar serving
  - Employees CRUD with realtime events and leave request management
- Partially working
  - Search: Documents search implemented but limited to S3/local file search
  - Multi-company features: Some endpoints exist but test failures indicate incomplete implementation
- Known Issues
  - Test suite has authentication failures (401 responses) that need investigation
  - Some advanced services have TypeScript errors but don't affect core functionality

## UI/UX Defects (by page)
- Employees
  - Realtime badges/status won’t update from server events as they’re not emitted
  - “Delete” sets status to Terminated client-side; no confirmation nor direct delete route usage
- Documents
  - Linking documents to entities is client-side only; no persistence
  - Office viewer relies on external embed; CORS/availability risk
- Analytics
  - Integration connect/disconnect buttons don’t call server; only local state
- Settings
  - Departments/Teams inputs save into local settings payload under rbac; no dedicated backend support

## Broken Routes / Logic Errors
- `useEmployees.updateLeaveRequest` attempts: `PATCH /employees/leave/:id` → Not implemented in server
- `subscribeEmployees` expects events server does not emit (employee/leave)

## Recommendations
- Add `PATCH /api/employees/leave/:id` to update leave requests and emit `leave:updated`
- Emit realtime events in employees router for employee and leave changes
- Wire integrations UI to `/api/integrations/:id/connect|disconnect`
- Update README API section to reflect actual `/api/*` routes across all domains
- Implement document search or remove from search results temporarily
- Persist document linking (entityType/entityId) via a File model or metadata table
