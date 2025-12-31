#!/bin/bash

# RenBooks Local Database Reset Script
# This script completely resets the local PostgreSQL database:
# 1. Stops and removes existing database container
# 2. Removes database volume (clean slate)
# 3. Starts fresh database container
# 4. Runs database migrations
# 5. Seeds the database with initial data

set -e

echo "🔄 RenBooks Local Database Reset"
echo "==============================="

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

log_step() {
    echo -e "${YELLOW}[STEP]${NC} $1"
}

# Check if Docker is running
log_step "Checking Docker status..."
if ! docker info > /dev/null 2>&1; then
    log_error "Docker is not running. Please start Docker and try again."
    exit 1
fi
log_success "Docker is running"

# Check if docker-compose.dev.yml exists
if [[ ! -f "docker-compose.dev.yml" ]]; then
    log_error "docker-compose.dev.yml not found. Please run this script from the project root."
    exit 1
fi

# Stop and remove existing database container
log_step "Stopping and removing existing database container..."
docker-compose -f docker-compose.dev.yml down db 2>/dev/null || true

# Remove database volume to ensure clean slate
log_step "Removing database volume for clean reset..."
docker volume rm $(docker volume ls -q | grep pgdata_staging) 2>/dev/null || true

# Start fresh database container
log_step "Starting fresh database container..."
docker-compose -f docker-compose.dev.yml up -d db

# Wait for database to be ready
log_step "Waiting for database to be ready..."
max_attempts=30
attempt=1

while [[ $attempt -le $max_attempts ]]; do
    log_info "Checking database health... (attempt $attempt/$max_attempts)"

    if docker-compose -f docker-compose.dev.yml exec -T db pg_isready -U renbooks_dev_user -d renbooks_dev_db > /dev/null 2>&1; then
        log_success "Database is ready!"
        break
    fi

    if [[ $attempt -eq $max_attempts ]]; then
        log_error "Database failed to start within $(($max_attempts * 2)) seconds"
        log_info "You can check the logs with: docker-compose -f docker-compose.dev.yml logs db"
        exit 1
    fi

    sleep 2
    ((attempt++))
done

# Test database connection
log_step "Testing database connection..."
if docker-compose -f docker-compose.dev.yml exec -T db psql -U renbooks_dev_user -d renbooks_dev_db -c "SELECT version();" > /dev/null 2>&1; then
    log_success "Database connection successful!"
else
    log_error "Database connection failed"
    exit 1
fi

# Navigate to server directory
cd server

# Generate Prisma client
log_step "Generating Prisma client..."
if npx prisma generate > /dev/null 2>&1; then
    log_success "Prisma client generated"
else
    log_error "Failed to generate Prisma client"
    exit 1
fi

# Run database migrations
log_step "Running database migrations..."
if npx prisma migrate deploy > /dev/null 2>&1; then
    log_success "Database migrations completed"
else
    log_error "Database migrations failed"
    log_info "You can run migrations manually with: cd server && npx prisma migrate deploy"
    exit 1
fi

# Seed the database
log_step "Seeding database with initial data..."
if npm run db:seed > /dev/null 2>&1; then
    log_success "Database seeded successfully"
else
    log_warning "Database seeding failed (may already be seeded)"
    log_info "You can seed manually with: cd server && npm run db:seed"
fi

# Return to project root
cd ..

echo ""
log_success "🎉 Database reset complete!"
echo ""
echo "Database Details:"
echo "  Host: localhost"
echo "  Port: 5432"
echo "  Database: renbooks_dev_db"
echo "  Username: renbooks_dev_user"
echo "  Password: renbooks@@54321"
echo ""
echo "Connection URL:"
echo "  postgresql://renbooks_dev_user:renbooks@@54321@localhost:5432/renbooks_dev_db?schema=public"
echo ""
echo "Next steps:"
echo "1. Start the backend: cd server && npm run dev"
echo "2. Start the frontend: npm run dev"
echo "3. Or start everything with: docker-compose -f docker-compose.dev.yml up"
echo ""
echo "To stop the database: docker-compose -f docker-compose.dev.yml down db"
echo "To view database logs: docker-compose -f docker-compose.dev.yml logs db"
echo ""
echo "Useful Prisma commands:"
echo "  Generate client: cd server && npx prisma generate"
echo "  Create migration: cd server && npx prisma migrate dev --name <migration_name>"
echo "  View database: cd server && npx prisma studio"
echo "  Reset database: cd server && npx prisma migrate reset"
