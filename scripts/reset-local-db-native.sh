#!/bin/bash

# RenBooks Local Database Reset Script (Native PostgreSQL)
# This script resets the local PostgreSQL database using native psql:
# 1. Drops existing database (if exists)
# 2. Creates new database
# 3. Runs database migrations
# 4. Seeds the database with initial data

set -e

echo "🔄 RenBooks Local Database Reset (Native PostgreSQL)"
echo "==================================================="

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

# Check if PostgreSQL is installed and running
log_step "Checking PostgreSQL status..."
if ! command -v psql > /dev/null 2>&1; then
    log_error "PostgreSQL client (psql) is not installed or not in PATH"
    exit 1
fi

# Try to connect to PostgreSQL
if ! psql -h localhost -U $(whoami) -d postgres -c "SELECT 1;" > /dev/null 2>&1; then
    log_error "Cannot connect to PostgreSQL. Please ensure PostgreSQL is running and you have proper permissions."
    log_info "You may need to start PostgreSQL service or check your connection settings."
    exit 1
fi
log_success "PostgreSQL is accessible"

# Database configuration
DB_NAME="renbooks_dev_db"
DB_USER=$(whoami)

# Terminate active connections to the database
log_step "Terminating active connections to $DB_NAME..."
psql -h localhost -U $DB_USER -d postgres -c "
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = '$DB_NAME' AND pid <> pg_backend_pid();
" > /dev/null 2>&1 || true
log_success "Active connections terminated"

# Drop existing database
log_step "Dropping existing database (if exists)..."
psql -h localhost -U $DB_USER -d postgres -c "DROP DATABASE IF EXISTS $DB_NAME;" > /dev/null 2>&1
log_success "Database dropped (if it existed)"

# Create new database
log_step "Creating new database..."
psql -h localhost -U $DB_USER -d postgres -c "CREATE DATABASE $DB_NAME;" > /dev/null 2>&1
log_success "Database created"

# Test database connection
log_step "Testing database connection..."
if psql -h localhost -U $DB_USER -d $DB_NAME -c "SELECT version();" > /dev/null 2>&1; then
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
    log_warning "Database seeding failed"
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
echo "  Database: $DB_NAME"
echo "  Username: $DB_USER"
echo ""
echo "Connection URL:"
echo "  postgresql://$DB_USER@localhost:5432/$DB_NAME?schema=public"
echo ""
echo "Next steps:"
echo "1. Start the backend: cd server && npm run dev"
echo "2. Start the frontend: npm run dev"
echo ""
echo "Useful Prisma commands:"
echo "  Generate client: cd server && npx prisma generate"
echo "  Create migration: cd server && npx prisma migrate dev --name <migration_name>"
echo "  View database: cd server && npx prisma studio"
echo "  Reset database: cd server && npx prisma migrate reset"
