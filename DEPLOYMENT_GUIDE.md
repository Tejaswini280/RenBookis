# 🚀 **RENBOOKS DEPLOYMENT GUIDE**

This guide covers the complete deployment system for RenBooks, including local development, staging, and production environments.

## 📋 **Table of Contents**

1. [Quick Start](#quick-start)
2. [Deployment Scripts Overview](#deployment-scripts-overview)
3. [Environment Setup](#environment-setup)
4. [Local Development](#local-development)
5. [Staging Deployment](#staging-deployment)
6. [Production Deployment](#production-deployment)
7. [Cleanup Operations](#cleanup-operations)
8. [Troubleshooting](#troubleshooting)
9. [CI/CD Pipeline](#cicd-pipeline)

---

## 🚀 **Quick Start**

### **Fresh Installation (Recommended)**
```bash
# Complete fresh installation - cleans everything and sets up all environments
./scripts/fresh-deploy.sh

# Or step by step:
./scripts/cleanup-all.sh --force                    # Clean everything
./scripts/deploy-local.sh --cleanup                 # Setup local environment
./scripts/deploy-staging.sh                        # Deploy to staging
./scripts/deploy-prod.sh                           # Deploy to production
```

### **Local Development Only**
```bash
./scripts/deploy-local.sh --cleanup
```

### **Staging Deployment Only**
```bash
./scripts/deploy-staging.sh
```

---

## 📜 **Deployment Scripts Overview**

### **Master Scripts**

| Script | Purpose | Usage |
|--------|---------|-------|
| `fresh-deploy.sh` | Complete fresh deployment | `./scripts/fresh-deploy.sh [options]` |
| `cleanup-all.sh` | Comprehensive cleanup | `./scripts/cleanup-all.sh [options]` |

### **Environment-Specific Scripts**

| Script | Purpose | Usage |
|--------|---------|-------|
| `deploy-local.sh` | Local development setup | `./scripts/deploy-local.sh [options]` |
| `deploy-staging.sh` | Staging deployment | `./scripts/deploy-staging.sh [options]` |
| `deploy-prod.sh` | Production deployment | `./scripts/deploy-prod.sh [options]` |

### **Legacy Scripts (Still Available)**

| Script | Purpose | Usage |
|--------|---------|-------|
| `deploy-dev.sh` | AWS dev environment | `./scripts/deploy-dev.sh [options]` |
| `cleanup-dev.sh` | Dev environment cleanup | `./scripts/cleanup-dev.sh [options]` |
| `cleanup-prod.sh` | Production cleanup | `./scripts/cleanup-prod.sh [options]` |

---

## 🔧 **Environment Setup**

### **Prerequisites**

1. **Required Tools**
   ```bash
   # Install required tools
   brew install git docker docker-compose node npm awscli terraform jq
   ```

2. **AWS Configuration**
   ```bash
   # Configure AWS credentials
   aws configure --profile renaissa-dev
   ```

3. **AWS CodeCommit Setup** (Optional but recommended)
   ```bash
   # Configure AWS credentials for CodeCommit
   aws configure --profile renaissa-dev

   # Clone repository from CodeCommit
   git clone https://git-codecommit.ap-south-1.amazonaws.com/v1/repos/RenBooks
   ```

### **Environment Variables**

The scripts use the following environment variables:

| Variable | Purpose | Default |
|----------|---------|---------|
| `AWS_PROFILE` | AWS credentials profile | `renaissa-dev` |
| `AWS_REGION` | AWS region | `ap-south-1` |
| `GITHUB_TOKEN` | GitHub API token | Not set |

---

## 🏠 **Local Development**

### **Quick Setup**
```bash
# Complete local setup with cleanup
./scripts/deploy-local.sh --cleanup

# Setup without cleanup
./scripts/deploy-local.sh

# Setup without tests
./scripts/deploy-local.sh --skip-tests
```

### **What It Does**
1. ✅ Checks prerequisites (Docker, Node.js, etc.)
2. 🧹 Cleans existing local resources (if `--cleanup`)
3. 📦 Installs dependencies (frontend + backend)
4. ⚙️ Sets up environment files
5. 🐳 Starts Docker services (PostgreSQL, Redis, Server, Web)
6. 🗄️ Runs database migrations and seeding
7. 🧪 Tests the environment
8. 📊 Shows status and access URLs

### **Access URLs**
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:4000
- **Database**: localhost:5432
- **Redis**: localhost:6380

### **Useful Commands**
```bash
# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Stop services
docker-compose -f docker-compose.dev.yml down

# Restart services
docker-compose -f docker-compose.dev.yml restart

# Access database
docker exec -it renbooks-db-1 psql -U renbooks_dev_user -d renbooks_dev_db
```

---

## 🚀 **Staging Deployment**

### **Quick Deployment**
```bash
# Deploy to staging (commits and pushes changes)
./scripts/deploy-staging.sh

# Deploy without committing changes
./scripts/deploy-staging.sh --skip-commit

# Deploy with custom timeout
./scripts/deploy-staging.sh --timeout=45
```

### **What It Does**
1. ✅ Checks prerequisites and git status
2. 📝 Commits and pushes changes to dev branch
3. 🔄 Triggers AWS CodePipeline CI/CD pipeline
4. 👀 Monitors deployment progress
5. ✅ Validates deployment success
6. 📊 Shows deployment information

### **Deployment Flow**
```
Local Changes → Dev Branch → AWS CodePipeline → AWS Staging
```

### **Monitoring**
- **AWS CodePipeline**: https://console.aws.amazon.com/codepipeline/home
- **AWS CodeBuild**: https://console.aws.amazon.com/codebuild/home
- **AWS Console**: ECS, ALB, CloudWatch Logs
- **Health Check**: `http://<alb-dns>/api/health`

---

## 🏭 **Production Deployment**

### **Quick Deployment**
```bash
# Deploy to production (with safety confirmations)
./scripts/deploy-prod.sh

# Deploy without confirmations (use with caution)
./scripts/deploy-prod.sh --skip-confirmation

# Deploy with custom timeout
./scripts/deploy-prod.sh --timeout=60
```

### **Safety Features**
- ⚠️ Multiple confirmation prompts
- 🔍 Staging environment health check
- 📋 Dev branch status verification
- 🔄 Automatic merge conflict detection
- 🧪 Post-deployment validation

### **What It Does**
1. ✅ Checks prerequisites and git status
2. ⚠️ Confirms production deployment
3. 🔍 Verifies staging environment health
4. 📋 Checks dev branch status
5. 🔄 Merges dev to main branch
6. 🚀 Triggers AWS CodePipeline production pipeline
7. 👀 Monitors deployment progress
8. ✅ Validates deployment success
9. 📊 Shows production information

### **Deployment Flow**
```
Dev Branch → Main Branch → AWS CodePipeline → AWS Production
```

---

## 🧹 **Cleanup Operations**

### **Complete Cleanup**
```bash
# Clean everything (local + AWS)
./scripts/cleanup-all.sh

# Clean with git cleanup
./scripts/cleanup-all.sh --git-cleanup

# Force cleanup without confirmations
./scripts/cleanup-all.sh --force
```

### **Environment-Specific Cleanup**
```bash
# Clean local only
./scripts/cleanup-all.sh --environment=local

# Clean staging only
./scripts/cleanup-all.sh --environment=staging

# Clean production only
./scripts/cleanup-all.sh --environment=prod
```

### **What It Cleans**
- 🐳 Docker containers, images, volumes
- 📁 Local build artifacts and dependencies
- ☁️ AWS infrastructure (ECS, ALB, RDS, S3, etc.)
- 🔐 AWS secrets and ECR repositories
- 📝 Git repository (optional)

---

## 🔧 **Troubleshooting**

### **Common Issues**

#### **1. Docker Issues**
```bash
# Reset Docker
docker system prune -a --volumes
docker-compose -f docker-compose.dev.yml down -v
```

#### **2. Database Connection Issues**
```bash
# Check database status
docker exec renbooks-db-1 pg_isready -U renbooks_dev_user -d renbooks_dev_db

# Reset database
docker-compose -f docker-compose.dev.yml down -v
./scripts/deploy-local.sh --cleanup
```

#### **3. AWS Credentials Issues**
```bash
# Check AWS credentials
aws sts get-caller-identity --profile renaissa-dev

# Reconfigure AWS
aws configure --profile renaissa-dev
```

#### **4. AWS CodePipeline Issues**
```bash
# Check pipeline status
aws codepipeline get-pipeline-state --name renbooks-staging-pipeline

# Check build status
aws codebuild list-builds-for-project --project-name renbooks-staging-build

# Get build logs
aws codebuild batch-get-builds --ids <build-id>

# Manual pipeline execution
aws codepipeline start-pipeline-execution --name renbooks-staging-pipeline
```

#### **5. Terraform Issues**
```bash
# Reset Terraform state
cd infra/envs/dev
terraform init -backend-config=backend.conf -upgrade
terraform destroy -auto-approve
```

### **Log Locations**

| Environment | Log Location |
|-------------|--------------|
| Local | `docker-compose -f docker-compose.dev.yml logs` |
| Staging | `aws logs tail /aws/ecs/renbooks-staging --follow` |
| Production | `aws logs tail /aws/ecs/renbooks-prod --follow` |

---

## 🔄 **CI/CD Pipeline**

### **AWS CodePipeline Workflows**

| Pipeline | Trigger | Purpose |
|----------|---------|---------|
| `renbooks-staging-pipeline` | Push to dev branch | Lint, test, build, deploy to staging |
| `renbooks-prod-pipeline` | Push to main branch | Lint, test, build, deploy to production |
| `infrastructure-pipeline` | Manual/Scheduled | Terraform infrastructure updates |

### **Deployment Pipeline**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Local Dev     │    │    Staging      │    │   Production    │
│                 │    │                 │    │                 │
│ • Docker        │───▶│ • AWS CodePipeline│───▶│ • AWS CodePipeline│
│ • Local DB      │    │ • AWS ECS       │    │ • AWS ECS       │
│ • Hot Reload    │    │ • RDS           │    │ • RDS           │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### **Branch Strategy**

- **`dev`** → Staging deployment branch
- **`main`** → Production deployment branch
- **`feature/*`** → Feature branches

### **AWS Services Used**

| Service | Purpose | Environment |
|---------|---------|-------------|
| CodeCommit | Source control | All |
| CodeBuild | Build & test | All |
| CodePipeline | Orchestration | Staging/Prod |
| ECR | Container registry | All |
| ECS | Container orchestration | Staging/Prod |
| RDS | Database | Staging/Prod |
| S3 | Static assets | All |
| CloudFront | CDN | All |

### **Environment Variables**

| Environment | Database | Secrets | Domain |
|-------------|----------|---------|--------|
| Local | `renbooks_dev_db` | Local files | `localhost` |
| Staging | `renbooks_staging_db` | AWS Secrets Manager | AWS ALB |
| Production | `renbooks_prod_db` | AWS Secrets Manager | AWS ALB |

---

## 📊 **Monitoring & Health Checks**

### **Health Check Endpoints**

| Environment | Health Check URL |
|-------------|------------------|
| Local | `http://localhost:4000/api/health` |
| Staging | `http://<staging-alb>/api/health` |
| Production | `http://<prod-alb>/api/health` |

### **Monitoring Commands**

```bash
# Check ECS service status
aws ecs describe-services --cluster renbooks-staging --services renbooks-staging-api

# Check ALB target health
aws elbv2 describe-target-health --target-group-arn <target-group-arn>

# View CloudWatch logs
aws logs tail /aws/ecs/renbooks-staging --follow

# Check RDS status
aws rds describe-db-instances --db-instance-identifier renbooks-staging-pg
```

---

## 🔐 **Security & Credentials**

### **Credential Management**

- **Local**: Environment files (`.env`)
- **Staging**: AWS Secrets Manager (`renbooks/staging/app`)
- **Production**: AWS Secrets Manager (`renbooks/prod/app`)

### **Database Credentials**

| Environment | Database | User | Password |
|-------------|----------|------|----------|
| Local | `renbooks_dev_db` | `renbooks_dev_user` | `renbooks@@54321` |
| Staging | `renbooks_staging_db` | `renbooks_staging_user` | AWS Secrets |
| Production | `renbooks_prod_db` | `renbooks_prod_user` | AWS Secrets |

### **SSL Configuration**

- **Local**: Disabled
- **Staging**: Required
- **Production**: Required

---

## 📞 **Support & Contact**

For deployment issues:

1. **Check logs**: Use the monitoring commands above
2. **Verify credentials**: Ensure AWS credentials are valid
3. **Review CI/CD**: Check AWS CodePipeline and CodeBuild for failures
4. **Clean and retry**: Use cleanup scripts and redeploy

### **Useful Resources**

- **AWS CodeCommit Repository**: https://console.aws.amazon.com/codecommit/home
- **AWS CodePipeline**: https://console.aws.amazon.com/codepipeline/home
- **AWS CodeBuild**: https://console.aws.amazon.com/codebuild/home
- **AWS Console**: https://console.aws.amazon.com/
- **Documentation**: See `CREDENTIAL_AUDIT_REPORT.md` for credential details

---

## 🎯 **Best Practices**

1. **Always test in staging first**
2. **Use the cleanup scripts before major changes**
3. **Monitor deployments with the provided commands**
4. **Keep credentials secure and up to date**
5. **Use the fresh deployment script for clean installations**
6. **Check prerequisites before deployment**
7. **Monitor GitHub Actions for CI/CD status**

---

*Last updated: $(date)*
