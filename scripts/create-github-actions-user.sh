#!/usr/bin/env bash
set -euo pipefail

# Script to create IAM user and policies for GitHub Actions
# Usage: ./scripts/create-github-actions-user.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
AWS_REGION="ap-south-1"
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

create_iam_user() {
    log_info "Creating IAM user for GitHub Actions..."
    
    USER_NAME="github-actions-user"
    
    # Check if user already exists
    if aws iam get-user --user-name "$USER_NAME" >/dev/null 2>&1; then
        log_warning "IAM user $USER_NAME already exists"
        return 0
    fi
    
    # Create the user
    aws iam create-user --user-name "$USER_NAME"
    log_success "IAM user $USER_NAME created"
}

attach_policies() {
    log_info "Attaching policies to IAM user..."
    
    USER_NAME="github-actions-user"
    
    # List of policies to attach
    POLICIES=(
        "AmazonEC2ContainerRegistryFullAccess"
        "AmazonS3FullAccess"
        "AmazonECS_FullAccess"
        "CloudFrontFullAccess"
        "SecretsManagerReadWrite"
    )
    
    for policy in "${POLICIES[@]}"; do
        log_info "Attaching policy: $policy"
        aws iam attach-user-policy --user-name "$USER_NAME" --policy-arn "arn:aws:iam::aws:policy/$policy"
    done
    
    log_success "All policies attached"
}

create_access_keys() {
    log_info "Creating access keys for IAM user..."
    
    USER_NAME="github-actions-user"
    
    # Check if access keys already exist
    EXISTING_KEYS=$(aws iam list-access-keys --user-name "$USER_NAME" --query 'AccessKeyMetadata[].AccessKeyId' --output text)
    
    if [[ -n "$EXISTING_KEYS" ]]; then
        log_warning "Access keys already exist for user $USER_NAME"
        log_info "Existing access keys: $EXISTING_KEYS"
        log_info "You can use existing keys or delete them and create new ones"
        return 0
    fi
    
    # Create new access keys
    RESPONSE=$(aws iam create-access-key --user-name "$USER_NAME")
    
    ACCESS_KEY_ID=$(echo "$RESPONSE" | jq -r '.AccessKey.AccessKeyId')
    SECRET_ACCESS_KEY=$(echo "$RESPONSE" | jq -r '.AccessKey.SecretAccessKey')
    
    log_success "Access keys created successfully!"
    echo ""
    echo "=== AWS ACCESS KEYS FOR GITHUB SECRETS ==="
    echo ""
    echo "AWS_ACCESS_KEY_ID=$ACCESS_KEY_ID"
    echo "AWS_SECRET_ACCESS_KEY=$SECRET_ACCESS_KEY"
    echo ""
    echo "⚠️  IMPORTANT: Save these keys securely! You won't be able to see the secret key again."
    echo ""
}

create_oidc_provider() {
    log_info "Creating OIDC provider for GitHub Actions..."
    
    # Check if OIDC provider already exists
    if aws iam list-open-id-connect-providers --query 'OpenIDConnectProviderList[?contains(@, `token.actions.githubusercontent.com`)]' --output text | grep -q "token.actions.githubusercontent.com"; then
        log_warning "OIDC provider for GitHub Actions already exists"
        return 0
    fi
    
    # Create OIDC provider
    aws iam create-open-id-connect-provider \
        --url https://token.actions.githubusercontent.com \
        --client-id-list sts.amazonaws.com \
        --thumbprint-list 6938fd4d98bab03faadb97b34396831e3780aea1
    
    log_success "OIDC provider created"
}

create_oidc_role() {
    log_info "Creating IAM role for GitHub Actions OIDC..."
    
    ROLE_NAME="github-actions-role"
    
    # Check if role already exists
    if aws iam get-role --role-name "$ROLE_NAME" >/dev/null 2>&1; then
        log_warning "IAM role $ROLE_NAME already exists"
        return 0
    fi
    
    # Create trust policy
    cat > /tmp/trust-policy.json << EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::489407728240:oidc-provider/token.actions.githubusercontent.com"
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
EOF
    
    # Create the role
    aws iam create-role --role-name "$ROLE_NAME" --assume-role-policy-document file:///tmp/trust-policy.json
    
    # Attach policies to the role
    POLICIES=(
        "AmazonEC2ContainerRegistryFullAccess"
        "AmazonS3FullAccess"
        "AmazonECS_FullAccess"
        "CloudFrontFullAccess"
        "SecretsManagerReadWrite"
    )
    
    for policy in "${POLICIES[@]}"; do
        log_info "Attaching policy to role: $policy"
        aws iam attach-role-policy --role-name "$ROLE_NAME" --policy-arn "arn:aws:iam::aws:policy/$policy"
    done
    
    log_success "IAM role $ROLE_NAME created with policies"
    
    # Clean up
    rm -f /tmp/trust-policy.json
}

main() {
    cd "$ROOT_DIR"
    
    log_info "Setting up AWS resources for GitHub Actions..."
    
    check_aws_credentials
    
    create_iam_user
    attach_policies
    create_access_keys
    create_oidc_provider
    create_oidc_role
    
    echo ""
    echo "=== NEXT STEPS ==="
    echo "1. Copy the AWS access keys shown above"
    echo "2. Go to your GitHub repository"
    echo "3. Navigate to Settings → Secrets and variables → Actions"
    echo "4. Add the secrets and variables as shown in GITHUB_SECRETS_QUICK_SETUP.md"
    echo ""
    log_success "AWS setup completed!"
}

main "$@"
