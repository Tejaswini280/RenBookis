# DevOps Audit Report

## Overview
This report summarizes the validation, audit, and fixes across environments, secrets, CI/CD, Docker, Terraform, database seeding, and deployment reliability for RenBooks.

## Key Issues Found
- Hardcoded DB and S3 credentials in example env files and client/server config.
- Deployment workflow mutating ECS task definitions to inject DATABASE_URL (config drift risk).
- Inconsistent health check paths (Terraform prod used `/health` vs server `/api/health`).
- ALB names referenced inconsistently in workflows.
- Dev infra env (`dev` Terraform) using production `NODE_ENV`.

## Fixes Applied
- Sanitized example env files: `docs/env.example`, `docs/env.development.example`, `docs/env.staging.example`, `docs/env.production.example`.
- Removed hardcoded DB defaults:
  - `server/src/config/environment.ts` now expects `DATABASE_URL` from env/secrets.
  - `src/lib/config.ts` no longer exposes database URLs on client.
- CI/CD hardening:
  - `.github/workflows/app-deploy.yml`: removed ECS task definition mutation; only force new deployment.
  - Updated ALB names in `app-deploy.yml`, `monitoring.yml`, and `rollback.yml` to `*-api-alb`.
- Terraform:
  - `infra/envs/prod/main.tf`: health path set to `/api/health`.
  - `infra/envs/dev/main.tf`: set `NODE_ENV=staging` for staging-like dev ECS environment; keep `ENABLE_SEED=true`.
- Verified builds: web and server compile successfully locally.

## Environment Validation
- All environments use `ap-south-1`.
- Staging auto-seed enabled only in staging; endpoints guard production unless `ENABLE_SEED=true`.

## Secrets & Credentials
- Workflows use OIDC role with fallback to access keys; no secrets in Dockerfiles.
- App relies on AWS Secrets Manager via `AWS_SECRETS_NAME` when available.

## CI/CD
- dev → staging deploy; main → production deploy are configured.
- Dedicated Terraform workflows per env; drift detection; monitoring and rollback workflows in place.

## Deployment Reliability
- ECS services deploy via force-new-deployment; health checks validated at `/api/health`.
- Rollback workflow updates task definitions to previous image tag and validates health.

## Next Steps
- Confirm ALB resource names match the `*-api-alb` convention; adjust if different.
- Ensure GitHub `vars` and `secrets` are set: ECS cluster/service names, ECR repos, web buckets, CF distributions, DB creds (prod), role ARN.
- Optionally enforce stricter IAM on ECS task role S3 access (bucket-specific ARNs).
