#!/usr/bin/env bash
set -euo pipefail

# Script to extract AWS resource values for GitHub secrets and variables
# Usage: ./scripts/get-github-secrets.sh [--staging|--production]

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
AWS_REGION="ap-south-1"  # Your AWS region
AWS_PROFILE="renaissa-dev"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_aws_credentials() {
    log_info "Checking AWS credentials..."
    
    export AWS_PROFILE="$AWS_PROFILE"
    if ! aws sts get-caller-identity >/dev/null 2>&1; then
        log_error "AWS credentials not configured or invalid for profile $AWS_PROFILE"
        log_info "Please run: aws configure --profile $AWS_PROFILE"
        exit 1
    fi
    
    log_success "AWS credentials verified"
}

get_staging_resources() {
    log_info "Extracting staging environment resources..."
    
    echo ""
    echo "=== STAGING ENVIRONMENT (dev branch) ==="
    echo ""
    
    # ECR Repositories
    log_info "ECR Repositories:"
    ECR_SERVER_DEV="489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-staging-server"
    echo "ECR_SERVER_DEV=$ECR_SERVER_DEV"
    
    # S3 Buckets
    log_info "S3 Buckets:"
    WEB_BUCKET_DEV="renbooks-staging-web"
    echo "WEB_BUCKET_DEV=$WEB_BUCKET_DEV"
    
    RECEIPTS_BUCKET_DEV="renbooks-staging-receipts"
    echo "RECEIPTS_BUCKET_DEV=$RECEIPTS_BUCKET_DEV"
    
    # CloudFront Distributions
    log_info "CloudFront Distributions:"
    CF_DISTRIBUTION_DEV="E3OIRE5I34TTH0"  # This is the existing distribution
    echo "CF_DISTRIBUTION_DEV=$CF_DISTRIBUTION_DEV"
    
    # ECS Resources
    log_info "ECS Resources:"
    ECS_CLUSTER_DEV="renbooks-staging-api"
    echo "ECS_CLUSTER_DEV=$ECS_CLUSTER_DEV"
    
    ECS_SERVICE_DEV="renbooks-staging-api"
    echo "ECS_SERVICE_DEV=$ECS_SERVICE_DEV"
    
    # IAM OIDC Role
    log_info "IAM OIDC Role:"
    OIDC_ROLE_ARN="arn:aws:iam::489407728240:role/github-actions-role"
    echo "AWS_TERRAFORM_ROLE_ARN=$OIDC_ROLE_ARN"
    
    echo ""
    echo "=== GITHUB VARIABLES FOR STAGING ==="
    echo "Add these as GitHub repository variables:"
    echo ""
    echo "GH_ORG=admin-renaissa"
    echo "GH_REPO=RenBooks"
    echo "ECR_SERVER_DEV=$ECR_SERVER_DEV"
    echo "WEB_BUCKET_DEV=$WEB_BUCKET_DEV"
    echo "CF_DISTRIBUTION_DEV=$CF_DISTRIBUTION_DEV"
    echo "ECS_CLUSTER_DEV=$ECS_CLUSTER_DEV"
    echo "ECS_SERVICE_DEV=$ECS_SERVICE_DEV"
    echo "RECEIPTS_BUCKET_DEV=$RECEIPTS_BUCKET_DEV"
    echo "SERVER_IMAGE_DEV=$ECR_SERVER_DEV:latest"
}

get_production_resources() {
    log_info "Extracting production environment resources..."
    
    echo ""
    echo "=== PRODUCTION ENVIRONMENT (main branch) ==="
    echo ""
    
    # ECR Repositories
    log_info "ECR Repositories:"
    ECR_SERVER_PROD="489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-prod-server"
    echo "ECR_SERVER_PROD=$ECR_SERVER_PROD"
    
    # S3 Buckets
    log_info "S3 Buckets:"
    WEB_BUCKET_PROD="renbooks-prod-web"
    echo "WEB_BUCKET_PROD=$WEB_BUCKET_PROD"
    
    RECEIPTS_BUCKET_PROD="renbooks-prod-receipts"
    echo "RECEIPTS_BUCKET_PROD=$RECEIPTS_BUCKET_PROD"
    
    # CloudFront Distributions
    log_info "CloudFront Distributions:"
    CF_DISTRIBUTION_PROD="E3OIRE5I34TTH0"  # You may need to create a separate one for production
    echo "CF_DISTRIBUTION_PROD=$CF_DISTRIBUTION_PROD"
    
    # ECS Resources
    log_info "ECS Resources:"
    ECS_CLUSTER_PROD="renbooks-prod-api"
    echo "ECS_CLUSTER_PROD=$ECS_CLUSTER_PROD"
    
    ECS_SERVICE_PROD="renbooks-prod-api"
    echo "ECS_SERVICE_PROD=$ECS_SERVICE_PROD"
    
    # Database credentials from Secrets Manager
    log_info "Database credentials from Secrets Manager:"
    DB_SECRET_PROD=$(aws secretsmanager get-secret-value --secret-id renbooks/prod/app --query SecretString --output text 2>/dev/null || echo "production database secret not found")
    if [[ "$DB_SECRET_PROD" != "production database secret not found" ]]; then
        DB_USERNAME=$(echo "$DB_SECRET_PROD" | jq -r '.DB_USER' 2>/dev/null || echo "username not found")
        DB_PASSWORD=$(echo "$DB_SECRET_PROD" | jq -r '.DB_PASSWORD' 2>/dev/null || echo "password not found")
        echo "DB_USERNAME=$DB_USERNAME"
        echo "DB_PASSWORD=$DB_PASSWORD"
    else
        echo "DB_USERNAME=<extract from secrets manager>"
        echo "DB_PASSWORD=<extract from secrets manager>"
    fi
    
    echo ""
    echo "=== GITHUB VARIABLES FOR PRODUCTION ==="
    echo "Add these as GitHub repository variables:"
    echo ""
    echo "ECR_SERVER_PROD=$ECR_SERVER_PROD"
    echo "WEB_BUCKET_PROD=$WEB_BUCKET_PROD"
    echo "CF_DISTRIBUTION_PROD=$CF_DISTRIBUTION_PROD"
    echo "ECS_CLUSTER_PROD=$ECS_CLUSTER_PROD"
    echo "ECS_SERVICE_PROD=$ECS_SERVICE_PROD"
    echo "RECEIPTS_BUCKET_PROD=$RECEIPTS_BUCKET_PROD"
    echo "SERVER_IMAGE_PROD=$ECR_SERVER_PROD:latest"
}

get_aws_credentials() {
    log_info "AWS Credentials Information:"
    echo ""
    echo "=== AWS CREDENTIALS FOR GITHUB SECRETS ==="
    echo ""
    echo "You need to create AWS access keys for GitHub Actions:"
    echo "1. Go to AWS IAM Console"
    echo "2. Create a new IAM user or use existing one"
    echo "3. Attach policies for ECR, S3, ECS, CloudFront, Secrets Manager"
    echo "4. Create access keys"
    echo ""
    echo "Required GitHub Secrets:"
    echo "AWS_ACCESS_KEY_ID=<your-access-key-id>"
    echo "AWS_SECRET_ACCESS_KEY=<your-secret-access-key>"
    echo "AWS_TERRAFORM_ROLE_ARN=<oidc-role-arn>"
    echo ""
    echo "For OIDC setup, you'll need to create an IAM role with trust policy for GitHub Actions"
}

main() {
    cd "$ROOT_DIR"
    
    log_info "Starting GitHub secrets extraction..."
    
    check_aws_credentials
    
    case "${1:-}" in
        --staging)
            get_staging_resources
            ;;
        --production)
            get_production_resources
            ;;
        *)
            get_staging_resources
            get_production_resources
            get_aws_credentials
            ;;
    esac
    
    echo ""
    echo "=== NEXT STEPS ==="
    echo "1. Go to your GitHub repository"
    echo "2. Navigate to Settings → Secrets and variables → Actions"
    echo "3. Add the secrets and variables shown above"
    echo "4. Test the deployment by pushing to dev or main branch"
    echo ""
    log_success "GitHub secrets extraction completed!"
}

main "$@"
