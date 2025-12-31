# Quick GitHub Secrets Setup for ap-south-1 Region

## 🚨 Current Issue
You're getting AWS credentials errors in GitHub Actions. This guide will fix that.

## 📋 Required GitHub Secrets

Go to your GitHub repository → **Settings** → **Secrets and variables** → **Actions** → **Secrets** tab.

### AWS Authentication Secrets
```
AWS_ACCESS_KEY_ID=<your-aws-access-key-id>
AWS_SECRET_ACCESS_KEY=<your-aws-secret-access-key>
AWS_TERRAFORM_ROLE_ARN=arn:aws:iam::489407728240:role/github-actions-role
```

### Database Secrets (Production Only)
```
DB_USERNAME=<extract from AWS Secrets Manager>
DB_PASSWORD=<extract from AWS Secrets Manager>
```

## 📋 Required GitHub Variables

Go to your GitHub repository → **Settings** → **Secrets and variables** → **Actions** → **Variables** tab.

### Global Variables
```
GH_ORG=admin-renaissa
GH_REPO=RenBooks
```

### Staging Environment (dev branch)
```
ECR_SERVER_DEV=489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-staging-server
WEB_BUCKET_DEV=renbooks-staging-web
CF_DISTRIBUTION_DEV=E3OIRE5I34TTH0
ECS_CLUSTER_DEV=renbooks-staging-api
ECS_SERVICE_DEV=renbooks-staging-api
RECEIPTS_BUCKET_DEV=renbooks-staging-receipts
SERVER_IMAGE_DEV=489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-staging-server:latest
```

### Production Environment (main branch)
```
ECR_SERVER_PROD=489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-prod-server
WEB_BUCKET_PROD=renbooks-prod-web
CF_DISTRIBUTION_PROD=E3OIRE5I34TTH0
ECS_CLUSTER_PROD=renbooks-prod-api
ECS_SERVICE_PROD=renbooks-prod-api
RECEIPTS_BUCKET_PROD=renbooks-prod-receipts
SERVER_IMAGE_PROD=489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-prod-server:latest
```

## 🔐 How to Get AWS Access Keys

1. **Go to AWS IAM Console**
2. **Create a new IAM user** (e.g., `github-actions-user`)
3. **Attach these policies**:
   - `AmazonECR-FullAccess`
   - `AmazonS3FullAccess`
   - `AmazonECS-FullAccess`
   - `CloudFrontFullAccess`
   - `SecretsManagerReadWrite`
4. **Create access keys**:
   - Select the user → Security credentials tab
   - Create access key
   - Copy Access Key ID and Secret Access Key
5. **Add to GitHub Secrets**:
   ```
   AWS_ACCESS_KEY_ID=<access-key-id>
   AWS_SECRET_ACCESS_KEY=<secret-access-key>
   ```

## 🧪 Test the Setup

1. **Test Staging**:
   ```bash
   git checkout dev
   git commit --allow-empty -m "test: staging deployment"
   git push origin dev
   ```

2. **Test Production**:
   ```bash
   git checkout main
   git commit --allow-empty -m "test: production deployment"
   git push origin main
   ```

3. **Monitor**:
   - Go to repository → Actions tab
   - Watch workflow execution
   - Check for any remaining errors

## ✅ Checklist

- [ ] Add AWS_ACCESS_KEY_ID secret
- [ ] Add AWS_SECRET_ACCESS_KEY secret
- [ ] Add AWS_TERRAFORM_ROLE_ARN secret
- [ ] Add all GitHub variables (staging + production)
- [ ] Test staging deployment
- [ ] Test production deployment

Once completed, your GitHub Actions should run without credential errors!
