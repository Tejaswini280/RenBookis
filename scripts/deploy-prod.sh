#!/usr/bin/env bash
set -euo pipefail

# 🏭 **PRODUCTION DEPLOYMENT SCRIPT**
# 
# This script deploys to the production environment:
# 1. Performs safety checks and confirmations
# 2. Merges dev branch to main
# 3. Triggers GitHub Actions CI/CD pipeline
# 4. Monitors deployment progress
# 5. Validates deployment success
#
# Usage:
#   scripts/deploy-prod.sh [--skip-confirmation] [--skip-validation] [--timeout=minutes]
#
# Examples:
#   scripts/deploy-prod.sh                    # Full production deployment
#   scripts/deploy-prod.sh --skip-confirmation # Skip safety confirmations
#   scripts/deploy-prod.sh --timeout=45       # Set custom timeout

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
SKIP_CONFIRMATION=false
SKIP_VALIDATION=false
TIMEOUT_MINUTES=45

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-confirmation)
            SKIP_CONFIRMATION=true
            shift
            ;;
        --skip-validation)
            SKIP_VALIDATION=true
            shift
            ;;
        --timeout=*)
            TIMEOUT_MINUTES="${1#*=}"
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

check_prerequisites() {
    log_header "Checking Prerequisites"
    
    # Check required tools
    local missing_tools=()
    
    command -v git >/dev/null 2>&1 || missing_tools+=("git")
    command -v curl >/dev/null 2>&1 || missing_tools+=("curl")
    command -v jq >/dev/null 2>&1 || missing_tools+=("jq")
    command -v aws >/dev/null 2>&1 || missing_tools+=("aws")
    
    if [[ ${#missing_tools[@]} -gt 0 ]]; then
        log_error "Missing required tools: ${missing_tools[*]}"
        log_info "Please install the missing tools and try again"
        exit 1
    fi
    
    # Check AWS credentials
    export AWS_PROFILE="$AWS_PROFILE"
    if ! aws sts get-caller-identity >/dev/null 2>&1; then
        log_error "AWS credentials not configured or invalid for profile $AWS_PROFILE"
        log_info "Please run: aws configure --profile $AWS_PROFILE"
        exit 1
    fi
    
    # Check git status
    if [[ -n "$(git status --porcelain)" ]]; then
        log_error "You have uncommitted changes. Please commit or stash them before production deployment."
        exit 1
    fi
    
    # Check if we're on the right branch
    local current_branch=$(git branch --show-current)
    if [[ "$current_branch" != "main" ]]; then
        log_error "You must be on the 'main' branch for production deployment."
        log_info "Current branch: $current_branch"
        exit 1
    fi
    
    log_success "All prerequisites satisfied"
}

confirm_production_deployment() {
    if [[ "$SKIP_CONFIRMATION" == "true" ]]; then
        log_warning "Skipping production deployment confirmation"
        return 0
    fi
    
    log_header "PRODUCTION DEPLOYMENT CONFIRMATION"
    
    echo -e "${RED}⚠️  WARNING: This will deploy to PRODUCTION environment ⚠️${NC}"
    echo ""
    echo "This deployment will:"
    echo "  • Merge dev branch to main branch"
    echo "  • Trigger production CI/CD pipeline"
    echo "  • Deploy to production AWS infrastructure"
    echo "  • Affect real users and data"
    echo ""
    echo "Current branch: $(git branch --show-current)"
    echo "Latest commit: $(git rev-parse --short HEAD)"
    echo "Commit message: $(git log -1 --pretty=%B)"
    echo ""
    
    # Check if staging is healthy
    log_info "Checking staging environment health..."
    local staging_alb=$(aws elbv2 describe-load-balancers --names renbooks-staging-api --query 'LoadBalancers[0].DNSName' --output text 2>/dev/null || echo "")
    if [[ -n "$staging_alb" ]]; then
        if curl -f "http://$staging_alb/api/health" >/dev/null 2>&1; then
            log_success "Staging environment is healthy"
        else
            log_warning "Staging environment health check failed"
        fi
    else
        log_warning "Could not verify staging environment"
    fi
    
    echo ""
    read -p "Are you absolutely sure you want to deploy to PRODUCTION? (type 'PRODUCTION' to confirm): " -r
    if [[ ! $REPLY == "PRODUCTION" ]]; then
        log_info "Production deployment cancelled"
        exit 0
    fi
    
    echo ""
    read -p "Have you tested this deployment in staging? (y/N): " -r
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        log_warning "It's recommended to test in staging first"
        read -p "Continue anyway? (y/N): " -r
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            log_info "Production deployment cancelled"
            exit 0
        fi
    fi
    
    log_success "Production deployment confirmed"
}

check_dev_branch_status() {
    log_header "Checking Dev Branch Status"
    
    log_step "Fetching latest changes"
    git fetch origin
    
    log_step "Checking if dev branch is up to date"
    local local_commit=$(git rev-parse HEAD)
    local remote_commit=$(git rev-parse origin/dev)
    
    if [[ "$local_commit" != "$remote_commit" ]]; then
        log_warning "Local dev branch is not up to date with remote"
        log_info "Local:  $local_commit"
        log_info "Remote: $remote_commit"
        
        read -p "Pull latest changes? (Y/n): " -r
        if [[ ! $REPLY =~ ^[Nn]$ ]]; then
            git pull origin dev
            log_success "Pulled latest changes"
        fi
    else
        log_success "Dev branch is up to date"
    fi
    
    log_step "Checking for uncommitted changes"
    if [[ -n "$(git status --porcelain)" ]]; then
        log_error "You have uncommitted changes. Please commit them before production deployment."
        exit 1
    fi
}

merge_to_main() {
    log_header "Preparing Main Branch for Production"

    cd "$ROOT_DIR"

    log_step "Ensuring we're on main branch"
    local current_branch=$(git branch --show-current)
    if [[ "$current_branch" != "main" ]]; then
        git checkout main
    fi

    log_step "Pulling latest main"
    git pull origin main

    log_step "Pushing any local changes to main branch"
    if git push origin main; then
        log_success "Main branch is ready for production deployment"
    else
        log_error "Failed to push to main branch"
        exit 1
    fi
}

get_production_workflow_run_id() {
    local max_attempts=10
    local attempt=1
    
    while [[ $attempt -le $max_attempts ]]; do
        log_info "Looking for latest production workflow run... (attempt $attempt/$max_attempts)"
        
        local response=$(curl -s -H "Authorization: token $GITHUB_TOKEN" \
            "https://api.github.com/repos/admin-renaissa/RenBooks/actions/runs?branch=main&per_page=5")
        
        local run_id=$(echo "$response" | jq -r '.workflow_runs[0].id // empty')
        
        if [[ -n "$run_id" && "$run_id" != "null" ]]; then
            log_success "Found production workflow run ID: $run_id"
            echo "$run_id"
            return 0
        fi
        
        sleep 10
        ((attempt++))
    done
    
    log_error "Could not find production workflow run ID"
    return 1
}

monitor_production_deployment() {
    log_header "Monitoring Production Deployment"
    
    local run_id=$1
    local max_attempts=$((TIMEOUT_MINUTES * 2))  # Check every 30 seconds
    local attempt=1
    
    log_info "Monitoring production workflow run: $run_id"
    log_info "Timeout: $TIMEOUT_MINUTES minutes"
    log_info "GitHub Actions URL: https://github.com/admin-renaissa/RenBooks/actions/runs/$run_id"
    
    while [[ $attempt -le $max_attempts ]]; do
        log_info "Checking deployment status... (attempt $attempt/$max_attempts)"
        
        local response=$(curl -s -H "Authorization: token $GITHUB_TOKEN" \
            "https://api.github.com/repos/admin-renaissa/RenBooks/actions/runs/$run_id")
        
        local status=$(echo "$response" | jq -r '.status // empty')
        local conclusion=$(echo "$response" | jq -r '.conclusion // empty')
        
        log_info "Status: $status, Conclusion: $conclusion"
        
        if [[ "$status" == "completed" ]]; then
            if [[ "$conclusion" == "success" ]]; then
                log_success "Production deployment completed successfully!"
                return 0
            else
                log_error "Production deployment failed with conclusion: $conclusion"
                return 1
            fi
        elif [[ "$status" == "cancelled" ]]; then
            log_error "Production deployment was cancelled"
            return 1
        fi
        
        sleep 30
        ((attempt++))
    done
    
    log_error "Production deployment timed out after $TIMEOUT_MINUTES minutes"
    return 1
}

validate_production_deployment() {
    log_header "Validating Production Deployment"
    
    if [[ "$SKIP_VALIDATION" == "true" ]]; then
        log_info "Skipping production deployment validation"
        return 0
    fi
    
    log_step "Getting production ALB DNS name"
    local alb_dns=$(aws elbv2 describe-load-balancers --names renbooks-prod-api --query 'LoadBalancers[0].DNSName' --output text 2>/dev/null || echo "")
    
    if [[ -z "$alb_dns" ]]; then
        log_error "Could not get production ALB DNS name"
        return 1
    fi
    
    log_info "Production ALB DNS: $alb_dns"
    
    log_step "Testing production API health endpoint"
    local max_attempts=30
    local attempt=1
    
    while [[ $attempt -le $max_attempts ]]; do
        if curl -f "http://$alb_dns/api/health" >/dev/null 2>&1; then
            log_success "Production API health check passed"
            break
        fi
        
        if [[ $attempt -eq $max_attempts ]]; then
            log_error "Production API health check failed after $max_attempts attempts"
            return 1
        fi
        
        log_info "Waiting for production API to be ready... (attempt $attempt/$max_attempts)"
        sleep 10
        ((attempt++))
    done
    
    log_step "Testing production API endpoints"
    local endpoints=("users" "projects" "expenses")
    
    for endpoint in "${endpoints[@]}"; do
        if curl -f "http://$alb_dns/api/$endpoint" >/dev/null 2>&1; then
            log_success "Production API endpoint /$endpoint is accessible"
        else
            log_warning "Production API endpoint /$endpoint is not accessible (may require authentication)"
        fi
    done
    
    log_success "Production deployment validation completed"
}

show_production_info() {
    log_header "Production Deployment Information"
    
    log_info "Environment: Production"
    log_info "Branch: main"
    log_info "GitHub Actions: https://github.com/admin-renaissa/RenBooks/actions"
    
    # Get production ALB DNS if available
    local alb_dns=$(aws elbv2 describe-load-balancers --names renbooks-prod-api --query 'LoadBalancers[0].DNSName' --output text 2>/dev/null || echo "")
    if [[ -n "$alb_dns" ]]; then
        log_info "Production API URL: http://$alb_dns"
        log_info "Production Health Check: http://$alb_dns/api/health"
    fi
    
    # Get production CloudFront distribution if available
    local cf_dist_id=$(aws cloudfront list-distributions --query 'DistributionList.Items[?contains(Comment, `renbooks-prod`)].Id' --output text 2>/dev/null || echo "")
    if [[ -n "$cf_dist_id" ]]; then
        local cf_domain=$(aws cloudfront get-distribution --id "$cf_dist_id" --query 'Distribution.DomainName' --output text 2>/dev/null || echo "")
        if [[ -n "$cf_domain" ]]; then
            log_info "Production Frontend URL: https://$cf_domain"
        fi
    fi
    
    log_info "Useful commands:"
    log_info "  View production logs: aws logs tail /aws/ecs/renbooks-prod --follow"
    log_info "  Check production ECS: aws ecs describe-services --cluster renbooks-prod --services renbooks-prod-api"
    log_info "  Monitor production ALB: aws elbv2 describe-target-health --target-group-arn <target-group-arn>"
}

main() {
    log_header "RENBOOKS PRODUCTION DEPLOYMENT"
    log_info "Skip confirmation: $SKIP_CONFIRMATION"
    log_info "Skip validation: $SKIP_VALIDATION"
    log_info "Timeout: $TIMEOUT_MINUTES minutes"
    
    cd "$ROOT_DIR"
    
    # Check prerequisites
    check_prerequisites
    
    # Confirm production deployment
    confirm_production_deployment
    
    # Check dev branch status
    check_dev_branch_status
    
    # Merge to main
    merge_to_main
    
    # Get production workflow run ID
    local run_id
    if ! run_id=$(get_production_workflow_run_id); then
        log_error "Failed to get production workflow run ID"
        exit 1
    fi
    
    # Monitor production deployment
    if ! monitor_production_deployment "$run_id"; then
        log_error "Production deployment failed or timed out"
        exit 1
    fi
    
    # Validate production deployment
    if ! validate_production_deployment; then
        log_warning "Production deployment validation failed, but deployment may still be successful"
    fi
    
    # Show production information
    show_production_info
    
    log_header "PRODUCTION DEPLOYMENT COMPLETE"
    log_success "Production deployment completed successfully!"
    
    # Switch back to main branch
    git checkout main
    log_info "Switched back to main branch"
}

# Check if GITHUB_TOKEN is set
if [[ -z "${GITHUB_TOKEN:-}" ]]; then
    log_warning "GITHUB_TOKEN not set. Some GitHub API features may not work."
    log_info "Set GITHUB_TOKEN environment variable for full functionality."
fi

main "$@"
