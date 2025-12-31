# Staging Environment Naming Fixes

## Overview
Fixed naming inconsistencies throughout the codebase to ensure proper separation between:
- **Development**: Local environment (localhost) with `renbooks_dev_*` naming
- **Staging**: Deployed environment (dev branch) with `renbooks_staging_*` naming
- **Production**: Live environment (main branch) with `renbooks_prod_*` naming

## Changes Made

### 1. Infrastructure (Terraform)
**File**: `infra/envs/dev/main.tf`
- Changed local name from `renbooks-dev` to `renbooks-staging`
- Updated database username from `renbooks_dev_user` to `renbooks_staging_user`
- Updated database name from `postgres` to `renbooks_staging_db`
- Updated DATABASE_URL to use staging naming

**File**: `infra/modules/rds/main.tf`
- Added `db_name` variable to support custom database names
- Updated RDS instance to use the specified database name

**File**: `infra/envs/dev/variables.tf`
- Updated ECR image description to use `renbooks-staging-server`

### 2. Application Configuration
**File**: `src/lib/config.ts`
- Updated staging database URL to use actual staging infrastructure
- Changed from placeholder `staging-host` to actual RDS endpoint
- Updated database name to `renbooks_staging_db`

**File**: `server/src/config/environment.ts`
- Updated staging database URL to match infrastructure
- Consistent with frontend configuration

### 3. Task Definitions
**File**: `new-task-def.json`
- Changed family from `renbooks-dev-api` to `renbooks-staging-api`
- Updated image from `renbooks-dev-server` to `renbooks-staging-server`
- Updated S3 bucket from `renbooks-dev-receipts` to `renbooks-staging-receipts`
- Updated DATABASE_URL to use staging credentials and database
- Updated CloudWatch logs group to `/ecs/renbooks-staging-api`
- Updated IAM roles to use staging naming

**File**: `current-task-def.json`
- Applied same changes as new-task-def.json for consistency

### 4. Deployment Scripts
**File**: `scripts/deploy-dev.sh`
- Updated server image from `renbooks-dev-server` to `renbooks-staging-server`
- Updated S3 bucket from `renbooks-dev-receipts` to `renbooks-staging-receipts`

### 5. Documentation
**File**: `ENVIRONMENT_STRUCTURE.md`
- Updated AWS Secrets Manager configuration for staging
- Corrected database credentials and host information
- Updated S3 bucket naming

**File**: `DEPLOYMENT.md`
- Updated server image references to use staging naming
- Updated resource naming convention documentation
- Updated ECS service and log group references

**File**: `docs/RUNBOOKS.md`
- Updated Terraform plan command to use staging server image

### 6. Secrets and Configuration
**File**: `docs/secrets/secrets-manager.dev.sample.json`
- Updated S3 bucket to `renbooks-staging-receipts`

**File**: `docs/secrets/ssm-parameters.dev.sample.json`
- Updated S3 bucket value to staging naming

**File**: `docs/secrets/env.dev.example`
- Updated S3 bucket to staging naming

**File**: `scripts/setup-env.sh`
- Updated S3 bucket to staging naming

**File**: `docs/env.development.example`
- Updated S3 bucket to staging naming

## Database Configuration Summary

### Development (Local)
- **Database**: `renbooks_dev_db`
- **Username**: `renbooks_dev_user`
- **Host**: `localhost:5432`
- **URL**: `postgresql://renbooks_dev_user:renbooks@@54321@localhost:5432/renbooks_dev_db?schema=public`

### Staging (Deployed)
- **Database**: `renbooks_staging_db`
- **Username**: `renbooks_staging_user`
- **Host**: `renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432`
- **URL**: `postgresql://renbooks_staging_user:9Fr%3AkkJI%238%2C6%26nP%3Cmc2.@renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432/renbooks_staging_db?schema=public&sslmode=require`

### Production (Future)
- **Database**: `renbooks_prod_db`
- **Username**: `renbooks_prod_user`
- **Host**: `production-host:5432`
- **URL**: `postgresql://renbooks_prod_user:renbooks@@54321@production-host:5432/renbooks_prod_db?schema=public`

## Resource Naming Convention

### Staging Environment
- **ECS Cluster**: `renbooks-staging-api`
- **ECS Service**: `renbooks-staging-api`
- **RDS Instance**: `renbooks-staging-pg`
- **S3 Bucket**: `renbooks-staging-receipts`
- **ECR Repository**: `renbooks-staging-server`
- **CloudWatch Logs**: `/ecs/renbooks-staging-api`
- **IAM Roles**: `renbooks-staging-api-task-role`, `renbooks-staging-api-task-exec`

### Development Environment (Local)
- **Database**: `renbooks_dev_db`
- **Username**: `renbooks_dev_user`
- **Docker Compose**: Uses local PostgreSQL container

## Next Steps

1. **Deploy Infrastructure**: Run Terraform to apply the staging naming changes
2. **Update ECR**: Ensure the ECR repository uses staging naming
3. **Update IAM Roles**: Create/update IAM roles with staging naming
4. **Test Deployment**: Verify staging environment works with new naming
5. **Update CI/CD**: Ensure deployment pipelines use correct naming

## Verification Checklist

- [ ] Infrastructure deploys with staging naming
- [ ] Database connects with staging credentials
- [ ] ECS service runs with staging configuration
- [ ] S3 bucket uses staging naming
- [ ] Application connects to staging database
- [ ] Logs appear in staging log group
- [ ] IAM roles have correct permissions

## Notes

- Local development environment remains unchanged (`renbooks_dev_*`)
- Staging environment now properly uses `renbooks_staging_*` naming
- Production environment will use `renbooks_prod_*` naming when implemented
- All references to "dev" in deployed infrastructure now correctly use "staging"
