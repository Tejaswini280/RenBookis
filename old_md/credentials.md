# Credentials Reference

This document lists required environment variables and configuration values for Local, Staging, and Production. Do not commit real secrets here. Use placeholders and manage actual values via .env (local) and AWS/GitHub (staging/prod).

## Legend
- Source: where the value comes from
  - Local: `.env` or docker-compose env
  - GitHub Vars/Secrets: repository settings
  - AWS Secrets Manager: `renbooks/<env>/app`
  - Terraform Var: passed via TF workflows

## Application (Server)
- NODE_ENV
  - Local: `development`
  - Staging: `staging`
  - Production: `production`
  - Source: container env (Terraform for AWS, compose for local)

- PORT
  - All envs: `4000`
  - Source: Terraform for AWS; compose for local

- DATABASE_URL
  - Local: `postgresql://<user>:<pass>@localhost:5432/<db>?schema=public`
  - Staging: from AWS Secrets Manager or Terraform env
  - Production: from AWS Secrets Manager or Terraform env
  - Source: AWS Secrets Manager (`renbooks/staging/app`, `renbooks/prod/app`) or Terraform `env` map

- JWT_SECRET
  - Local: set in `.env`
  - Staging/Prod: AWS Secrets Manager or Terraform
  - Source: Secrets Manager keys or Terraform `env`

- REDIS_URL (if used)
  - Local: `redis://localhost:6379` (if running redis)
  - Staging/Prod: VPC-internal endpoint or managed service
  - Source: Terraform `env` or Secrets Manager

## File Storage (S3)
- S3_REGION
  - All envs: `ap-south-1`
  - Source: env/vars

- S3_BUCKET
  - Local: optional/local bucket name
  - Staging: `WEB_BUCKET_DEV` (for SPA) and receipts bucket via Terraform var `receipts_bucket`
  - Production: `WEB_BUCKET_PROD` and receipts bucket via Terraform var
  - Source: GitHub Vars for SPA; Terraform var for receipts

- S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY (only if using key-based access)
  - Local: optional for local/minio
  - Staging/Prod: prefer task role, avoid static keys
  - Source: avoid; use IAM roles

## Frontend (Web)
- VITE_API_BASE_URL
  - Local: `http://localhost:4000/api`
  - Staging: CloudFront domain for dev env (vars)
  - Production: CloudFront domain for prod (vars)
  - Source: GitHub Vars `WEB_BUCKET_*`/`CF_DISTRIBUTION_*` for deploy; injected at build if needed

- VITE_APP_ENV
  - Local: `development`
  - Staging: `staging`
  - Production: `production`

## AWS/GitHub CI/CD
- AWS_REGION
  - All envs: `ap-south-1`
  - Source: workflow env

- AWS_TERRAFORM_ROLE_ARN
  - Staging/Prod
  - Source: GitHub Secret

- AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY (fallback only)
  - Optional fallback if OIDC not available
  - Source: GitHub Secrets

- ECR_SERVER_DEV / ECR_SERVER_PROD
  - ECR repo URLs for server image
  - Source: GitHub Vars

- WEB_BUCKET_DEV / WEB_BUCKET_PROD
  - S3 bucket names for SPA hosting
  - Source: GitHub Vars

- CF_DISTRIBUTION_DEV / CF_DISTRIBUTION_PROD
  - CloudFront distribution IDs
  - Source: GitHub Vars

- ECS_CLUSTER_DEV / ECS_SERVICE_DEV
  - Staging ECS identifiers
  - Source: GitHub Vars

- ECS_CLUSTER_PROD / ECS_SERVICE_PROD
  - Production ECS identifiers
  - Source: GitHub Vars

## AWS Secrets Manager Keys (example keys in JSON)
- Secret names:
  - Staging: `renbooks/staging/app`
  - Production: `renbooks/prod/app`
- Suggested keys:
  - DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT
  - DATABASE_URL (optional if composing from parts)
  - S3_BUCKET, S3_REGION (optional)

## Terraform Variables
- dev (staging infra)
  - `server_image` (GitHub Var SERVER_IMAGE_DEV)
  - `receipts_bucket` (GitHub Var RECEIPTS_BUCKET_DEV)
- prod
  - `server_image` (GitHub Var SERVER_IMAGE_PROD)
  - `receipts_bucket` (GitHub Var RECEIPTS_BUCKET_PROD)
  - `db_username` (GitHub Secret)
  - `db_password` (GitHub Secret)

## Notes
- Prefer IAM roles over static S3 keys.
- Never commit real secrets. Use `.env` locally; use Secrets Manager and GitHub Secrets in AWS.
