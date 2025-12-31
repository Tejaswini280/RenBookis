# GitHub Secrets Setup Guide

## Required Secrets for Staging Deployment

You need to add these secrets to your GitHub repository:

### 1. Go to GitHub Repository Settings
- Navigate to your repository on GitHub
- Click on **Settings** tab
- Click on **Secrets and variables** → **Actions**

### 2. Add the following secrets:

#### **STAGING_DATABASE_URL**
```
postgresql://your_username:your_password@your_db_host:5432/your_database_name
```
- Replace with your actual staging database connection string
- Example: `postgresql://renbooks_user:password123@staging-db.region.rds.amazonaws.com:5432/renbooks_staging`

#### **AWS_TERRAFORM_ROLE_ARN** (if using IAM roles)
```
arn:aws:iam::YOUR_ACCOUNT_ID:role/YOUR_TERRAFORM_ROLE
```

#### **AWS_ACCESS_KEY_ID** (if using access keys)
```
AKIAIOSFODNN7EXAMPLE
```

#### **AWS_SECRET_ACCESS_KEY** (if using access keys)
```
wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
```

### 3. Add the following variables:

#### **ECR_SERVER_DEV**
```
YOUR_ACCOUNT_ID.dkr.ecr.ap-south-1.amazonaws.com/renbooks-server-dev
```

#### **WEB_BUCKET_DEV**
```
renbooks-web-dev
```

#### **ECS_CLUSTER_DEV**
```
renbooks-staging
```

#### **ECS_SERVICE_DEV**
```
renbooks-api-staging
```

### 4. How to find these values:

#### **Database URL:**
- If using AWS RDS: Check your RDS console for the endpoint
- If using local database: Use your local PostgreSQL connection string

#### **AWS Account ID:**
```bash
aws sts get-caller-identity --query Account --output text
```

#### **ECR Repository:**
- Check AWS ECR console for your repository URI
- Format: `ACCOUNT_ID.dkr.ecr.REGION.amazonaws.com/REPOSITORY_NAME`

#### **S3 Bucket:**
- Check AWS S3 console for your web hosting bucket name

#### **ECS Cluster/Service:**
- Check AWS ECS console for your cluster and service names

## After Setup

Once you've added these secrets and variables:

1. **Push to dev branch** to trigger the deployment
2. **Monitor the GitHub Actions** to see if the deployment succeeds
3. **Check the logs** if there are any issues

## Troubleshooting

### Common Issues:

1. **"Credentials could not be loaded"**
   - Make sure AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY are set correctly
   - Or ensure AWS_TERRAFORM_ROLE_ARN is configured properly

2. **"Database connection failed"**
   - Verify STAGING_DATABASE_URL is correct
   - Check if the database is accessible from your ECS tasks

3. **"ECR repository not found"**
   - Verify ECR_SERVER_DEV variable is set correctly
   - Ensure the ECR repository exists in your AWS account

4. **"S3 bucket not found"**
   - Verify WEB_BUCKET_DEV variable is set correctly
   - Ensure the S3 bucket exists and is accessible
