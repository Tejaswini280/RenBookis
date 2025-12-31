#!/usr/bin/env bash
set -euo pipefail

# 🏠 **LOCAL DEVELOPMENT DEPLOYMENT SCRIPT**
# 
# This script sets up a fresh local development environment:
# 1. Cleans existing local resources
# 2. Installs dependencies
# 3. Sets up environment files
# 4. Starts Docker services
# 5. Runs database migrations and seeding
# 6. Tests the environment
#
# Usage:
#   scripts/deploy-local.sh [--cleanup] [--skip-tests]
#
# Examples:
#   scripts/deploy-local.sh                    # Full local setup
#   scripts/deploy-local.sh --cleanup         # Clean first, then setup
#   scripts/deploy-local.sh --skip-tests      # Setup without testing

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Default values
CLEANUP=false
SKIP_TESTS=false

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --cleanup)
            CLEANUP=true
            shift
            ;;
        --skip-tests)
            SKIP_TESTS=true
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
    
    command -v docker >/dev/null 2>&1 || missing_tools+=("docker")
    command -v docker-compose >/dev/null 2>&1 || missing_tools+=("docker-compose")
    command -v node >/dev/null 2>&1 || missing_tools+=("node")
    command -v npm >/dev/null 2>&1 || missing_tools+=("npm")
    
    if [[ ${#missing_tools[@]} -gt 0 ]]; then
        log_error "Missing required tools: ${missing_tools[*]}"
        log_info "Please install the missing tools and try again"
        exit 1
    fi
    
    # Check Docker is running
    if ! docker info >/dev/null 2>&1; then
        log_error "Docker is not running. Please start Docker and try again."
        exit 1
    fi
    
    log_success "All prerequisites satisfied"
}

cleanup_local_resources() {
    log_header "Cleaning Local Resources"
    
    cd "$ROOT_DIR"
    
    log_step "Stopping existing containers"
    docker-compose -f docker-compose.dev.yml down -v --remove-orphans 2>/dev/null || true
    docker-compose down -v --remove-orphans 2>/dev/null || true
    
    log_step "Removing project images"
    docker rmi $(docker images -q renbooks* 2>/dev/null) 2>/dev/null || true
    docker rmi $(docker images -q postgres:15-alpine 2>/dev/null) 2>/dev/null || true
    docker rmi $(docker images -q redis:7-alpine 2>/dev/null) 2>/dev/null || true
    
    log_step "Cleaning Docker system"
    docker system prune -f --volumes
    
    log_step "Removing node_modules"
    rm -rf node_modules package-lock.json
    rm -rf server/node_modules server/package-lock.json
    
    log_step "Removing build artifacts"
    rm -rf dist
    rm -rf server/dist
    
    log_success "Local resources cleaned"
}

install_dependencies() {
    log_header "Installing Dependencies"
    
    cd "$ROOT_DIR"
    
    log_step "Installing frontend dependencies"
    npm install
    
    log_step "Installing backend dependencies"
    cd server && npm install && cd ..
    
    log_success "Dependencies installed"
}

setup_environment_files() {
    log_header "Setting Up Environment Files"
    
    cd "$ROOT_DIR"
    
    log_step "Setting up frontend environment"
    if [[ ! -f .env ]]; then
        cp docs/env.development.example .env
        log_info "Created .env file from template"
    else
        log_info ".env file already exists"
    fi
    
    log_step "Setting up backend environment"
    if [[ ! -f server/.env ]]; then
        cp docs/env.development.example server/.env
        log_info "Created server/.env file from template"
    else
        log_info "server/.env file already exists"
    fi
    
    log_success "Environment files configured"
}

start_services() {
    log_header "Starting Services"
    
    cd "$ROOT_DIR"
    
    log_step "Starting Docker services"
    docker-compose -f docker-compose.dev.yml up -d
    
    log_step "Waiting for services to be ready"
    log_info "Waiting for database to be ready..."
    
    local max_attempts=60
    local attempt=1
    
    while [[ $attempt -le $max_attempts ]]; do
        if docker exec renbooks-db-1 pg_isready -U renbooks_dev_user -d renbooks_dev_db >/dev/null 2>&1; then
            log_success "Database is ready"
            break
        fi
        
        if [[ $attempt -eq $max_attempts ]]; then
            log_error "Database failed to start within timeout"
            exit 1
        fi
        
        log_info "Waiting for database... (attempt $attempt/$max_attempts)"
        sleep 5
        ((attempt++))
    done
    
    log_step "Waiting for Redis to be ready"
    sleep 10
    
    log_success "All services started"
}

setup_database() {
    log_header "Setting Up Database"
    
    cd "$ROOT_DIR/server"
    
    log_step "Generating Prisma client"
    npx prisma generate
    
    log_step "Running database migrations"
    npx prisma migrate deploy
    
    log_step "Seeding database"
    npm run seed || {
        log_warning "Database seeding failed (may already be seeded)"
    }
    
    cd "$ROOT_DIR"
    log_success "Database setup complete"
}

test_environment() {
    log_header "Testing Environment"
    
    cd "$ROOT_DIR"
    
    log_step "Testing database connection"
    local db_attempts=0
    while [[ $db_attempts -lt 10 ]]; do
        if docker exec renbooks-db-1 pg_isready -U renbooks_dev_user -d renbooks_dev_db >/dev/null 2>&1; then
            log_success "Database connection test passed"
            break
        fi
        sleep 2
        ((db_attempts++))
    done
    
    if [[ $db_attempts -eq 10 ]]; then
        log_error "Database connection test failed"
        return 1
    fi
    
    log_step "Testing backend API"
    local api_attempts=0
    while [[ $api_attempts -lt 30 ]]; do
        if curl -f http://localhost:4000/api/health >/dev/null 2>&1; then
            log_success "Backend API test passed"
            break
        fi
        sleep 2
        ((api_attempts++))
    done
    
    if [[ $api_attempts -eq 30 ]]; then
        log_error "Backend API test failed"
        return 1
    fi
    
    log_step "Testing frontend"
    local frontend_attempts=0
    while [[ $frontend_attempts -lt 30 ]]; do
        if curl -f http://localhost:5173 >/dev/null 2>&1; then
            log_success "Frontend test passed"
            break
        fi
        sleep 2
        ((frontend_attempts++))
    done
    
    if [[ $frontend_attempts -eq 30 ]]; then
        log_error "Frontend test failed"
        return 1
    fi
    
    log_success "All environment tests passed"
}

show_status() {
    log_header "Local Environment Status"
    
    log_info "Services:"
    docker-compose -f docker-compose.dev.yml ps
    
    log_info "Access URLs:"
    log_info "  Frontend: http://localhost:5173"
    log_info "  Backend API: http://localhost:4000"
    log_info "  Database: localhost:5432"
    log_info "  Redis: localhost:6380"
    
    log_info "Useful commands:"
    log_info "  View logs: docker-compose -f docker-compose.dev.yml logs -f"
    log_info "  Stop services: docker-compose -f docker-compose.dev.yml down"
    log_info "  Restart services: docker-compose -f docker-compose.dev.yml restart"
}

main() {
    log_header "RENBOOKS LOCAL DEPLOYMENT"
    log_info "Cleanup: $CLEANUP"
    log_info "Skip tests: $SKIP_TESTS"
    
    cd "$ROOT_DIR"
    
    # Check prerequisites
    check_prerequisites
    
    # Cleanup if requested
    if [[ "$CLEANUP" == "true" ]]; then
        cleanup_local_resources
    fi
    
    # Install dependencies
    install_dependencies
    
    # Setup environment files
    setup_environment_files
    
    # Start services
    start_services
    
    # Setup database
    setup_database
    
    # Test environment
    if [[ "$SKIP_TESTS" == "false" ]]; then
        test_environment
    fi
    
    # Show status
    show_status
    
    log_header "LOCAL DEPLOYMENT COMPLETE"
    log_success "Local development environment is ready!"
}

main "$@"
