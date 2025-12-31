#!/usr/bin/env bash
set -euo pipefail

# Deploy RenBooks to AWS dev environment
# Usage:
#   scripts/deploy-dev.sh [--cleanup] [--skip-terraform]
#
# Options:
#   --cleanup      Clean up existing resources before deploying
#   --skip-terraform Skip Terraform infrastructure deployment

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
ENV_DIR="$ROOT_DIR/infra/envs/dev"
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

check_prerequisites() {
    log_info "Checking prerequisites..."
    
    # Check if required tools are installed
    command -v terraform >/dev/null 2>&1 || { log_error "terraform is required but not installed"; exit 1; }
    command -v aws >/dev/null 2>&1 || { log_error "aws cli is required but not installed"; exit 1; }
    command -v docker >/dev/null 2>&1 || { log_warning "docker is not installed - skipping local build tests"; }
    
    # Check AWS credentials with profile
    export AWS_PROFILE="$AWS_PROFILE"
    if ! aws sts get-caller-identity >/dev/null 2>&1; then
        log_error "AWS credentials not configured or invalid for profile $AWS_PROFILE"
        log_info "Please run: aws configure --profile $AWS_PROFILE"
        exit 1
    fi
    
    log_success "Prerequisites check passed"
}

cleanup_resources() {
    log_info "Cleaning up existing resources..."
    
    cd "$ENV_DIR"
    
    if [[ ! -f backend.conf ]]; then
        log_error "backend.conf missing in $ENV_DIR"
        exit 1
    fi
    
    terraform init -backend-config=backend.conf -upgrade
    
    log_warning "Destroying existing infrastructure..."
    terraform destroy -auto-approve \
        -var "aws_region=$AWS_REGION" \
        -var "github_org=dummy" \
        -var "github_repo=dummy" \
        -var "server_image=dummy" \
        -var "receipts_bucket=" || {
        log_error "Terraform destroy failed"
        exit 1
    }
    
    log_success "Cleanup completed"
}

deploy_infrastructure() {
    log_info "Deploying infrastructure..."
    
    cd "$ENV_DIR"
    
    terraform init -backend-config=backend.conf -upgrade
    
    # Get the current git SHA for the server image
    GIT_SHA=$(git rev-parse HEAD)
    SERVER_IMAGE="489407728240.dkr.ecr.ap-south-1.amazonaws.com/renbooks-staging-server:$GIT_SHA"
    
    log_info "Using server image: $SERVER_IMAGE"
    
    terraform plan -input=false -out=tfplan \
        -var "aws_region=$AWS_REGION" \
        -var "github_org=admin-renaissa" \
        -var "github_repo=RenBooks" \
        -var "server_image=$SERVER_IMAGE" \
        -var "receipts_bucket=renbooks-staging-receipts"
    
    terraform apply -input=false -auto-approve tfplan
    
    log_success "Infrastructure deployed successfully"
}

build_and_push_images() {
    log_info "Building and pushing Docker images..."
    
    cd "$ROOT_DIR"
    
    # Get ECR repository URLs from Terraform output
    cd "$ENV_DIR"
    ECR_SERVER_URL=$(terraform output -raw ecr_server 2>/dev/null || echo "")
    ECR_WEB_URL=$(terraform output -raw ecr_web 2>/dev/null || echo "")
    
    if [[ -z "$ECR_SERVER_URL" ]]; then
        log_error "Could not get ECR server URL from Terraform output"
        exit 1
    fi
    
    cd "$ROOT_DIR"
    
    # Login to ECR
    aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "$ECR_SERVER_URL"
    
    # Build and push server image
    GIT_SHA=$(git rev-parse HEAD)
    log_info "Building server image..."
    docker buildx build --platform linux/amd64 -t "$ECR_SERVER_URL:$GIT_SHA" ./server
    docker push "$ECR_SERVER_URL:$GIT_SHA"
    
    # Build and push web image
    if [[ -n "$ECR_WEB_URL" ]]; then
        log_info "Building web image..."
        docker buildx build --platform linux/amd64 -t "$ECR_WEB_URL:$GIT_SHA" .
        docker push "$ECR_WEB_URL:$GIT_SHA"
    fi
    
    log_success "Images built and pushed successfully"
}

deploy_application() {
    log_info "Deploying application..."
    
    cd "$ENV_DIR"
    
    # Force new ECS deployment
    CLUSTER_NAME=$(terraform output -raw ecs_cluster 2>/dev/null || echo "")
    SERVICE_NAME=$(terraform output -raw ecs_service 2>/dev/null || echo "")
    
    if [[ -n "$CLUSTER_NAME" && -n "$SERVICE_NAME" ]]; then
        aws ecs update-service --cluster "$CLUSTER_NAME" --service "$SERVICE_NAME" --force-new-deployment
        aws ecs wait services-stable --cluster "$CLUSTER_NAME" --services "$SERVICE_NAME"
        log_success "Application deployed successfully"
    else
        log_warning "Could not get ECS cluster/service names from Terraform output"
    fi
}

main() {
    cd "$ROOT_DIR"
    
    log_info "Starting RenBooks dev deployment..."
    
    CLEANUP=false
    SKIP_TERRAFORM=false
    
    while [[ $# -gt 0 ]]; do
        case $1 in
            --cleanup)
                CLEANUP=true
                shift
                ;;
            --skip-terraform)
                SKIP_TERRAFORM=true
                shift
                ;;
            *)
                log_error "Unknown option: $1"
                exit 1
                ;;
        esac
    done
    
    check_prerequisites
    
    if [[ "$CLEANUP" == "true" ]]; then
        cleanup_resources
    fi
    
    if [[ "$SKIP_TERRAFORM" == "false" ]]; then
        deploy_infrastructure
        build_and_push_images
        deploy_application
    fi
    
    log_success "Deployment completed successfully!"
    
    # Show outputs
    cd "$ENV_DIR"
    log_info "Deployment outputs:"
    terraform output || true
}

main "$@"
