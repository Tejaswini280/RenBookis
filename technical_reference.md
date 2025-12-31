# Technical Reference

## Architecture
- SPA frontend served by Vite dev server (dev) or static hosting (prod)
- **Modular Express API server** with Socket.IO, Prisma ORM to PostgreSQL
- Optional S3 for file storage with local fallback under `/uploads`
- Terraform-managed infra for AWS (ECS + ALB indicated by infra/)
- **OAuth 2.0 Integration** with GitHub, Slack, Jira providers

## Database
- Engine: PostgreSQL
- ORM: Prisma
- Schema highlights:
  - Multi-tenant via `companyId` on most tables
  - Domains: Expenses, RecurringExpense, Categories, Clients, Invoices(+Items), BillPayments, Employees(+LeaveRequest, +Payroll), Projects(+Assignments), TimeEntries, Integrations
- Migrations: `server/prisma/migrations/*`
- Seeding:
  - Dev/staging: `/api/dev/seed` and `/api/dev/comprehensive-seed` (guarded by env)
  - Programmatic seeding in `server/src/seed/comprehensive.ts`

## API & Middleware
- **Enhanced Security Middleware Stack**:
  - **Security Headers**: Helmet with custom headers, HSTS, noSniff, XSS protection
  - **Content Security Policy**: Granular CSP with development allowances, violation reporting
  - **CORS**: Environment-based allowed origins with comprehensive headers
  - **Rate Limiting**: Auth-specific and general profiles, configurable per environment
  - **Request Size Guard**: 10MB limit with proper error responses
  - **Input Sanitization**: DOMPurify XSS prevention, SQL injection protection, file sanitization
  - **Request Validation**: Zod schemas for all endpoints with detailed error messages
  - **Audit Logging**: Comprehensive request/response metadata with security event tracking
- **Authentication**: Enhanced JWT validation with issuer/audience checks, MFA support, secure token handling
- **Authorization**: RBAC with granular permissions, company isolation, privilege escalation prevention
- **Health Monitoring**: Enhanced `/api/health` with database connectivity and performance metrics
- **Error Handling**: Structured error responses, client-side error reporting, graceful degradation

## Realtime
- Socket.IO server created on same HTTP server with company-scoped rooms
- Events emitted for expenses, invoices, bills, projects, time, employees, leave requests
- **Anomaly Detection**: Real-time expense anomaly alerts via Socket.IO
- **OAuth Callbacks**: URL-based OAuth completion with state validation

## CI/CD
- GitHub Actions configured:
  - Staging deploy on `dev` branch: `.github/workflows/staging-deploy.yml`
  - Production deploy on `main` branch: `.github/workflows/production-deploy.yml`
- Pipelines perform:
  - Lint/Typecheck/Tests (add as needed)
  - Build frontend and backend
  - Docker image build & push to `${DOCKER_REGISTRY}`
  - Run deployment scripts (provide `scripts/deploy-staging.sh` and `scripts/deploy-prod.sh`)

## Security Utilities & Validation

### Input Sanitization (`server/src/utils/sanitization.ts`)
- **DOMPurify Integration**: XSS prevention with configurable tag allowances
- **SQL Injection Protection**: Parameterized query enforcement and input sanitization
- **File Upload Security**: MIME type validation, filename sanitization, size limits
- **Email/Phone Validation**: Format validation with sanitization
- **Security Event Logging**: Comprehensive audit trail for security incidents

### Validation Schemas (`src/utils/validationSchemas.ts`)
- **Zod-based Schemas**: Type-safe validation for all forms and API endpoints
- **Cross-field Validation**: Business logic validation (date ranges, amount limits)
- **Error Messages**: User-friendly validation error messages
- **Database Constraints**: Aligned with Prisma schema constraints

### Enhanced Authentication (`server/src/middleware/enhancedAuth.ts`)
- **JWT Validation**: Enhanced token verification with issuer/audience checks
- **Role-based Permissions**: Dynamic permission loading from database
- **Security Headers**: Enhanced session security and CSRF protection
- **Audit Logging**: Authentication event tracking and anomaly detection

## Database Security
- **Row Level Security**: Company-based data isolation
- **Parameterized Queries**: SQL injection prevention
- **Constraint Validation**: Database-level data integrity enforcement
- **Audit Trails**: Comprehensive change tracking and logging

## Docker & Local Dev
- Compose files: `docker-compose*.yml` for dev/staging/prod
- Backend Dockerfiles for multiple envs (`server/Dockerfile*` and root Dockerfile variants)
- Local dev quickstart:
  - `npm install && cd server && npm install`
  - `cd server && npx prisma migrate dev && npx prisma generate`
  - `cd server && npm run dev` and `npm run dev` (frontend)

## Configuration
- Frontend config in `src/lib/config.ts` (derives from Vite env)
- Backend config in `server/src/config/environment.ts` (derives from process.env)
- Secrets loading early (AWS-based loader present at startup)

## Security Guidance
- Set strong `JWT_SECRET` in staging/prod
- Restrict `ENABLE_SEED` to false in prod; if needed, guard via auth and IP allowlist
- Validate S3 bucket policies and disable public ACLs; prefer presigned access
- Set ALB/CloudFront to enforce HTTPS
- Consider persisted audit logs and PII scrubbing

## Observability
- Add structured logging (JSON) for API and DB timings
- Consider APM and error tracking (Sentry) as hinted in README

## Backups & Data
- Schedule PostgreSQL backups (RDS snapshots or native backups)
- Track Prisma migrations in CI to avoid drift

## Performance Notes
- Index coverage present for typical access patterns in Prisma schema
- Rate limits increase in dev/staging; ensure production values are strict enough

## Known Technical Gaps
- No File model; document metadata linking is not persisted
- Search documents not implemented
- Missing employees realtime events and leave update route
