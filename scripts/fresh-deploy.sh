#!/usr/bin/env bash
set -euo pipefail

# 🚀 **FRESH DEPLOYMENT SCRIPT FOR RENBOOKS**
# 
# This script performs a complete fresh deployment:
# 1. Cleans all local Docker resources
# 2. Cleans AWS environments (dev/staging/prod)
# 3. Sets up fresh local development environment
# 4. Deploys to staging automatically
# 5. Provides production deployment option
#
# Usage:
#   scripts/fresh-deploy.sh [--environment=local|staging|prod|all] [--skip-cleanup] [--skip-local] [--skip-staging] [--skip-prod]
#
# Examples:
#   scripts/fresh-deploy.sh --environment=local          # Only local development
#   scripts/fresh-deploy.sh --environment=staging        # Only staging deployment
#   scripts/fresh-deploy.sh --environment=all            # All environments (default)
#   scripts/fresh-deploy.sh --skip-cleanup               # Skip cleanup phase
#   scripts/fresh-deploy.sh --skip-local --skip-staging  # Only production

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
SKIP_CLEANUP=false
SKIP_LOCAL=false
SKIP_STAGING=false
SKIP_PROD=false

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --environment=*)
            ENVIRONMENT="${1#*=}"
            shift
            ;;
        --skip-cleanup)
            SKIP_CLEANUP=true
            shift
            ;;
        --skip-local)
            SKIP_LOCAL=true
            shift
            ;;
        --skip-staging)
            SKIP_STAGING=true
            shift
            ;;
        --skip-prod)
            SKIP_PROD=true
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
    command -v docker >/dev/null 2>&1 || missing_tools+=("docker")
    command -v docker-compose >/dev/null 2>&1 || missing_tools+=("docker-compose")
    command -v node >/dev/null 2>&1 || missing_tools+=("node")
    command -v npm >/dev/null 2>&1 || missing_tools+=("npm")
    command -v aws >/dev/null 2>&1 || missing_tools+=("aws")
    command -v terraform >/dev/null 2>&1 || missing_tools+=("terraform")
    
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
        log_warning "You have uncommitted changes. Consider committing them first."
        read -p "Continue anyway? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
    
    log_success "All prerequisites satisfied"
}

cleanup_local_resources() {
    log_header "Cleaning Local Resources"
    
    cd "$ROOT_DIR"
    
    log_step "Stopping and removing Docker containers"
    docker-compose -f docker-compose.dev.yml down -v --remove-orphans 2>/dev/null || true
    docker-compose down -v --remove-orphans 2>/dev/null || true
    
    log_step "Removing Docker images"
    docker rmi $(docker images -q renbooks* 2>/dev/null) 2>/dev/null || true
    docker rmi $(docker images -q postgres:15-alpine 2>/dev/null) 2>/dev/null || true
    docker rmi $(docker images -q redis:7-alpine 2>/dev/null) 2>/dev/null || true
    
    log_step "Cleaning Docker system"
    docker system prune -f --volumes
    
    log_step "Removing node_modules"
    rm -rf node_modules package-lock.json
    rm -rf server/node_modules server/package-lock.json
    
    log_step "Cleaning build artifacts"
    rm -rf dist
    rm -rf server/dist
    
    log_success "Local resources cleaned"
}

cleanup_aws_environments() {
    log_header "Cleaning AWS Environments"
    
    # Clean dev environment
    if [[ "$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "dev" || "$ENVIRONMENT" == "staging" ]]; then
        log_step "Cleaning dev/staging environment"
        cd "$ROOT_DIR/infra/envs/dev"
        if [[ -f backend.conf ]]; then
            terraform init -backend-config=backend.conf -upgrade
            terraform destroy -auto-approve \
                -var "aws_region=$AWS_REGION" \
                -var "github_org=dummy" \
                -var "github_repo=dummy" \
                -var "server_image=dummy" \
                -var "receipts_bucket=" || {
                log_warning "Dev environment cleanup failed (may not exist)"
            }
        else
            log_warning "Dev environment backend.conf not found"
        fi
    fi
    
    # Clean prod environment
    if [[ "$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "prod" ]]; then
        log_step "Cleaning production environment"
        cd "$ROOT_DIR/infra/envs/prod"
        if [[ -f backend.conf ]]; then
            terraform init -backend-config=backend.conf -upgrade
            terraform destroy -auto-approve \
                -var "aws_region=$AWS_REGION" \
                -var "github_org=dummy" \
                -var "github_repo=dummy" \
                -var "server_image=dummy" \
                -var "receipts_bucket=" || {
                log_warning "Production environment cleanup failed (may not exist)"
            }
        else
            log_warning "Production environment backend.conf not found"
        fi
    fi
    
    cd "$ROOT_DIR"
    log_success "AWS environments cleaned"
}

setup_local_environment() {
    log_header "Setting Up Local Environment"
    
    cd "$ROOT_DIR"
    
    log_step "Installing dependencies"
    npm install
    cd server && npm install && cd ..
    
    log_step "Setting up environment files"
    if [[ ! -f .env ]]; then
        cp docs/env.development.example .env
        log_info "Created .env file from template"
    fi
    
    if [[ ! -f server/.env ]]; then
        cp docs/env.development.example server/.env
        log_info "Created server/.env file from template"
    fi
    
    log_step "Starting local services"
    docker-compose -f docker-compose.dev.yml up -d
    
    log_step "Waiting for services to be ready"
    sleep 30
    
    log_step "Running database migrations"
    cd server
    npx prisma generate
    npx prisma migrate deploy
    cd ..
    
    log_step "Seeding database"
    cd server
    npm run seed || {
        log_warning "Database seeding failed (may already be seeded)"
    }
    cd ..
    
    log_success "Local environment setup complete"
    log_info "Frontend: http://localhost:5173"
    log_info "Backend: http://localhost:4000"
    log_info "Database: localhost:5432"
}

deploy_to_staging() {
    log_header "Deploying to Staging"
    
    cd "$ROOT_DIR"
    
    log_step "Committing current changes"
    git add .
    git commit -m "Fresh deployment: $(date)" || {
        log_warning "No changes to commit"
    }
    
    log_step "Pushing to dev branch"
    git push origin creds_fixes:dev || {
        log_error "Failed to push to dev branch"
        exit 1
    }
    
    log_step "Waiting for push to complete"
    sleep 10
    
    log_step "Waiting for GitHub Actions to complete"
    log_info "Monitoring deployment at: https://github.com/admin-renaissa/RenBooks/actions"
    
    # Wait for deployment to complete
    local max_attempts=60
    local attempt=1
    
    while [[ $attempt -le $max_attempts ]]; do
        log_info "Checking deployment status... (attempt $attempt/$max_attempts)"
        
        # Check if the latest workflow run is successful
        if curl -s -H "Authorization: token $GITHUB_TOKEN" \
            "https://api.github.com/repos/admin-renaissa/RenBooks/actions/runs?branch=dev&status=completed" | \
            jq -r '.workflow_runs[0].conclusion' 2>/dev/null | grep -q "success"; then
            log_success "Staging deployment completed successfully"
            return 0
        fi
        
        sleep 30
        ((attempt++))
    done
    
    log_error "Staging deployment timed out or failed"
    return 1
}

deploy_to_production() {
    log_header "Deploying to Production"
    
    log_warning "Production deployment requires manual confirmation"
    read -p "Are you sure you want to deploy to production? (type 'PRODUCTION' to confirm): " -r
    if [[ ! $REPLY == "PRODUCTION" ]]; then
        log_info "Production deployment cancelled"
        return 0
    fi
    
    cd "$ROOT_DIR"
    
    log_step "Merging to main branch"
    git checkout main
    git merge dev
    git push origin main
    
    log_step "Waiting for production deployment"
    log_info "Monitoring deployment at: https://github.com/admin-renaissa/RenBooks/actions"
    
    log_success "Production deployment initiated"
}

test_local_environment() {
    log_header "Testing Local Environment"
    
    cd "$ROOT_DIR"
    
    log_step "Testing database connection"
    if curl -f http://localhost:4000/api/health >/dev/null 2>&1; then
        log_success "Backend health check passed"
    else
        log_error "Backend health check failed"
        return 1
    fi
    
    log_step "Testing frontend"
    if curl -f http://localhost:5173 >/dev/null 2>&1; then
        log_success "Frontend is accessible"
    else
        log_error "Frontend is not accessible"
        return 1
    fi
    
    log_step "Testing database"
    if docker exec renbooks-db-1 pg_isready -U renbooks_dev_user -d renbooks_dev_db >/dev/null 2>&1; then
        log_success "Database is healthy"
    else
        log_error "Database health check failed"
        return 1
    fi
    
    log_success "All local tests passed"
}

main() {
    log_header "RENBOOKS FRESH DEPLOYMENT"
    log_info "Environment: $ENVIRONMENT"
    log_info "Skip cleanup: $SKIP_CLEANUP"
    log_info "Skip local: $SKIP_LOCAL"
    log_info "Skip staging: $SKIP_STAGING"
    log_info "Skip production: $SKIP_PROD"
    
    cd "$ROOT_DIR"
    
    # Check prerequisites
    check_prerequisites
    
    # Cleanup phase
    if [[ "$SKIP_CLEANUP" == "false" ]]; then
        cleanup_local_resources
        cleanup_aws_environments
    else
        log_info "Skipping cleanup phase"
    fi
    
    # Local environment setup
    if [[ "$SKIP_LOCAL" == "false" && ("$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "local") ]]; then
        setup_local_environment
        test_local_environment
    fi
    
    # Staging deployment
    if [[ "$SKIP_STAGING" == "false" && ("$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "staging") ]]; then
        deploy_to_staging
    fi
    
    # Production deployment
    if [[ "$SKIP_PROD" == "false" && ("$ENVIRONMENT" == "all" || "$ENVIRONMENT" == "prod") ]]; then
        deploy_to_production
    fi
    
    log_header "DEPLOYMENT COMPLETE"
    log_success "Fresh deployment completed successfully!"
    
    if [[ "$SKIP_LOCAL" == "false" ]]; then
        log_info "Local environment:"
        log_info "  Frontend: http://localhost:5173"
        log_info "  Backend: http://localhost:4000"
        log_info "  Database: localhost:5432"
    fi
    
    if [[ "$SKIP_STAGING" == "false" ]]; then
        log_info "Staging environment: Check GitHub Actions for status"
    fi
    
    if [[ "$SKIP_PROD" == "false" ]]; then
        log_info "Production environment: Check GitHub Actions for status"
    fi
}

# Check if GITHUB_TOKEN is set for GitHub API calls
if [[ -z "${GITHUB_TOKEN:-}" ]]; then
    log_warning "GITHUB_TOKEN not set. Some GitHub API features may not work."
    log_info "Set GITHUB_TOKEN environment variable for full functionality."
fi

main "$@"
