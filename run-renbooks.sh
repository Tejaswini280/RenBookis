#!/bin/bash

# RenBooks Application Management Script
# Manages frontend, backend, database, and Redis services

set -e

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default ports
FRONTEND_PORT=5173
BACKEND_PORT=4000
REDIS_PORT=6379
POSTGRES_PORT=5432

# Project directories
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$PROJECT_ROOT"
BACKEND_DIR="$PROJECT_ROOT/server"

# Log functions
log_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

log_success() {
    echo -e "${GREEN}✓${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

log_error() {
    echo -e "${RED}✗${NC} $1"
}

# Check if port is in use
is_port_in_use() {
    local port=$1
    lsof -i :$port >/dev/null 2>&1
}

# Kill process on port
kill_port() {
    local port=$1
    if is_port_in_use $port; then
        log_warning "Port $port is in use. Killing process..."
        lsof -ti :$port | xargs kill -9 2>/dev/null || true
        sleep 1
        log_success "Port $port freed"
    fi
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."
    
    local missing_deps=()
    
    if ! command_exists node; then
        missing_deps+=("node")
    fi
    
    if ! command_exists npm; then
        missing_deps+=("npm")
    fi
    
    if ! command_exists psql && ! command_exists docker; then
        log_warning "Neither PostgreSQL nor Docker found. Will attempt Docker setup."
    fi
    
    if ! command_exists redis-cli && ! command_exists docker; then
        log_warning "Neither Redis nor Docker found. Will attempt Docker setup."
    fi
    
    if [ ${#missing_deps[@]} -ne 0 ]; then
        log_error "Missing required dependencies: ${missing_deps[*]}"
        log_info "Please install missing dependencies and try again."
        exit 1
    fi
    
    log_success "All prerequisites met"
}

# Setup function
setup() {
    log_info "Setting up RenBooks..."
    
    check_prerequisites
    
    # Setup frontend
    log_info "Installing frontend dependencies..."
    cd "$FRONTEND_DIR"
    npm install --legacy-peer-deps
    log_success "Frontend dependencies installed"

    # Setup backend
    log_info "Installing backend dependencies..."
    cd "$BACKEND_DIR"
    npm install --legacy-peer-deps
    log_success "Backend dependencies installed"
    
    # Check for .env files
    if [ ! -f "$FRONTEND_DIR/.env" ]; then
        log_warning "Frontend .env file not found"
        if [ -f "$FRONTEND_DIR/docs/env.example" ]; then
            log_info "Copying from docs/env.example..."
            cp "$FRONTEND_DIR/docs/env.example" "$FRONTEND_DIR/.env"
        fi
    fi
    
    if [ ! -f "$BACKEND_DIR/.env" ]; then
        log_warning "Backend .env file not found"
        if [ -f "$BACKEND_DIR/../docs/env.example" ]; then
            log_info "Copying from docs/env.example..."
            cp "$BACKEND_DIR/../docs/env.example" "$BACKEND_DIR/.env"
        fi
    fi
    
    # Setup database with Prisma
    log_info "Setting up database..."
    cd "$BACKEND_DIR"

    if [ -f "prisma/schema.prisma" ]; then
        log_info "Generating Prisma client..."
        npx prisma generate

        log_info "Syncing database schema..."
        # Try db push first (works better with existing databases)
        npx prisma db push --accept-data-loss || npx prisma migrate deploy || log_warning "Database sync may need manual review"

        log_info "Seeding database (if needed)..."
        # Try seeding, but don't fail if data already exists
        npm run db:seed 2>/dev/null || log_warning "Database seeding skipped (data may already exist)"

        log_success "Database setup complete"
    else
        log_warning "Prisma schema not found, skipping database setup"
    fi
    
    # Start Redis if available
    if command_exists redis-server; then
        log_info "Starting Redis..."
        redis-server --daemonize yes 2>/dev/null || log_warning "Redis may already be running"
        log_success "Redis started"
    elif command_exists docker; then
        log_info "Starting Redis with Docker..."
        docker run -d -p $REDIS_PORT:6379 --name renbooks-redis redis:alpine 2>/dev/null || log_warning "Redis container may already exist"
        log_success "Redis container started"
    fi
    
    log_success "Setup complete!"
    log_info "Run './run-renbooks.sh start' to start the application"
}

# Start function
start() {
    log_info "Starting RenBooks..."
    
    # Kill ports if already in use
    kill_port $FRONTEND_PORT
    kill_port $BACKEND_PORT
    
    # Check if Redis is running
    if ! redis-cli ping >/dev/null 2>&1; then
        log_info "Starting Redis..."
        if command_exists redis-server; then
            redis-server --daemonize yes
        elif command_exists docker; then
            docker start renbooks-redis 2>/dev/null || docker run -d -p $REDIS_PORT:6379 --name renbooks-redis redis:alpine
        fi
        sleep 2
    fi
    
    if redis-cli ping >/dev/null 2>&1; then
        log_success "Redis is running"
    else
        log_warning "Redis is not running. Some features may not work."
    fi
    
    # Check if PostgreSQL is accessible
    if [ -f "$BACKEND_DIR/.env" ]; then
        source "$BACKEND_DIR/.env" 2>/dev/null || true
        if [ -n "$DATABASE_URL" ]; then
            log_info "Database URL found in .env"
        else
            log_warning "DATABASE_URL not found in .env. Database may not be configured."
        fi
    fi
    
    # Start backend
    log_info "Starting backend server on port $BACKEND_PORT..."
    cd "$BACKEND_DIR"
    
    # Check if we should use npm or tsx directly
    if [ -f "package.json" ]; then
        npm run dev > "$PROJECT_ROOT/backend.log" 2>&1 &
        BACKEND_PID=$!
        echo $BACKEND_PID > "$PROJECT_ROOT/.backend.pid"
        log_success "Backend started (PID: $BACKEND_PID)"
    else
        log_error "Backend package.json not found"
        exit 1
    fi
    
    # Wait for backend to start
    log_info "Waiting for backend to be ready..."
    for i in {1..30}; do
        if curl -s http://localhost:$BACKEND_PORT/health >/dev/null 2>&1; then
            log_success "Backend is ready"
            break
        fi
        sleep 1
        echo -n "."
    done
    echo ""
    
    # Start frontend
    log_info "Starting frontend server on port $FRONTEND_PORT..."
    cd "$FRONTEND_DIR"
    
    npm run dev > "$PROJECT_ROOT/frontend.log" 2>&1 &
    FRONTEND_PID=$!
    echo $FRONTEND_PID > "$PROJECT_ROOT/.frontend.pid"
    log_success "Frontend started (PID: $FRONTEND_PID)"
    
    # Wait a bit for frontend to start
    sleep 3
    
    echo ""
    log_success "🚀 RenBooks is running!"
    echo ""
    log_info "Frontend: http://localhost:$FRONTEND_PORT"
    log_info "Backend:  http://localhost:$BACKEND_PORT"
    log_info "Health:   http://localhost:$BACKEND_PORT/health"
    echo ""
    log_info "Logs:"
    log_info "  Frontend: tail -f $PROJECT_ROOT/frontend.log"
    log_info "  Backend:  tail -f $PROJECT_ROOT/backend.log"
    echo ""
    log_info "To stop: ./run-renbooks.sh stop"
    echo ""
}

# Stop function
stop() {
    log_info "Stopping RenBooks..."
    
    # Kill frontend
    if [ -f "$PROJECT_ROOT/.frontend.pid" ]; then
        FRONTEND_PID=$(cat "$PROJECT_ROOT/.frontend.pid")
        if ps -p $FRONTEND_PID > /dev/null 2>&1; then
            log_info "Stopping frontend (PID: $FRONTEND_PID)..."
            kill $FRONTEND_PID 2>/dev/null || true
            sleep 1
            kill -9 $FRONTEND_PID 2>/dev/null || true
            log_success "Frontend stopped"
        fi
        rm "$PROJECT_ROOT/.frontend.pid"
    fi
    
    # Kill backend
    if [ -f "$PROJECT_ROOT/.backend.pid" ]; then
        BACKEND_PID=$(cat "$PROJECT_ROOT/.backend.pid")
        if ps -p $BACKEND_PID > /dev/null 2>&1; then
            log_info "Stopping backend (PID: $BACKEND_PID)..."
            kill $BACKEND_PID 2>/dev/null || true
            sleep 1
            kill -9 $BACKEND_PID 2>/dev/null || true
            log_success "Backend stopped"
        fi
        rm "$PROJECT_ROOT/.backend.pid"
    fi
    
    # Kill any remaining processes on ports
    kill_port $FRONTEND_PORT
    kill_port $BACKEND_PORT
    
    # Stop Redis if it was started by this script
    if command_exists docker && docker ps | grep -q renbooks-redis; then
        log_info "Stopping Redis container..."
        docker stop renbooks-redis >/dev/null 2>&1 || true
        log_success "Redis stopped"
    fi
    
    log_success "RenBooks stopped"
}

# Clean function
clean() {
    log_info "Cleaning up RenBooks resources..."
    
    # Stop everything first
    stop
    
    # Clean frontend
    log_info "Cleaning frontend..."
    cd "$FRONTEND_DIR"
    rm -rf node_modules dist .vite frontend.log 2>/dev/null || true
    log_success "Frontend cleaned"
    
    # Clean backend
    log_info "Cleaning backend..."
    cd "$BACKEND_DIR"
    rm -rf node_modules dist backend.log 2>/dev/null || true
    log_success "Backend cleaned"
    
    # Clean log files
    rm -f "$PROJECT_ROOT/frontend.log" "$PROJECT_ROOT/backend.log" 2>/dev/null || true
    
    # Remove Docker containers if they exist
    if command_exists docker; then
        log_info "Removing Docker containers..."
        docker rm -f renbooks-redis 2>/dev/null || true
        docker rm -f renbooks-postgres 2>/dev/null || true
        log_success "Docker containers removed"
    fi
    
    # Ask about database cleanup
    read -p "$(echo -e ${YELLOW})⚠ Do you want to clean the database? This will delete all data! (y/N): $(echo -e ${NC})" -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        log_info "Cleaning database..."
        cd "$BACKEND_DIR"
        rm -rf prisma/migrations/.migration_lock 2>/dev/null || true
        log_warning "Database cleanup requested. Run migrations again after setup."
    fi
    
    log_success "Cleanup complete!"
    log_info "Run './run-renbooks.sh setup' to set up the application again"
}

# Status function
status() {
    log_info "RenBooks Status"
    echo ""
    
    # Check frontend
    if [ -f "$PROJECT_ROOT/.frontend.pid" ]; then
        FRONTEND_PID=$(cat "$PROJECT_ROOT/.frontend.pid")
        if ps -p $FRONTEND_PID > /dev/null 2>&1; then
            log_success "Frontend: Running (PID: $FRONTEND_PID)"
        else
            log_error "Frontend: Stopped (stale PID file)"
        fi
    else
        log_warning "Frontend: Not running"
    fi
    
    # Check backend
    if [ -f "$PROJECT_ROOT/.backend.pid" ]; then
        BACKEND_PID=$(cat "$PROJECT_ROOT/.backend.pid")
        if ps -p $BACKEND_PID > /dev/null 2>&1; then
            log_success "Backend: Running (PID: $BACKEND_PID)"
        else
            log_error "Backend: Stopped (stale PID file)"
        fi
    else
        log_warning "Backend: Not running"
    fi
    
    # Check Redis
    if redis-cli ping >/dev/null 2>&1; then
        log_success "Redis: Running"
    else
        log_warning "Redis: Not running"
    fi
    
    # Check ports
    echo ""
    log_info "Port Status:"
    is_port_in_use $FRONTEND_PORT && log_success "Port $FRONTEND_PORT: In use" || log_warning "Port $FRONTEND_PORT: Free"
    is_port_in_use $BACKEND_PORT && log_success "Port $BACKEND_PORT: In use" || log_warning "Port $BACKEND_PORT: Free"
    is_port_in_use $REDIS_PORT && log_success "Port $REDIS_PORT: In use" || log_warning "Port $REDIS_PORT: Free"
    
    echo ""
}

# Show usage
usage() {
    echo "RenBooks Application Management Script"
    echo ""
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  setup    - Install dependencies and configure the application"
    echo "  start    - Start frontend, backend, and required services"
    echo "  stop     - Stop all running services"
    echo "  clean    - Clean up all resources (node_modules, logs, etc.)"
    echo "  status   - Show status of all services"
    echo "  restart  - Stop and start the application"
    echo "  logs     - Show application logs"
    echo "  help     - Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 setup          # First time setup"
    echo "  $0 start          # Start the application"
    echo "  $0 stop           # Stop the application"
    echo "  $0 status         # Check status"
    echo "  $0 clean          # Clean everything"
    echo ""
}

# Show logs
show_logs() {
    log_info "Showing application logs (Ctrl+C to exit)..."
    echo ""
    
    if [ -f "$PROJECT_ROOT/frontend.log" ] && [ -f "$PROJECT_ROOT/backend.log" ]; then
        tail -f "$PROJECT_ROOT/frontend.log" "$PROJECT_ROOT/backend.log"
    elif [ -f "$PROJECT_ROOT/frontend.log" ]; then
        tail -f "$PROJECT_ROOT/frontend.log"
    elif [ -f "$PROJECT_ROOT/backend.log" ]; then
        tail -f "$PROJECT_ROOT/backend.log"
    else
        log_warning "No log files found"
    fi
}

# Main script
case "${1:-}" in
    setup)
        setup
        ;;
    start)
        start
        ;;
    stop)
        stop
        ;;
    clean)
        clean
        ;;
    status)
        status
        ;;
    restart)
        stop
        sleep 2
        start
        ;;
    logs)
        show_logs
        ;;
    help|--help|-h)
        usage
        ;;
    *)
        log_error "Invalid command: ${1:-}"
        echo ""
        usage
        exit 1
        ;;
esac

exit 0

