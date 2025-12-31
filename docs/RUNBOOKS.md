# Ops Runbooks

## Bootstrap Remote State
1. cd `infra/bootstrap`
2. `terraform init`
3. `terraform apply -auto-approve -var "project_name=renbooks" -var "aws_region=ap-south-1"`
4. Copy outputs to `infra/envs/*/backend.conf` (bucket, table).

## Initialize Environments
Dev:
```
cd infra/envs/dev
terraform init -backend-config=backend.conf
terraform plan -var "github_org=<ORG>" -var "github_repo=<REPO>" -var "server_image=<ACCOUNT>.dkr.ecr.ap-south-1.amazonaws.com/renbooks-staging-server:bootstrap" -var "receipts_bucket=<optional-bucket>"
terraform apply
```

Prod:
```
cd infra/envs/prod
terraform init -backend-config=backend.conf
terraform plan -var "github_org=<ORG>" -var "github_repo=<REPO>" -var "server_image=<ACCOUNT>.dkr.ecr.ap-south-1.amazonaws.com/renbooks-prod-server:bootstrap" -var "receipts_bucket=<bucket>" -var "db_username=<user>" -var "db_password=<pass>"
terraform apply
```

## Rotate CI Credentials (OIDC)
- No static keys to rotate. If role compromise suspected:
  - Update trust conditions on role to restrict branches or repo.
  - Detach/rotate inline policies.
  - Recreate role and update GitHub secret `AWS_TERRAFORM_ROLE_ARN`.

## App Rollback
- For ECS failures: in console or CLI, update service to use previous task definition revision.
- Re-run previous successful workflow run to redeploy last known-good.

## Destroy Dev Safely
```
cd infra/envs/dev
terraform destroy
```
Pre-checks:
- Ensure no shared resources (ECR repos, state backend) are referenced by prod.
- Confirm backups if needed. RDS final snapshot is skipped by default; take a snapshot before destroy if required.

## Cost Controls
- Use `PriceClass_100` CloudFront.
- ECS desired_count=0 off-hours via scheduled action (future enhancement) or manual scale-in.
- RDS t4g.micro for dev; stop during off-hours using AWS console schedule.
- S3 lifecycle on state and logs enabled; add lifecycle for app buckets.
