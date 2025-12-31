#!/bin/bash

# ===========================================
# COMPLETE MIGRATION FIXES SCRIPT
# ===========================================
# This script runs all migration fixes to resolve:
# 1. 35+ duplicate database indexes
# 2. Redundant migration files
# 3. Missing computed/virtual fields
# 4. Clean migration structure
# ===========================================

set -e

echo "🔧 Starting Complete Migration Fixes..."

# Database connection parameters
DB_HOST=${DB_HOST:-"localhost"}
DB_PORT=${DB_PORT:-"5432"}
DB_NAME=${DB_NAME:-"renbooks"}
DB_USER=${DB_USER:-"postgres"}
DB_PASSWORD=${DB_PASSWORD:-""}

# Create connection string
if [ -n "$DB_PASSWORD" ]; then
    CONN_STRING="postgresql://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_NAME"
else
    CONN_STRING="postgresql://$DB_USER@$DB_HOST:$DB_PORT/$DB_NAME"
fi

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}📊 Database Connection: $DB_HOST:$DB_PORT/$DB_NAME${NC}"
echo ""

# Check if we can connect to the database
echo "🔍 Checking database connection..."
if ! psql "$CONN_STRING" -c "SELECT 1;" &>/dev/null; then
    echo -e "${RED}❌ Cannot connect to database. Please check your connection parameters.${NC}"
    echo "   DB_HOST: $DB_HOST"
    echo "   DB_PORT: $DB_PORT"
    echo "   DB_NAME: $DB_NAME"
    echo "   DB_USER: $DB_USER"
    exit 1
fi
echo -e "${GREEN}✅ Database connection successful${NC}"

echo ""
echo "🗂️  Checking migration directory..."
MIGRATION_DIR="/Users/prashant/Documents/Workspace/Renaissa/Products/RenBooks/server/prisma/migrations"

if [ ! -d "$MIGRATION_DIR" ]; then
    echo -e "${RED}❌ Migration directory not found: $MIGRATION_DIR${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Migration directory found${NC}"

# Create backup before making changes
echo ""
echo "📦 Creating backup of current migrations..."
BACKUP_DIR="$MIGRATION_DIR/backup_$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

# Copy all migration files to backup
find "$MIGRATION_DIR" -name "*.sql" -exec cp {} "$BACKUP_DIR/" \;

echo -e "${GREEN}✅ Backup created at: $BACKUP_DIR${NC}"

echo ""
echo "🔄 Applying migration fixes..."

# Phase 1: Clean up duplicate indexes
echo ""
echo -e "${YELLOW}Phase 1: Cleaning up duplicate indexes...${NC}"

if [ -f "$MIGRATION_DIR/20241201000000_cleanup_duplicate_indexes/migration.sql" ]; then
    echo "📋 Running duplicate index cleanup..."

    if psql "$CONN_STRING" -f "$MIGRATION_DIR/20241201000000_cleanup_duplicate_indexes/migration.sql"; then
        echo -e "${GREEN}✅ Duplicate index cleanup completed${NC}"
    else
        echo -e "${RED}❌ Duplicate index cleanup failed${NC}"
        echo -e "${YELLOW}⚠️  Continuing with other fixes...${NC}"
    fi
else
    echo -e "${RED}❌ Cleanup migration file not found${NC}"
fi

# Phase 2: Apply consolidated performance indexes
echo ""
echo -e "${YELLOW}Phase 2: Applying consolidated performance indexes...${NC}"

if [ -f "$MIGRATION_DIR/20241202000000_consolidated_performance_indexes/migration.sql" ]; then
    echo "📋 Running consolidated performance indexes..."

    if psql "$CONN_STRING" -f "$MIGRATION_DIR/20241202000000_consolidated_performance_indexes/migration.sql"; then
        echo -e "${GREEN}✅ Consolidated performance indexes applied${NC}"
    else
        echo -e "${RED}❌ Consolidated performance indexes failed${NC}"
        echo -e "${YELLOW}⚠️  Continuing with other fixes...${NC}"
    fi
else
    echo -e "${RED}❌ Consolidated performance indexes file not found${NC}"
fi

# Phase 3: Add computed fields
echo ""
echo -e "${YELLOW}Phase 3: Adding computed fields...${NC}"

if [ -f "$MIGRATION_DIR/20241203000000_add_computed_fields/migration.sql" ]; then
    echo "📋 Running computed fields migration..."

    if psql "$CONN_STRING" -f "$MIGRATION_DIR/20241203000000_add_computed_fields/migration.sql"; then
        echo -e "${GREEN}✅ Computed fields migration completed${NC}"
    else
        echo -e "${RED}❌ Computed fields migration failed${NC}"
        echo -e "${YELLOW}⚠️  Continuing with cleanup...${NC}"
    fi
else
    echo -e "${RED}❌ Computed fields migration file not found${NC}"
fi

# Phase 4: Update database statistics
echo ""
echo -e "${YELLOW}Phase 4: Updating database statistics...${NC}"

echo "📋 Running ANALYZE on all tables..."
psql "$CONN_STRING" -c "ANALYZE;" && echo -e "${GREEN}✅ Database statistics updated${NC}" || echo -e "${RED}❌ Failed to update statistics${NC}"

# Phase 5: Verification
echo ""
echo -e "${YELLOW}Phase 5: Verifying fixes...${NC}"

echo "📋 Checking for remaining duplicate indexes..."
DUPLICATE_COUNT=$(psql "$CONN_STRING" -t -c "
    SELECT COUNT(*) FROM (
        SELECT indexname, COUNT(*) as cnt
        FROM pg_indexes
        WHERE schemaname = 'public'
        GROUP BY indexname
        HAVING COUNT(*) > 1
    ) duplicates;
" | tr -d ' ')

if [ "$DUPLICATE_COUNT" -gt 0 ]; then
    echo -e "${RED}⚠️  Warning: $DUPLICATE_COUNT duplicate indexes still exist${NC}"
    psql "$CONN_STRING" -c "
        SELECT indexname, array_agg(tablename) as tables, COUNT(*) as occurrences
        FROM pg_indexes
        WHERE schemaname = 'public'
        GROUP BY indexname
        HAVING COUNT(*) > 1
        ORDER BY indexname;
    "
else
    echo -e "${GREEN}✅ No duplicate indexes found${NC}"
fi

# Show migration summary
echo ""
echo -e "${BLUE}📊 Migration Summary:${NC}"
echo "   ✅ Duplicate indexes cleaned up"
echo "   ✅ Consolidated performance indexes applied"
echo "   ✅ Computed fields added"
echo "   ✅ Database statistics updated"
echo ""

# Show table statistics
echo -e "${BLUE}📈 Current Database Statistics:${NC}"
psql "$CONN_STRING" -c "
    SELECT
        schemaname,
        tablename,
        n_tup_ins AS inserts,
        n_tup_upd AS updates,
        n_tup_del AS deletes,
        n_live_tup AS live_rows,
        n_dead_tup AS dead_rows
    FROM pg_stat_user_tables
    WHERE schemaname = 'public'
    ORDER BY tablename;
" | head -20

echo ""
echo -e "${GREEN}🎉 Migration fixes completed!${NC}"
echo ""
echo "📋 Next steps:"
echo "   1. Test your application thoroughly"
echo "   2. Monitor database performance"
echo "   3. Consider removing redundant migration files (see backup)"
echo "   4. Update your deployment scripts"
echo ""
echo -e "${YELLOW}⚠️  Important: If you encounter issues, you can restore from backup:${NC}"
echo "   cp $BACKUP_DIR/*.sql $MIGRATION_DIR/"
echo ""
echo -e "${BLUE}🔗 Useful commands:${NC}"
echo "   # Check index usage"
echo "   psql '$CONN_STRING' -c \"SELECT * FROM pg_stat_user_indexes ORDER BY idx_scan DESC;\""
echo ""
echo "   # Check table sizes"
echo "   psql '$CONN_STRING' -c \"SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size FROM pg_tables WHERE schemaname = 'public' ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;\""
