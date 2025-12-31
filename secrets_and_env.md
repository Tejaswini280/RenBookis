# Secrets & Environment Setup

This guide documents required environment variables, secrets management, and per-environment configurations for both frontend and backend.

## Overview
- Environments: development, staging, production
- Sources of truth:
  - Frontend: Vite env vars (`.env.*`) and `src/lib/config.ts`
  - Backend: `server/.env*` and `server/src/config/environment.ts`
- Optional services: AWS S3 (uploads), Google Cloud Vision (OCR)

## Backend (`server/`) Environment Variables
Create `server/.env` for development and appropriate variants for staging/production deployments.

Required (all envs):
- NODE_ENV=development|staging|production
- PORT=4000
- DATABASE_URL=postgresql://<user>:<pass>@<host>:<port>/<db>?schema=public
- JWT_SECRET=<strong random secret>

Optional (S3 uploads):
- S3_REGION=ap-south-1
- S3_BUCKET=renbooks-uploads
- S3_ACCESS_KEY_ID=...
- S3_SECRET_ACCESS_KEY=...
- S3_FORCE_PATH_STYLE=false

Security Configuration:
- ENABLE_RATE_LIMIT=true  # Enable rate limiting (default: true)
- RATE_LIMIT_AUTH_MAX=5   # Auth endpoint rate limit per window
- RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
- CSP_REPORT_URI=/api/security/csp-report  # CSP violation reporting endpoint
- ENABLE_AUDIT_LOG=true  # Enable comprehensive audit logging
- SESSION_TIMEOUT=3600000  # 1 hour session timeout
- MAX_LOGIN_ATTEMPTS=5    # Maximum login attempts before lockout
- PASSWORD_MIN_LENGTH=12  # Minimum password length requirement

Seeding controls (dev/staging only):
- ENABLE_SEED=true  # Allows unauthenticated seeding via /api/dev/* in controlled envs

Google Cloud Vision (OCR):
- GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json

AWS Secrets Manager (production):
- AWS_REGION=ap-south-1
- AWS_SECRET_ID=renbooks/prod/secrets
- ENABLE_AWS_SECRETS=true  # Use AWS Secrets Manager instead of .env files

Example development `server/.env`:
```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/renbooks?schema=public
JWT_SECRET=dev-secret-key-change-in-production

# Security Configuration
ENABLE_RATE_LIMIT=true
RATE_LIMIT_AUTH_MAX=10
RATE_LIMIT_WINDOW_MS=900000
ENABLE_AUDIT_LOG=true
SESSION_TIMEOUT=3600000
PASSWORD_MIN_LENGTH=8

# File Storage
S3_REGION=ap-south-1
S3_BUCKET=renbooks-uploads
S3_FORCE_PATH_STYLE=false

# Development Features
ENABLE_SEED=true
```

Notes:
- In production, DO NOT rely on default JWT secret. Set `JWT_SECRET` securely.
- `server/src/config/environment.ts` derives CORS allowed origins and other defaults from NODE_ENV and env vars.

## Frontend (`/`)
Create Vite env files at project root, e.g. `.env.development`, `.env.staging`, `.env.production`.

Keys:
- VITE_API_BASE_URL=https://<backend-domain>/api
- VITE_APP_ENV=development|staging|production

Examples:

Development `.env.development`:
```env
VITE_API_BASE_URL=http://localhost:4000/api
VITE_APP_ENV=development
```

Staging `.env.staging`:
```env
VITE_API_BASE_URL=https://<staging-backend>/api
VITE_APP_ENV=staging
```

Production `.env.production`:
```env
VITE_API_BASE_URL=https://<production-backend>/api
VITE_APP_ENV=production
```

## Secrets Management
- Local development: `.env` files (not committed). Optionally use direnv or 1Password secrets.
- CI/CD: Store secrets in provider (e.g., GitHub Actions secrets) and inject as environment variables during build/deploy.
- Cloud: Use AWS SSM Parameter Store or Secrets Manager for runtime secrets (DATABASE_URL, JWT_SECRET, S3 keys). Backend has support to load secrets early; ensure IAM permissions.

## CORS & Origins
- Frontend origins are preconfigured in `src/lib/config.ts` based on env.
- Backend CORS allowed origins are set in `server/src/config/environment.ts`. Override with `ALLOWED_ORIGINS` (comma-separated) if needed.

## Validating Environment
- Health check: `GET /api/health` returns status, timestamp, environment.
- Auth check: Perform `POST /api/auth/login` and access protected route `GET /api/users/me`.
- File upload: POST `/api/files/upload` (fallbacks to `/uploads` locally if S3 not configured).

## Common Pitfalls
- Missing `JWT_SECRET` in production → login will throw at startup in auth router.
- `DATABASE_URL` empty in environment config → set in `.env` or secrets store.
- S3 credentials missing → uploads fall back to local storage; ensure `/uploads` is writable and mounted in container.
- CORS mismatch between frontend URL and `allowedOrigins` → set `ALLOWED_ORIGINS` or fix env files.
