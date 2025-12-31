# ADR: AWS Deployment Architecture for RenBooks

## Context
RenBooks consists of:
- Frontend SPA built with Vite/React, containerized via Nginx.
- Backend API: Node/Express with Prisma and PostgreSQL; does file uploads to S3 (or local fallback); uses Socket.IO for realtime.
- Database: PostgreSQL (via Prisma schema).
- Containerization: Dockerfiles provided for both web and server.
- No existing Terraform or CI/CD infra.

## Decision
Adopt AWS-managed serverless container stack using ECS Fargate, with RDS for PostgreSQL, and S3+CloudFront for SPA. Use Terraform for IaC with remote state in S3 and state locking via DynamoDB. Use GitHub Actions with OIDC to assume AWS role (no long-lived secrets). Implement dev and prod environments with right-sized capacity and autoscaling.

### Key Components
- Networking: Single VPC per env, public subnets for ALB, private subnets for ECS & RDS. VPC endpoints for S3/ECR/Logs to minimize NAT/egress.
- Compute: ECS Fargate for API. Rolling deployments with minimum healthy percent=50. Autoscaling on CPU.
- Database: RDS Postgres (dev: t4g.micro, prod: t4g.small+ optional Multi-AZ) with encryption, 7-day backups.
- Frontend: S3 bucket with CloudFront CDN (PriceClass_100).
- Images/Artifacts: ECR with lifecycle policies.
- Identity: GitHub OIDC role for Terraform and deploys. Least-privilege to be refined as modules stabilize.
- Observability: CloudWatch Logs and metrics; alarms to be added for CPU/5xx/Latency.

## Alternatives Considered
- Lambda + API Gateway: Lower idle cost but migration complexity for Socket.IO and Prisma connections; cold starts and connection mgmt risks. ECS chosen for compatibility and simplicity.
- EKS: Powerful but higher ops overhead and cost; not needed for current scale.
- EC2 AutoScaling: Cheaper at high constant load, but requires instance mgmt; Fargate preferred for ops simplicity.
- Aurora Serverless v2: Auto scales; higher base cost than t4g.micro for dev; RDS chosen for minimal dev cost.

## Tradeoffs
- Fargate has higher per-GB/CPU cost vs EC2, offset by zero server mgmt and simpler scaling.
- Single-AZ dev reduces cost but lowers HA; acceptable for non-prod.
- NAT Gateway avoided via VPC endpoints; pull images and log without egress. Public ALB still incurs small cost.

## Impact
- Clear separation of dev/prod; automated infra/app deployments from branches.
- Cost-controlled dev; prod scales with demand; infra codified in Terraform.

## Security
- No long-lived AWS keys in CI; OIDC federation.
- Private subnets for data plane; encryption at rest; HTTPS enforced at CloudFront; ALB HTTP (can add ACM cert + HTTPS when domain ready).

## Rollback Strategy
- ECS rolling deploys retain prior task definition; quick rollback via redeploy previous revision.
- Terraform plans gated in prod via PR review; manual apply on main pushes.

## Future Work
- Add ACM and HTTPS on ALB; WAF for ALB/CloudFront.
- Add CloudWatch alarms and Route53 health checks.
- SSM Parameter Store/Secrets Manager wiring for secrets; migrate to Secrets in task defs.
