# QA Bug Report — QuickBooks-Style App

**Release/Build:** <!-- e.g., v0.9.3 (commit abc123) -->
**Environment:** <!-- dev | staging | prod -->
**Date:** <!-- YYYY-MM-DD -->
**Owner:** <!-- QA Lead Name -->

---

## Summary (At-a-Glance)
| Severity   | Found | Fixed | Open |
|------------|-------|-------|------|
| Blocker    | 0     | 0     | 0    |
| Critical   | 0     | 0     | 0    |
| Major      | 0     | 0     | 0    |
| Minor      | 0     | 0     | 0    |
| Trivial    | 0     | 0     | 0    |

**Totals:** Found: 0 • Fixed: 0 • Open: 0

**Modules Covered:** Auth/Shell, Search, Expenses, Employees, Leaves, Timesheets, Payroll, Documents, Settings, RBAC, Responsive, a11y, Security, Performance.

---

## Test Scope & Method
- **E2E:** Playwright specs in `QA/playwright/*`
- **API:** Postman collection in `QA/postman_collection.json`
- **DB:** SQL assertions in `QA/sql_assertions.sql`
- **Perf:** Lighthouse + API latency sampling
- **a11y:** WCAG 2.1 AA checks (keyboard, focus, landmarks, contrast)
- **Security:** JWT/session handling, CSRF on mutating endpoints, RBAC at UI & API

---

## Execution Matrix (Condensed)
(See `QA/bug_matrix.csv` for live status.)
- **Browsers/Devices:** Chrome latest (desktop), Safari iOS (mobile), Firefox latest
- **Viewports:** 360×640, 768×1024, 1280×800

---

## Module Notes
### Auth & Shell
- Key user journeys validated: login, profile open/edit, global search, responsive shell behavior.
- Findings: <!-- brief bullets; link to bug ids -->

### Expenses & Categories
- Coverage: CRUD, filters, state refresh.
- Findings: <!-- ... -->

### Employees / Leaves / Timesheets
- Coverage: profile tabs, associations, validation, quotas.
- Findings: <!-- ... -->

### Payroll
- Coverage: processing, overview cards, benefit/deduction math, proration.
- Findings: <!-- ... -->

### Documents
- Coverage: preview (modal/route), download/delete/share, perms.
- Findings: <!-- ... -->

### Settings & RBAC
- Coverage: collapsible sections, company/department/team/project CRUD, currency (incl. INR), permission matrix.
- Findings: <!-- ... -->

### Responsive / a11y / Perf / Security
- Findings: <!-- ... -->

---

## Detailed Bug Logs

> Duplicate the template below per bug. Keep one bug per section.

### [BUG-ID] Short Title
**Area:** (Auth | Search | Expenses | Employee | Leaves | Timesheet | Payroll | Documents | Settings | RBAC | Responsive | a11y | Security | Performance)  
**Severity:** (Blocker | Critical | Major | Minor | Trivial)  
**Status:** Open <!-- Open | In-Progress | Fixed | Won’t Fix | Duplicate -->  
**Environment:** <!-- dev | staging | prod -->  
**Build/Commit:** <!-- hash -->  
**Reported By:** <!-- name -->  
**First Seen:** <!-- date -->  
**Last Updated:** <!-- date -->

#### Summary
One-line description.

#### Steps to Reproduce
1. …
2. …
3. …

#### Expected
…

#### Actual
…

#### Evidence
- **Screens:** `QA/screenshots/<bug-id>/*`
- **Console/Network:** snippets or file refs
- **API/DB:** endpoint payloads | SQL rows

#### Root Cause Hypothesis
- Component/hook/reducer / controller/service / SQL/migration / config

#### Fix Plan
- Code areas to change
- Tests to add (unit/e2e/API)

#### Validation
- Manual steps
- Automated: Playwright spec(s) + Postman tests

#### Ownership
- Assignee: …
- PR/Commit: …
- Status Change Log:
  - `YYYY-MM-DD` — Opened
  - `YYYY-MM-DD` — Fixed in `<commit>`

---

## Exit Criteria / DoD
- All Blocker/Critical resolved; no flaky tests; full green CI.
- `QA/sql_assertions.sql` returns 0 bad rows.
- Perf budgets met; a11y criticals resolved; security checks passed.

