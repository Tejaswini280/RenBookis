#!/usr/bin/env bash
set -euo pipefail

# 🧹 **COMPREHENSIVE CLEANUP SCRIPT FOR RENBOOKS**
# 
# This script cleans up all environments and resources:
# 1. Local Docker containers, images, and volumes
# 2. AWS dev/staging environment
# 3. AWS production environment
# 4. Local build artifacts and dependencies
# 5. Git cleanup (optional)
#
# Usage:
#   scripts/cleanup-all.sh [--environment=local|staging|prod|all] [--git-cleanup] [--force]
#
# Examples:
#   scripts/cleanup-all.sh --environment=local          # Only local cleanup
#   scripts/cleanup-all.sh --environment=all            # All environments (default)
#   scripts/cleanup-all.sh --git-cleanup               # Also clean git history
#   scripts/cleanup-all.sh --force                     # Skip confirmations

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
AWS_REGION="ap-south-1"
AWS_PROFILE="renaissa-dev"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Default values
ENVIRONMENT="all"
GIT_CLEANUP=false
FORCE=false

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --environment=*)
            ENVIRONMENT="${1#*=}"
            shift
            ;;
        --git-cleanup)
            GIT_CLEANUP=true
            shift
            ;;
        --force)
            FORCE=true
            shift
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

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

log_step() {
    echo -e "${PURPLE}[STEP]${NC} $1"
}

log_header() {
    echo -e "${CYAN}================================${NC}"
    echo -e "${CYAN} $1${NC}"
    echo -e "${CYAN}================================${NC}"
}

confirm_action() {
    if [[ "$FORCE" == "true" ]]; then
        return 0
    fi
    
    echo -e "${YELLOW}This will perform destructive cleanup operations.${NC}"
    echo "Environment: $ENVIRONMENT"
    echo "Git cleanup: $GIT_CLEANUP"
    read -p "Are you sure you want to continue? (type 'CLEANUP' to confirm): " -r
    if [[ ! $REPLY == "CLEANUP" ]]; then
        log_info "Cleanup cancelled"
        exit 0
    fi
}

cleanup_local_docker() {
    log_header "Cleaning Local Docker Resources"
    
    cd "$ROOT_DIR"
    
    log_step "Stopping all running containers"
    docker stop $(docker ps -q) 2>/dev/null || true
    
    log_step "Removing all containers"
    docker rm $(docker ps -aq) 2>/dev/null || true
    
    log_step "Stopping project-specific containers"
    docker-compose -f docker-compose.dev.yml down -v --remove-orphans 2>/dev/null || true
    docker-compose down -v --remove-orphans 2>/dev/null || true
    
    log_step "Removing project-specific images"
    docker rmi $(docker images -q renbooks* 2>/dev/null) 2>/dev/null || true
    docker rmi $(docker images -q postgres:15-alpine 2>/dev/null) 2>/dev/null || true
    docker rmi $(docker images -q redis:7-alpine 2>/dev/null) 2>/dev/null || true
    
    log_step "Removing unused images"
    docker image prune -a -f
    
    log_step "Removing unused volumes"
    docker volume prune -f
    
    log_step "Removing unused networks"
    docker network prune -f
    
    log_step "Cleaning Docker system"
    docker system prune -a -f --volumes
    
    log_success "Local Docker resources cleaned"
}

cleanup_local_files() {
    log_header "Cleaning Local Files"
    
    cd "$ROOT_DIR"
    
    log_step "Removing node_modules"
    rm -rf node_modules package-lock.json
    rm -rf server/node_modules server/package-lock.json
    
    log_step "Removing build artifacts"
    rm -rf dist
    rm -rf server/dist
    
    log_step "Removing environment files"
    rm -f .env
    rm -f server/.env
    
    log_step "Removing temporary files"
    find . -name "*.log" -delete 2>/dev/null || true
    find . -name "*.tmp" -delete 2>/dev/null || true
    find . -name ".DS_Store" -delete 2>/dev/null || true
    
    log_step "Removing Terraform files"
    find . -name "*.tfstate*" -delete 2>/dev/null || true
    find . -name "*.tfplan" -delete 2>/dev/null || true
    find . -name ".terraform" -type d -exec rm -rf {} + 2>/dev/null || true
    
    log_success "Local files cleaned"
}

cleanup_aws_dev_staging() {
    log_header "Cleaning AWS Dev/Staging Environment"
    
    cd "$ROOT_DIR/infra/envs/dev"
    
    if [[ ! -f backend.conf ]]; then
        log_warning "Dev environment backend.conf not found - skipping"
        return 0
    fi
    
    log_step "Initializing Terraform"
    terraform init -backend-config=backend.conf -upgrade
    
    log_step "Destroying dev/staging infrastructure"
    terraform destroy -auto-approve \
        -var "aws_region=$AWS_REGION" \
        -var "github_org=dummy" \
        -var "github_repo=dummy" \
        -var "server_image=dummy" \
        -var "receipts_bucket=" || {
        log_warning "Dev environment destruction failed (may not exist)"
    }
    
    log_success "AWS dev/staging environment cleaned"
}

cleanup_aws_production() {
    log_header "Cleaning AWS Production Environment"
    
    cd "$ROOT_DIR/infra/envs/prod"
    
    if [[ ! -f backend.conf ]]; then
        log_warning "Production environment backend.conf not found - skipping"
        return 0
    fi
    
    log_step "Initializing Terraform"
    terraform init -backend-config=backend.conf -upgrade
    
    log_step "Destroying production infrastructure"
    terraform destroy -auto-approve \
        -var "aws_region=$AWS_REGION" \
        -var "github_org=dummy" \
        -var "github_repo=dummy" \
        -var "server_image=dummy" \
        -var "receipts_bucket=" || {
        log_warning "Production environment destruction failed (may not exist)"
    }
    
    log_success "AWS production environment cleaned"
}

cleanup_ecr_repositories() {
    log_header "Cleaning ECR Repositories"
    
    log_step "Listing ECR repositories"
    local repos=$(aws ecr describe-repositories --region "$AWS_REGION" --query 'repositories[?contains(repositoryName, `renbooks`)].repositoryName' --output text 2>/dev/null || echo "")
    
    if [[ -n "$repos" ]]; then
        for repo in $repos; do
            log_step "Cleaning repository: $repo"
            
            # List and delete all images
            local images=$(aws ecr list-images --repository-name "$repo" --region "$AWS_REGION" --query 'imageIds[*]' --output json 2>/dev/null || echo "[]")
            
            if [[ "$images" != "[]" ]]; then
                aws ecr batch-delete-image --repository-name "$repo" --image-ids "$images" --region "$AWS_REGION" 2>/dev/null || {
                    log_warning "Failed to delete images from $repo"
                }
            fi
            
            # Delete the repository
            aws ecr delete-repository --repository-name "$repo" --force --region "$AWS_REGION" 2>/dev/null || {
                log_warning "Failed to delete repository $repo"
            }
        done
    else
        log_info "No ECR repositories found"
    fi
    
    log_success "ECR repositories cleaned"
}

cleanup_s3_buckets() {
    log_header "Cleaning S3 Buckets"
    
    log_step "Listing S3 buckets"
    local buckets=$(aws s3 ls --region "$AWS_REGION" | grep renbooks | awk '{print $3}' 2>/dev/null || echo "")
    
    if [[ -n "$buckets" ]]; then
        for bucket in $buckets; do
            log_step "Cleaning bucket: $bucket"
            
            # Remove all objects
            aws s3 rm "s3://$bucket" --recursive --region "$AWS_REGION" 2>/dev/null || {
                log_warning "Failed to remove objects from $bucket"
            }
            
            # Delete the bucket
            aws s3 rb "s3://$bucket" --force --region "$AWS_REGION" 2>/dev/null || {
                log_warning "Failed to delete bucket $bucket"
            }
        done
    else
        log_info "No S3 buckets found"
    fi
    
    log_success "S3 buckets cleaned"
}

cleanup_secrets() {
    log_header "Cleaning AWS Secrets"
    
    log_step "Listing secrets"
    local secrets=$(aws secretsmanager list-secrets --region "$AWS_REGION" --query 'SecretList[?contains(Name, `renbooks`)].Name' --output text 2>/dev/null || echo "")
    
    if [[ -n "$secrets" ]]; then
        for secret in $secrets; do
            log_step "Deleting secret: $secret"
            aws secretsmanager delete-secret --secret-id "$secret" --force-delete-without-recovery --region "$AWS_REGION" 2>/dev/null || {
                log_warning "Failed to delete secret $secret"
            }
        done
    else
        log_info "No secrets found"
    fi
    
    log_success "AWS secrets cleaned"
}

cleanup_git() {
    log_header "Cleaning Git Repository"
    
    cd "$ROOT_DIR"
    
    log_step "Cleaning untracked files"
    git clean -fd
    
    log_step "Resetting to last commit"
    git reset --hard HEAD
    
    log_step "Pruning remote branches"
    git remote prune origin
    
    log_step "Cleaning reflog"
    git reflog expire --expire=now --all
    git gc --prune=now --aggressive
    
    log_success "Git repository cleaned"
}

check_aws_credentials() {
    export AWS_PROFILE="$AWS_PROFILE"
    if ! aws sts get-caller-identity >/dev/null 2>&1; then
        log_error "AWS credentials not configured or invalid for profile $AWS_PROFILE"
        log_info "Please run: aws configure --profile $AWS_PROFILE"
        return 1
    fi
    return 0
}

main() {
    log_header "RENBOOKS COMPREHENSIVE CLEANUP"
    log_info "Environment: $ENVIRONMENT"
    log_info "Git cleanup: $GIT_CLEANUP"
    log_info "Force mode: $FORCE"
    
    cd "$ROOT_DIR"
    
    # Confirm action
    confirm_action
    
    # Check AWS credentials if needed
    if [[ "$ENVIRONMENT" != "local" ]]; then
        if ! check_aws_credentials; then
            log_error "AWS credentials required for environment cleanup"
            exit 1
        fi
    fi
    
    # Local cleanup
    if [[ "$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "local" ]]; then
        cleanup_local_docker
        cleanup_local_files
    fi
    
    # AWS dev/staging cleanup
    if [[ "$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "staging" ]]; then
        cleanup_aws_dev_staging
        cleanup_ecr_repositories
        cleanup_s3_buckets
        cleanup_secrets
    fi
    
    # AWS production cleanup
    if [[ "$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "prod" ]]; then
        cleanup_aws_production
    fi
    
    # Git cleanup
    if [[ "$GIT_CLEANUP" == "true" ]]; then
        cleanup_git
    fi
    
    log_header "CLEANUP COMPLETE"
    log_success "All cleanup operations completed successfully!"
    
    if [[ "$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "local" ]]; then
        log_info "Local environment is now clean"
        log_info "Run 'scripts/fresh-deploy.sh --environment=local' to set up fresh local environment"
    fi
    
    if [[ "$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "staging" ]]; then
        log_info "Staging environment is now clean"
        log_info "Run 'scripts/fresh-deploy.sh --environment=staging' to deploy fresh staging environment"
    fi
    
    if [[ "$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "prod" ]]; then
        log_info "Production environment is now clean"
        log_info "Run 'scripts/fresh-deploy.sh --environment=prod' to deploy fresh production environment"
    fi
}

main "$@"
