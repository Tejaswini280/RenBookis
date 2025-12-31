# RenBooks Enhanced Deployment Guide

This guide covers the complete deployment process for RenBooks, including local testing, CI/CD pipelines, infrastructure deployment, and application deployment with enhanced security and monitoring.

## 🚀 Quick Start

### Local Development Testing

Test development environment locally:

```bash
# Test development environment (localhost)
./scripts/deploy-local.sh development

# Clean up and test development
./scripts/deploy-local.sh development --cleanup

# Skip build and use existing images
./scripts/deploy-local.sh development --skip-build
```

### Automated Deployment

```bash
# Deploy everything (infrastructure + application)
./scripts/deploy-dev.sh

# Deploy only application (skip infrastructure)
./scripts/deploy-dev.sh --skip-terraform
```

## 🔄 CI/CD Pipeline Overview

### Branch-Based Deployments

| Branch | Environment | Trigger | Infrastructure | Application |
|--------|-------------|---------|----------------|-------------|
| `dev` | Staging | Push/PR | `tf-dev.yml` | `app-deploy.yml` |
| `main` | Production | Push | `tf-prod.yml` | `app-deploy.yml` |

### Environment Mapping

- **Local Development**: `localhost` (Development environment)
- **Dev Branch**: `staging.renbooks.com` (Staging environment)
- **Main Branch**: `production.renbooks.com` (Production environment)

### Workflow Stages

1. **CI Pipeline** (`ci.yml`)
   - Linting and testing
   - Security scanning (Trivy)
   - Container build and test
   - Multi-stage validation

2. **Infrastructure Deployment**
   - Terraform plan and apply
   - Environment-specific configuration
   - Security group and IAM setup

3. **Application Deployment** (`app-deploy.yml`)
   - Docker image build and push
   - Database migrations
   - ECS service update
   - Health checks and validation

4. **Monitoring** (`monitoring.yml`)
   - Continuous health checks
   - Performance monitoring
   - Alert notifications

## 🛠️ Enhanced Features

### Security Improvements

- **Non-root containers**: All containers run as non-root users
- **Security scanning**: Trivy vulnerability scanning in CI/CD
- **Security headers**: Nginx configured with security headers
- **Secrets management**: AWS Secrets Manager integration
- **Multi-stage builds**: Optimized Docker images

### Monitoring & Observability

- **Health checks**: Automated health check endpoints
- **Performance monitoring**: Response time tracking
- **Service monitoring**: ECS, RDS, and ALB status checks
- **Alert notifications**: Failure notifications and rollback triggers

### Database Management

- **Automated migrations**: Prisma migrations run automatically
- **Safe migrations**: Zero-downtime migration strategy
- **Database seeding**: Environment-specific data seeding
- **Backup strategy**: Automated database backups

### Rollback Strategy

- **Manual rollback**: GitHub Actions workflow for emergency rollbacks
- **Automatic rollback**: Failed deployment detection
- **Version tracking**: Image tag and task definition versioning

## 📋 Prerequisites

### Required Tools

- AWS CLI configured with appropriate credentials
- Terraform (version >= 1.6.0)
- Docker and Docker Compose
- Node.js (version 20)
- Git access to the repository

### AWS Permissions

The deployment requires the following AWS permissions:

- ECS: Full access to ECS clusters and services
- ECR: Push/pull access to container registries
- RDS: Database instance management
- S3: Bucket and object management
- CloudFront: Distribution management
- IAM: Role and policy management
- Secrets Manager: Secret access

## 🔧 Local Development Setup

### 1. Environment Configuration

```bash
# Set up environment files
./scripts/setup-env.sh

# Set up local database
./scripts/setup-local-db.sh
```

### 2. Local Testing

```bash
# Test staging environment
./scripts/deploy-local.sh staging

# Test production environment
./scripts/deploy-local.sh production
```

### 3. Development Workflow

```bash
# Start development environment
docker-compose up -d

# Run database migrations
cd server && npx prisma migrate dev

# Start development servers
npm run dev  # Frontend
cd server && npm run dev  # Backend
```

## 🚀 Deployment Process

### Staging Deployment (dev branch)

1. **Push to dev branch**
2. **CI Pipeline**:
   - Lint and test code
   - Security scan with Trivy
   - Build and test containers
3. **Infrastructure**:
   - Terraform plan and apply
   - Update staging infrastructure
4. **Application**:
   - Build and push Docker images
   - Run database migrations
   - Deploy to ECS
   - Health checks and validation

### Production Deployment (main branch)

1. **Merge to main branch**
2. **CI Pipeline** (same as staging)
3. **Infrastructure**:
   - Terraform plan and apply
   - Update production infrastructure
4. **Application**:
   - Build and push Docker images
   - Run database migrations
   - Deploy to ECS with zero downtime
   - Health checks and validation

### Local Development

1. **Local setup**:
   - Docker Compose for local services
   - Local database and Redis
   - Hot reload for development
2. **Development workflow**:
   - Code changes trigger hot reload
   - Local testing and debugging
   - Database migrations and seeding

## 🔍 Monitoring and Health Checks

### Automated Monitoring

The system includes continuous monitoring with:

- **Health checks**: Every 5 minutes
- **Performance monitoring**: Response time tracking
- **Service status**: ECS, RDS, and ALB monitoring
- **Alert notifications**: Failure detection and notifications

### Manual Health Checks

```bash
# Check staging health
curl https://staging-api.renbooks.com/health

# Check production health
curl https://api.renbooks.com/health

# Check ECS service status
aws ecs describe-services --cluster renbooks-staging-api --services renbooks-staging-api
```

## 🔄 Rollback Procedures

### Manual Rollback

1. **GitHub Actions**: Go to Actions → Rollback Deployment
2. **Select environment**: Choose staging or production
3. **Specify version**: Enter image tag or leave empty for previous version
4. **Execute rollback**: Monitor the rollback process

### Emergency Rollback

```bash
# Get current task definition
aws ecs describe-services --cluster renbooks-staging-api --services renbooks-staging-api

# Rollback to previous version
aws ecs update-service --cluster renbooks-staging-api --service renbooks-staging-api --task-definition renbooks-staging-api:previous-revision
```

## 🔐 Security Configuration

### Secrets Management

All sensitive configuration is stored in AWS Secrets Manager:

```bash
# Staging secrets
aws secretsmanager get-secret-value --secret-id renbooks/staging/app

# Production secrets
aws secretsmanager get-secret-value --secret-id renbooks/prod/app
```

### Environment Variables

Required GitHub repository secrets:

- `AWS_ACCESS_KEY_ID`: AWS access key
- `AWS_SECRET_ACCESS_KEY`: AWS secret key
- `AWS_TERRAFORM_ROLE_ARN`: AWS role ARN for OIDC

Required GitHub repository variables:

- `GH_ORG`: GitHub organization name
- `GH_REPO`: GitHub repository name
- `ECR_SERVER_DEV`: ECR server repository for staging
- `ECR_SERVER_PROD`: ECR server repository for production
- `WEB_BUCKET_DEV`: S3 bucket for staging web assets
- `WEB_BUCKET_PROD`: S3 bucket for production web assets
- `CF_DISTRIBUTION_DEV`: CloudFront distribution for staging
- `CF_DISTRIBUTION_PROD`: CloudFront distribution for production
- `ECS_CLUSTER_DEV`: ECS cluster name for staging
- `ECS_CLUSTER_PROD`: ECS cluster name for production
- `ECS_SERVICE_DEV`: ECS service name for staging
- `ECS_SERVICE_PROD`: ECS service name for production

## 🏗️ Infrastructure Components

### Core Infrastructure

- **VPC**: Custom VPC with public and private subnets
- **RDS**: PostgreSQL database with automated backups
- **ECS**: Fargate cluster with auto-scaling
- **ALB**: Application Load Balancer with health checks
- **ECR**: Container registries for server and web images
- **S3 + CloudFront**: Static web hosting with caching
- **IAM**: OIDC provider for GitHub Actions
- **Secrets Manager**: Secure configuration storage

### Resource Naming

All resources follow the naming convention:
- Staging: `renbooks-staging-*`
- Production: `renbooks-prod-*`

### Cost Optimization

- RDS uses t4g.micro instance (cheapest available)
- ECS uses Fargate with minimal CPU/memory
- Auto-scaling configured to scale down to 0 when not in use
- CloudFront caching reduces S3 requests
- Spot instances for non-critical workloads

## 🐛 Troubleshooting

### Common Issues

1. **AWS Credentials**: Ensure AWS CLI is configured correctly
2. **Terraform State**: Check that backend configuration is correct
3. **Docker Build**: Ensure Docker is running and has sufficient resources
4. **ECS Deployment**: Check CloudWatch logs for application errors
5. **Database Connection**: Verify RDS security groups and credentials
6. **Health Check Failures**: Check application logs and dependencies

### Useful Commands

```bash
# Check ECS service status
aws ecs describe-services --cluster renbooks-staging-api --services renbooks-staging-api

# View application logs
aws logs tail /ecs/renbooks-staging-api --follow

# Check ALB health
aws elbv2 describe-target-health --target-group-arn <target-group-arn>

# Test API endpoint
curl http://<alb-dns-name>/health

# Check database status
aws rds describe-db-instances --db-instance-identifier renbooks-staging-pg

# View CloudWatch metrics
aws cloudwatch get-metric-statistics --namespace AWS/ECS --metric-name CPUUtilization
```

### Debugging Local Deployment

```bash
# Check container logs
docker-compose -f docker-compose.dev.yml logs

# Check specific service logs
docker-compose -f docker-compose.dev.yml logs server

# Access container shell
docker-compose -f docker-compose.dev.yml exec server bash

# Check database connection
docker-compose -f docker-compose.dev.yml exec db psql -U renbooks_staging_user -d renbooks_staging_db
```

## 📊 Performance Monitoring

### Key Metrics

- **Response Time**: API response time monitoring
- **CPU/Memory**: ECS task resource utilization
- **Database**: RDS performance insights
- **Network**: ALB request count and latency
- **Errors**: Application error rates and types

### Monitoring Tools

- **CloudWatch**: AWS native monitoring
- **ECS Insights**: Container-level monitoring
- **RDS Performance Insights**: Database performance
- **ALB Access Logs**: Request analysis
- **Custom Health Checks**: Application-specific monitoring

## 🔒 Security Best Practices

### Container Security

- Non-root user execution
- Minimal base images
- Regular security updates
- Vulnerability scanning
- Resource limits

### Network Security

- Private subnets for databases
- Security groups with minimal access
- VPC isolation
- SSL/TLS encryption
- WAF protection (optional)

### Access Control

- IAM roles with least privilege
- OIDC authentication for CI/CD
- Secrets rotation
- Audit logging
- Multi-factor authentication

## 📈 Scaling and Performance

### Auto-scaling Configuration

- **ECS**: CPU and memory-based scaling
- **RDS**: Read replicas for read-heavy workloads
- **ALB**: Request-based scaling
- **CloudFront**: Global content delivery

### Performance Optimization

- **Caching**: Redis for session and data caching
- **CDN**: CloudFront for static assets
- **Compression**: Gzip compression enabled
- **Database**: Connection pooling and query optimization

## 🎯 Deployment Checklist

### Pre-deployment

- [ ] Code reviewed and tested
- [ ] Security scan passed
- [ ] Local testing completed
- [ ] Environment variables configured
- [ ] Secrets updated in AWS Secrets Manager

### Deployment

- [ ] Infrastructure deployment successful
- [ ] Database migrations completed
- [ ] Application deployment successful
- [ ] Health checks passed
- [ ] Performance tests passed

### Post-deployment

- [ ] Monitoring alerts configured
- [ ] Backup strategy verified
- [ ] Rollback procedures tested
- [ ] Documentation updated
- [ ] Team notified of deployment

## 📞 Support and Maintenance

### Regular Maintenance

- **Security updates**: Monthly security patches
- **Backup verification**: Weekly backup testing
- **Performance review**: Monthly performance analysis
- **Cost optimization**: Quarterly cost review
- **Documentation updates**: Continuous documentation maintenance

### Emergency Procedures

1. **Service outage**: Check health checks and logs
2. **Security incident**: Immediate rollback and investigation
3. **Performance issues**: Scale resources and investigate
4. **Data loss**: Restore from backup and investigate

For additional support, refer to the troubleshooting section or contact the DevOps team.
