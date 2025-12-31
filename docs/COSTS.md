# Cost Estimate and Optimization

Estimates (ap-south-1, monthly):

- Dev
  - ECS Fargate API (1 task, 0.25 vCPU/0.5GB): ~$12–$18
  - ALB (low traffic): ~$18–$22
  - RDS t4g.micro (Postgres, single-AZ): ~$15–$20 (stop off-hours reduces further)
  - S3+CloudFront (PriceClass_100, low traffic): ~$3–$10
  - CloudWatch Logs/metrics: ~$2–$5
  - ECR storage: <$2
  - Total dev: ~$50–$75

- Prod (moderate steady traffic)
  - ECS Fargate (2 tasks, 0.5 vCPU/1GB each): ~$60–$90
  - ALB: ~$18–$30
  - RDS t4g.small Multi-AZ optional: single-AZ ~$40–$60; Multi-AZ ~$80–$120
  - S3+CloudFront (low-moderate): ~$10–$30
  - CloudWatch Logs/metrics: ~$5–$15
  - ECR storage: ~$2–$5
  - Total prod: single-AZ ~$135–$230; Multi-AZ ~$175–$290

Notes: Traffic/data transfer can dominate; keep services in-region and prefer CloudFront.

## Cost Levers Implemented
- S3 bucket versioning and lifecycle, CloudFront PriceClass_100
- ECR lifecycle keep last 15 images
- VPC endpoints for S3/ECR/Logs to avoid NAT gateway spend
- Dev small Fargate task size; RDS t4g.micro
- CI caches and minimal runners

## Additional Levers
- Schedule dev ECS desired_count=0 off-hours; stop RDS dev
- Convert ALB to internal + API via CloudFront + custom domain if feasible
- Consider Savings Plans for steady prod ECS CPU/GB or RDS RI if stable
- Tighten CloudWatch retention (e.g., 7–14 days)
- Tagging for cost allocation; monthly report and right-sizing review
