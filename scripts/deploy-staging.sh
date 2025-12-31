#!/usr/bin/env bash
set -euo pipefail

# 🚀 **STAGING DEPLOYMENT SCRIPT**
#
# This script deploys to the staging environment:
# 1. Commits and pushes current changes to dev branch
# 2. Triggers AWS CodePipeline CI/CD pipeline
# 3. Monitors deployment progress
# 4. Validates deployment success
#
# Usage:
#   scripts/deploy-staging.sh [--skip-commit] [--skip-validation] [--timeout=minutes]
#
# Examples:
#   scripts/deploy-staging.sh                    # Full staging deployment
#   scripts/deploy-staging.sh --skip-commit     # Skip git operations
#   scripts/deploy-staging.sh --timeout=30      # Set custom timeout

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
SKIP_COMMIT=false
SKIP_VALIDATION=false
TIMEOUT_MINUTES=30

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-commit)
            SKIP_COMMIT=true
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
        if [[ "$SKIP_COMMIT" == "false" ]]; then
            log_warning "You have uncommitted changes. These will be committed and pushed."
        fi
    else
        log_info "No uncommitted changes found"
    fi
    
    # Check if we're on the right branch
    local current_branch=$(git branch --show-current)
    if [[ "$current_branch" != "dev" ]]; then
        log_warning "You're on branch '$current_branch'. Expected 'dev' for staging deployment."
        read -p "Continue anyway? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
    
    log_success "All prerequisites satisfied"
}

commit_and_push() {
    log_header "Committing and Pushing Changes"
    
    cd "$ROOT_DIR"
    
    if [[ "$SKIP_COMMIT" == "true" ]]; then
        log_info "Skipping commit and push operations"
        return 0
    fi
    
    # Check if there are changes to commit
    if [[ -z "$(git status --porcelain)" ]]; then
        log_info "No changes to commit"
        return 0
    fi
    
    log_step "Adding all changes"
    git add .
    
    log_step "Committing changes"
    git commit -m "Staging deployment: $(date) - $(git rev-parse --short HEAD)"
    
    log_step "Pushing to dev branch"
    if git push origin dev; then
        log_success "Changes pushed to dev branch"
    else
        log_error "Failed to push to dev branch"
        exit 1
    fi
}

trigger_pipeline() {
    log_info "Triggering AWS CodePipeline execution..."

    # Start pipeline execution
    local execution_id=$(aws codepipeline start-pipeline-execution \
        --name "$PIPELINE_NAME" \
        --region "$AWS_REGION" \
        --profile "$AWS_PROFILE" \
        --query 'pipelineExecutionId' \
        --output text)

    if [[ -z "$execution_id" || "$execution_id" == "None" ]]; then
        log_error "Failed to trigger pipeline execution"
        return 1
    fi

    log_success "Pipeline execution started with ID: $execution_id"
    echo "$execution_id"
    return 0
}

monitor_deployment() {
    log_header "Monitoring Deployment"

    local execution_id=$1
    local max_attempts=$((TIMEOUT_MINUTES * 2))  # Check every 30 seconds
    local attempt=1

    log_info "Monitoring pipeline execution: $execution_id"
    log_info "Timeout: $TIMEOUT_MINUTES minutes"
    log_info "AWS CodePipeline URL: https://$AWS_REGION.console.aws.amazon.com/codesuite/codepipeline/pipelines/$PIPELINE_NAME/executions/$execution_id/timeline"

    while [[ $attempt -le $max_attempts ]]; do
        log_info "Checking deployment status... (attempt $attempt/$max_attempts)"

        local response=$(aws codepipeline get-pipeline-execution \
            --pipeline-name "$PIPELINE_NAME" \
            --pipeline-execution-id "$execution_id" \
            --region "$AWS_REGION" \
            --profile "$AWS_PROFILE" \
            2>/dev/null)

        if [[ $? -ne 0 ]]; then
            log_warning "Failed to get pipeline execution status, retrying..."
            sleep 30
            ((attempt++))
            continue
        fi

        local status=$(echo "$response" | jq -r '.pipelineExecution.status // empty')

        log_info "Pipeline execution status: $status"

        if [[ "$status" == "Succeeded" ]]; then
            log_success "Deployment completed successfully!"
            return 0
        elif [[ "$status" == "Failed" ]]; then
            log_error "Deployment failed"
            # Get failure details
            aws codepipeline get-pipeline-execution \
                --pipeline-name "$PIPELINE_NAME" \
                --pipeline-execution-id "$execution_id" \
                --region "$AWS_REGION" \
                --profile "$AWS_PROFILE" \
                --query 'pipelineExecution.stageStatuses[?status==`Failed`]' \
                --output table || true
            return 1
        elif [[ "$status" == "Cancelled" ]]; then
            log_error "Deployment was cancelled"
            return 1
        elif [[ "$status" == "Superseded" ]]; then
            log_warning "Deployment was superseded by a newer execution"
            return 1
        fi

        sleep 30
        ((attempt++))
    done
    
    log_error "Deployment timed out after $TIMEOUT_MINUTES minutes"
    return 1
}

validate_deployment() {
    log_header "Validating Deployment"
    
    if [[ "$SKIP_VALIDATION" == "true" ]]; then
        log_info "Skipping deployment validation"
        return 0
    fi
    
    log_step "Getting ALB DNS name"
    local alb_dns=$(aws elbv2 describe-load-balancers --names renbooks-staging-api --query 'LoadBalancers[0].DNSName' --output text 2>/dev/null || echo "")
    
    if [[ -z "$alb_dns" ]]; then
        log_error "Could not get ALB DNS name"
        return 1
    fi
    
    log_info "ALB DNS: $alb_dns"
    
    log_step "Testing API health endpoint"
    local max_attempts=30
    local attempt=1
    
    while [[ $attempt -le $max_attempts ]]; do
        if curl -f "http://$alb_dns/api/health" >/dev/null 2>&1; then
            log_success "API health check passed"
            break
        fi
        
        if [[ $attempt -eq $max_attempts ]]; then
            log_error "API health check failed after $max_attempts attempts"
            return 1
        fi
        
        log_info "Waiting for API to be ready... (attempt $attempt/$max_attempts)"
        sleep 10
        ((attempt++))
    done
    
    log_step "Testing API endpoints"
    local endpoints=("users" "projects" "expenses")
    
    for endpoint in "${endpoints[@]}"; do
        if curl -f "http://$alb_dns/api/$endpoint" >/dev/null 2>&1; then
            log_success "API endpoint /$endpoint is accessible"
        else
            log_warning "API endpoint /$endpoint is not accessible (may require authentication)"
        fi
    done
    
    log_success "Deployment validation completed"
}

show_deployment_info() {
    log_header "Staging Deployment Information"
    
    log_info "Environment: Staging"
    log_info "Branch: dev"
    log_info "AWS CodePipeline: https://$AWS_REGION.console.aws.amazon.com/codesuite/codepipeline/pipelines/$PIPELINE_NAME"
    
    # Get ALB DNS if available
    local alb_dns=$(aws elbv2 describe-load-balancers --names renbooks-staging-api --query 'LoadBalancers[0].DNSName' --output text 2>/dev/null || echo "")
    if [[ -n "$alb_dns" ]]; then
        log_info "API URL: http://$alb_dns"
        log_info "Health Check: http://$alb_dns/api/health"
    fi
    
    # Get CloudFront distribution if available
    local cf_dist_id=$(aws cloudfront list-distributions --query 'DistributionList.Items[?contains(Comment, `renbooks-staging`)].Id' --output text 2>/dev/null || echo "")
    if [[ -n "$cf_dist_id" ]]; then
        local cf_domain=$(aws cloudfront get-distribution --id "$cf_dist_id" --query 'Distribution.DomainName' --output text 2>/dev/null || echo "")
        if [[ -n "$cf_domain" ]]; then
            log_info "Frontend URL: https://$cf_domain"
        fi
    fi
    
    log_info "Useful commands:"
    log_info "  View logs: aws logs tail /aws/ecs/renbooks-staging --follow"
    log_info "  Check ECS: aws ecs describe-services --cluster renbooks-staging --services renbooks-staging-api"
    log_info "  Monitor ALB: aws elbv2 describe-target-health --target-group-arn <target-group-arn>"
}

main() {
    log_header "RENBOOKS STAGING DEPLOYMENT"
    log_info "Skip commit: $SKIP_COMMIT"
    log_info "Skip validation: $SKIP_VALIDATION"
    log_info "Timeout: $TIMEOUT_MINUTES minutes"
    
    cd "$ROOT_DIR"
    
    # Check prerequisites
    check_prerequisites
    
    # Commit and push changes
    commit_and_push
    
    # Trigger pipeline execution
    local execution_id
    if ! execution_id=$(trigger_pipeline); then
        log_error "Failed to trigger pipeline execution"
        exit 1
    fi

    # Monitor deployment
    if ! monitor_deployment "$execution_id"; then
        log_error "Deployment failed or timed out"
        exit 1
    fi
    
    # Validate deployment
    if ! validate_deployment; then
        log_warning "Deployment validation failed, but deployment may still be successful"
    fi
    
    # Show deployment information
    show_deployment_info
    
    log_header "STAGING DEPLOYMENT COMPLETE"
    log_success "Staging deployment completed successfully!"
}

# AWS CodePipeline configuration
PIPELINE_NAME="renbooks-staging-pipeline"
AWS_REGION="${AWS_REGION:-ap-south-1}"
AWS_PROFILE="${AWS_PROFILE:-renaissa-dev}"

main "$@"
