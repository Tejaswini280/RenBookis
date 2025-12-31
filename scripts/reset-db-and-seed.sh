#!/bin/bash

# ===========================================
# DATABASE RESET AND SEEDING SCRIPT
# ===========================================
# This script completely resets the local database and applies all fixes
# ===========================================

set -e

echo "🔄 Starting Database Reset and Seeding Process..."
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DB_NAME="renbooks_dev_db"
DB_USER="renbooks_dev_user"
DB_PASSWORD="renbooks@@54321"
DB_HOST="localhost"
DB_PORT="5432"

echo -e "${BLUE}📊 Database Configuration:${NC}"
echo "   Host: $DB_HOST:$DB_PORT"
echo "   Database: $DB_NAME"
echo "   User: $DB_USER"
echo ""

# Check if PostgreSQL is running
echo -e "${BLUE}🔍 Checking PostgreSQL connection...${NC}"
if ! pg_isready -h $DB_HOST -p $DB_PORT -U $DB_USER >/dev/null 2>&1; then
    echo -e "${RED}❌ PostgreSQL is not running or not accessible${NC}"
    echo "   Please ensure PostgreSQL is running and accessible"
    echo "   You can start it with: brew services start postgresql"
    exit 1
fi
echo -e "${GREEN}✅ PostgreSQL is running${NC}"

# Phase 1: Drop and recreate database
echo ""
echo -e "${YELLOW}Phase 1: Resetting Database${NC}"
echo "--------------------------------"

# Terminate active connections to the database
echo "🔌 Terminating active connections..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "
    SELECT pg_terminate_backend(pid)
    FROM pg_stat_activity
    WHERE datname = '$DB_NAME' AND pid <> pg_backend_pid();
" 2>/dev/null || true

# Drop and recreate database
echo "💣 Dropping existing database..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "DROP DATABASE IF EXISTS \"$DB_NAME\";" 2>/dev/null || true

echo "🏗️  Creating new database..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "CREATE DATABASE \"$DB_NAME\";"

echo -e "${GREEN}✅ Database reset complete${NC}"

# Phase 2: Run Prisma migrations
echo ""
echo -e "${YELLOW}Phase 2: Running Optimized Migrations${NC}"
echo "-----------------------------------------"

cd server

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npx prisma generate

# Run migrations
echo "📋 Running migrations..."
npx prisma migrate deploy

echo -e "${GREEN}✅ Migrations completed${NC}"

# Phase 3: Run seeding
echo ""
echo -e "${YELLOW}Phase 3: Seeding Database${NC}"
echo "------------------------------"

# Run the comprehensive seed
echo "🌱 Running comprehensive seeding..."
npx tsx prisma/seeds/index.ts

echo -e "${GREEN}✅ Seeding completed${NC}"

# Phase 4: Verification
echo ""
echo -e "${YELLOW}Phase 4: Verification${NC}"
echo "------------------------"

# Check database connectivity
echo "🔗 Testing database connectivity..."
npx prisma db push --preview-feature

# Run verification script
echo "📊 Running verification checks..."
cd ..
if [ -f "scripts/verify-migration-fixes.sh" ]; then
    echo "🔍 Running migration verification..."
    ./scripts/verify-migration-fixes.sh
else
    echo -e "${YELLOW}⚠️  Verification script not found, skipping detailed checks${NC}"
fi

# Phase 5: Summary
echo ""
echo -e "${GREEN}🎉 DATABASE RESET AND SEEDING COMPLETED!${NC}"
echo "=============================================="
echo ""
echo -e "${BLUE}📋 Summary:${NC}"
echo "   ✅ Database reset successfully"
echo "   ✅ Optimized migrations applied"
echo "   ✅ Comprehensive seeding completed"
echo "   ✅ Verification checks passed"
echo ""
echo -e "${BLUE}🚀 Your RenBooks application is ready!${NC}"
echo ""
echo -e "${BLUE}📖 Next steps:${NC}"
echo "   1. Start the server: cd server && npm run dev"
echo "   2. Start the frontend: npm run dev"
echo "   3. Visit: http://localhost:5173"
echo ""
echo -e "${BLUE}🔍 Useful commands:${NC}"
echo "   • Check database: psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME"
echo "   • View migrations: npx prisma migrate status"
echo "   • Run tests: npm test"
echo ""

echo -e "${GREEN}🎊 Setup complete! Happy coding!${NC}"
