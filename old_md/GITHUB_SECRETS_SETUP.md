# GitHub Secrets and Variables Setup Guide

This guide will help you set up the required GitHub secrets and variables for your RenBooks deployment pipeline.

## 🚨 Current Issue

You're getting AWS credentials errors in your GitHub Actions workflows:
```
Credentials could not be loaded, please check your action inputs: Could not load credentials from any providers
```

This happens because the required GitHub secrets are not configured.

## 📋 Required Setup

### Step 1: Extract Current AWS Resource Values

Run the provided script to extract your current AWS resource values:

```bash
# Extract all resources (staging + production)
./scripts/get-github-secrets.sh

# Or extract specific environment
./scripts/get-github-secrets.sh --staging
./scripts/get-github-secrets.sh --production
```

### Step 2: Configure GitHub Secrets

Go to your GitHub repository → **Settings** → **Secrets and variables** → **Actions** → **Secrets** tab.

Add these secrets:

#### AWS Authentication Secrets
```
AWS_ACCESS_KEY_ID=<your-aws-access-key-id>
AWS_SECRET_ACCESS_KEY=<your-aws-secret-access-key>
AWS_TERRAFORM_ROLE_ARN=<your-oidc-role-arn>
```

#### Database Secrets (Production Only)
```
DB_USERNAME=<production-database-username>
DB_PASSWORD=<production-database-password>
```

### Step 3: Configure GitHub Variables

Go to your GitHub repository → **Settings** → **Secrets and variables** → **Actions** → **Variables** tab.

Add these variables:

#### Global Variables
```
GH_ORG=admin-renaissa
GH_REPO=RenBooks
```

#### Staging Environment (dev branch)
```
ECR_SERVER_DEV=489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-staging-server
WEB_BUCKET_DEV=renbooks-staging-web
CF_DISTRIBUTION_DEV=<your-staging-cloudfront-distribution-id>
ECS_CLUSTER_DEV=renbooks-staging-api
ECS_SERVICE_DEV=renbooks-staging-api
RECEIPTS_BUCKET_DEV=renbooks-staging-receipts
SERVER_IMAGE_DEV=489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-staging-server:latest
```

#### Production Environment (main branch)
```
ECR_SERVER_PROD=489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-prod-server
WEB_BUCKET_PROD=renbooks-prod-web
CF_DISTRIBUTION_PROD=<your-production-cloudfront-distribution-id>
ECS_CLUSTER_PROD=renbooks-prod-api
ECS_SERVICE_PROD=renbooks-prod-api
RECEIPTS_BUCKET_PROD=renbooks-prod-receipts
SERVER_IMAGE_PROD=489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-prod-server:latest
```

## 🔐 AWS Credentials Setup

### Option 1: Access Key Authentication (Simpler)

1. **Create IAM User**:
   - Go to AWS IAM Console
   - Create a new user (e.g., `github-actions-user`)
   - Attach the following policies:
     - `AmazonECR-FullAccess`
     - `AmazonS3FullAccess`
     - `AmazonECS-FullAccess`
     - `CloudFrontFullAccess`
     - `SecretsManagerReadWrite`

2. **Create Access Keys**:
   - Select the user
   - Go to "Security credentials" tab
   - Create access key
   - Copy the Access Key ID and Secret Access Key

3. **Add to GitHub Secrets**:
   ```
   AWS_ACCESS_KEY_ID=<access-key-id>
   AWS_SECRET_ACCESS_KEY=<secret-access-key>
   ```

### Option 2: OIDC Role Authentication (More Secure)

1. **Create OIDC Provider**:
   ```bash
   aws iam create-open-id-connect-provider \
     --url https://token.actions.githubusercontent.com \
     --client-id-list sts.amazonaws.com \
     --thumbprint-list 6938fd4d98bab03faadb97b34396831e3780aea1
   ```

2. **Create IAM Role**:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Principal": {
           "Federated": "arn:aws:iam::YOUR_ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com"
         },
         "Action": "sts:AssumeRoleWithWebIdentity",
         "Condition": {
           "StringEquals": {
             "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
           },
           "StringLike": {
             "token.actions.githubusercontent.com:sub": "repo:admin-renaissa/RenBooks:*"
           }
         }
       }
     ]
   }
   ```

3. **Attach Policies** to the role (same as above)

4. **Add to GitHub Secrets**:
   ```
   AWS_TERRAFORM_ROLE_ARN=arn:aws:iam::YOUR_ACCOUNT_ID:role/github-actions-role
   ```

## 🔍 How to Find Missing Values

### CloudFront Distribution IDs
```bash
aws cloudfront list-distributions --query 'DistributionList.Items[].{Id:Id,Comment:Comment}' --output table
```

### ECS Cluster and Service Names
```bash
# List clusters
aws ecs list-clusters

# List services in a cluster
aws ecs list-services --cluster <cluster-name>
```

### S3 Bucket Names
```bash
aws s3api list-buckets --query 'Buckets[?contains(Name, `renbooks`)].Name' --output table
```

### ECR Repository URIs
```bash
aws ecr describe-repositories --query 'repositories[].repositoryUri' --output table
```

## 🧪 Testing the Setup

1. **Test Staging Deployment**:
   ```bash
   git checkout dev
   git commit --allow-empty -m "test: staging deployment"
   git push origin dev
   ```

2. **Test Production Deployment**:
   ```bash
   git checkout main
   git commit --allow-empty -m "test: production deployment"
   git push origin main
   ```

3. **Monitor GitHub Actions**:
   - Go to your repository → Actions tab
   - Watch the workflow execution
   - Check for any remaining errors

## 🚨 Troubleshooting

### Common Issues

1. **"Credentials could not be loaded"**:
   - Verify all secrets are set correctly
   - Check for typos in secret names
   - Ensure AWS credentials have proper permissions

2. **"Access Denied" errors**:
   - Verify IAM policies are attached correctly
   - Check if resources exist in the specified region
   - Ensure account has sufficient permissions

3. **"Resource not found" errors**:
   - Run the extraction script to get correct resource names
   - Verify resources exist in your AWS account
   - Check if you're using the correct AWS region

### Debug Commands

```bash
# Test AWS credentials
aws sts get-caller-identity

# Test ECR access
aws ecr describe-repositories

# Test S3 access
aws s3 ls

# Test ECS access
aws ecs list-clusters
```

## 📚 Additional Resources

- [GitHub Actions Secrets Documentation](https://docs.github.com/en/actions/security-guides/encrypted-secrets)
- [AWS IAM Best Practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)
- [GitHub Actions OIDC Setup](https://docs.github.com/en/actions/deployment/security-hardening-your-deployments/configuring-openid-connect-in-amazon-web-services)

## ✅ Checklist

- [ ] Run `./scripts/get-github-secrets.sh` to extract current values
- [ ] Add AWS authentication secrets
- [ ] Add database secrets (production)
- [ ] Add GitHub variables for staging environment
- [ ] Add GitHub variables for production environment
- [ ] Test staging deployment
- [ ] Test production deployment
- [ ] Verify all workflows complete successfully

Once you've completed this setup, your GitHub Actions workflows should run without credential errors!
