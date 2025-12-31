# GitHub Configuration Fix for AWS Credentials

## 🔍 **Root Cause Analysis**

The credential errors are happening because the workflow needs **both** GitHub Secrets AND GitHub Variables configured properly.

### **What's Missing:**

#### 1. **GitHub Secrets** (for AWS credentials)
These should be configured in: `Settings → Secrets and variables → Actions → Secrets`

```
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_TERRAFORM_ROLE_ARN=arn:aws:iam::489407728240:role/github-actions-role
STAGING_DATABASE_URL=your_database_url
```

#### 2. **GitHub Variables** (for resource names)
These should be configured in: `Settings → Secrets and variables → Actions → Variables`

```
ECR_SERVER_DEV=489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-staging-server
ECR_SERVER_PROD=489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-prod-server
WEB_BUCKET_DEV=renbooks-staging-web
WEB_BUCKET_PROD=renbooks-prod-web
CF_DISTRIBUTION_DEV=your_cloudfront_distribution_id
CF_DISTRIBUTION_PROD=your_cloudfront_distribution_id
ECS_CLUSTER_DEV=renbooks-staging-cluster
ECS_CLUSTER_PROD=renbooks-prod-cluster
ECS_SERVICE_DEV=renbooks-staging-api
ECS_SERVICE_PROD=renbooks-prod-api
```

## 🛠️ **How to Fix**

### **Step 1: Check Current Configuration**
1. Go to your GitHub repository
2. Navigate to `Settings → Secrets and variables → Actions`
3. Check both **Secrets** and **Variables** tabs

### **Step 2: Add Missing Variables**
The workflow is failing because it can't find these variables:
- `ECR_SERVER_DEV`
- `ECS_CLUSTER_DEV`
- `ECS_SERVICE_DEV`
- `WEB_BUCKET_DEV`
- `CF_DISTRIBUTION_DEV`

### **Step 3: Verify AWS Credentials**
Ensure these secrets are properly configured:
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_TERRAFORM_ROLE_ARN`

## 🔧 **Quick Fix Steps**

### **Option 1: Add Variables via GitHub UI**
1. Go to: `https://github.com/admin-renaissa/RenBooks/settings/secrets/actions`
2. Click on **Variables** tab
3. Add each missing variable with the correct values

### **Option 2: Use Script to Set Variables**
```bash
# You can use the GitHub CLI to set variables
gh variable set ECR_SERVER_DEV --body "489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-staging-server"
gh variable set ECS_CLUSTER_DEV --body "renbooks-staging-cluster"
gh variable set ECS_SERVICE_DEV --body "renbooks-staging-api"
# ... etc for all missing variables
```

## 📋 **Required Variables Checklist**

### **For Staging (dev branch):**
- [ ] `ECR_SERVER_DEV`
- [ ] `ECS_CLUSTER_DEV`
- [ ] `ECS_SERVICE_DEV`
- [ ] `WEB_BUCKET_DEV`
- [ ] `CF_DISTRIBUTION_DEV`

### **For Production (main branch):**
- [ ] `ECR_SERVER_PROD`
- [ ] `ECS_CLUSTER_PROD`
- [ ] `ECS_SERVICE_PROD`
- [ ] `WEB_BUCKET_PROD`
- [ ] `CF_DISTRIBUTION_PROD`

## 🎯 **Expected Result**

Once these variables are configured:
- ✅ No more "Credentials could not be loaded" errors
- ✅ Full AWS deployment will work
- ✅ ECR image push will succeed
- ✅ ECS service updates will work
- ✅ Health checks will run

## 🚨 **Why This Happened**

The workflow was designed to handle missing credentials gracefully, but it still needs the resource names (variables) to know where to deploy. Without these variables, the workflow can't determine:
- Which ECR repository to use
- Which ECS cluster/service to update
- Which S3 bucket to sync to

This is why you're getting credential errors even though you have AWS credentials configured.
