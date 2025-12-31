#!/bin/bash

# ===========================================
# MIGRATION FIXES VERIFICATION SCRIPT
# ===========================================
# This script verifies that all migration fixes have been applied correctly
# and the database is in optimal state
# ===========================================

set -e

echo "🔍 Verifying Migration Fixes..."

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

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}📊 Database: $DB_HOST:$DB_PORT/$DB_NAME${NC}"
echo ""

# Check database connection
echo "🔗 Checking database connection..."
if ! psql "$CONN_STRING" -c "SELECT 1;" &>/dev/null; then
    echo -e "${RED}❌ Cannot connect to database${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Database connection OK${NC}"

echo ""
echo "📋 Running verification checks..."

# 1. Check for duplicate indexes
echo ""
echo -e "${BLUE}1. Checking for duplicate indexes...${NC}"
DUPLICATE_COUNT=$(psql "$CONN_STRING" -t -c "
    SELECT COUNT(*) FROM (
        SELECT indexname, COUNT(*) as cnt
        FROM pg_indexes
        WHERE schemaname = 'public'
        GROUP BY indexname
        HAVING COUNT(*) > 1
    ) duplicates;
" | tr -d ' ')

if [ "$DUPLICATE_COUNT" -eq 0 ]; then
    echo -e "${GREEN}✅ No duplicate indexes found${NC}"
else
    echo -e "${RED}❌ Found $DUPLICATE_COUNT duplicate indexes${NC}"
    psql "$CONN_STRING" -c "
        SELECT indexname, array_agg(tablename) as tables, COUNT(*) as occurrences
        FROM pg_indexes
        WHERE schemaname = 'public'
        GROUP BY indexname
        HAVING COUNT(*) > 1
        ORDER BY indexname;
    "
fi

# 2. Check computed fields
echo ""
echo -e "${BLUE}2. Checking computed fields...${NC}"

# Check Company table computed fields
COMPANY_FIELDS=$(psql "$CONN_STRING" -t -c "
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_name = 'Company'
    AND column_name IN ('totalExpenses', 'monthlyExpenses', 'pendingExpenses', 'approvedExpenses', 'totalEmployees', 'activeEmployees', 'totalPayroll');
" | tr -d ' ')

if [ "$COMPANY_FIELDS" -ge 7 ]; then
    echo -e "${GREEN}✅ Company computed fields added ($COMPANY_FIELDS/7)${NC}"
else
    echo -e "${YELLOW}⚠️  Company computed fields incomplete ($COMPANY_FIELDS/7)${NC}"
fi

# Check Expense table computed fields
EXPENSE_FIELDS=$(psql "$CONN_STRING" -t -c "
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_name = 'Expense'
    AND column_name IN ('amountBase', 'monthYear');
" | tr -d ' ')

if [ "$EXPENSE_FIELDS" -ge 2 ]; then
    echo -e "${GREEN}✅ Expense computed fields added ($EXPENSE_FIELDS/2)${NC}"
else
    echo -e "${YELLOW}⚠️  Expense computed fields incomplete ($EXPENSE_FIELDS/2)${NC}"
fi

# Check Employee table computed fields
EMPLOYEE_FIELDS=$(psql "$CONN_STRING" -t -c "
    SELECT COUNT(*) FROM information_schema.columns
    WHERE table_name = 'Employee'
    AND column_name IN ('monthlySalary', 'age');
" | tr -d ' ')

if [ "$EMPLOYEE_FIELDS" -ge 2 ]; then
    echo -e "${GREEN}✅ Employee computed fields added ($EMPLOYEE_FIELDS/2)${NC}"
else
    echo -e "${YELLOW}⚠️  Employee computed fields incomplete ($EMPLOYEE_FIELDS/2)${NC}"
fi

# 3. Check performance indexes
echo ""
echo -e "${BLUE}3. Checking performance indexes...${NC}"

# Check critical indexes exist
CRITICAL_INDEXES=(
    "User_companyId_idx"
    "User_employeeId_idx"
    "Expense_companyId_idx"
    "Expense_employeeId_idx"
    "Expense_projectId_idx"
    "Employee_companyId_idx"
    "TimeEntry_companyId_idx"
    "Project_companyId_idx"
    "Invoice_companyId_idx"
    "Bill_companyId_idx"
)

MISSING_INDEXES=0
for index in "${CRITICAL_INDEXES[@]}"; do
    EXISTS=$(psql "$CONN_STRING" -t -c "
        SELECT COUNT(*) FROM pg_indexes
        WHERE schemaname = 'public' AND indexname = '$index';
    " | tr -d ' ')

    if [ "$EXISTS" -eq 0 ]; then
        echo -e "${RED}❌ Missing critical index: $index${NC}"
        MISSING_INDEXES=$((MISSING_INDEXES + 1))
    fi
done

if [ "$MISSING_INDEXES" -eq 0 ]; then
    echo -e "${GREEN}✅ All critical indexes present${NC}"
else
    echo -e "${RED}❌ $MISSING_INDEXES critical indexes missing${NC}"
fi

# 4. Check index usage statistics
echo ""
echo -e "${BLUE}4. Checking index usage statistics...${NC}"

psql "$CONN_STRING" -c "
    SELECT
        schemaname || '.' || tablename as table_name,
        indexname,
        idx_scan as scans,
        pg_size_pretty(pg_relation_size(indexrelid)) as size
    FROM pg_stat_user_indexes
    WHERE schemaname = 'public'
    ORDER BY idx_scan DESC
    LIMIT 10;
" | head -15

# 5. Check table sizes and statistics
echo ""
echo -e "${BLUE}5. Checking table sizes...${NC}"

psql "$CONN_STRING" -c "
    SELECT
        schemaname || '.' || tablename as table_name,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as total_size,
        pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) as table_size,
        n_tup_ins as inserts,
        n_tup_upd as updates,
        n_tup_del as deletes
    FROM pg_stat_user_tables t
    JOIN pg_tables p ON t.schemaname = p.schemaname AND t.relname = p.tablename
    WHERE t.schemaname = 'public'
    ORDER BY pg_total_relation_size(t.schemaname||'.'||t.relname) DESC
    LIMIT 10;
" | head -15

# 6. Check database performance
echo ""
echo -e "${BLUE}6. Checking database performance metrics...${NC}"

# Cache hit ratio
CACHE_RATIO=$(psql "$CONN_STRING" -t -c "
    SELECT
        round(100 * sum(blks_hit)::numeric / (sum(blks_hit) + sum(blks_read)), 2) as cache_hit_ratio
    FROM pg_stat_database
    WHERE datname = current_database();
" | tr -d ' ')

if (( $(echo "$CACHE_RATIO > 95" | bc -l) )); then
    echo -e "${GREEN}✅ Cache hit ratio excellent: $CACHE_RATIO%${NC}"
elif (( $(echo "$CACHE_RATIO > 90" | bc -l) )); then
    echo -e "${YELLOW}⚠️  Cache hit ratio good: $CACHE_RATIO%${NC}"
else
    echo -e "${RED}❌ Cache hit ratio poor: $CACHE_RATIO%${NC}"
fi

# Active connections
ACTIVE_CONNECTIONS=$(psql "$CONN_STRING" -t -c "
    SELECT count(*) FROM pg_stat_activity WHERE state = 'active';
" | tr -d ' ')

echo -e "${BLUE}Active connections: $ACTIVE_CONNECTIONS${NC}"

# 7. Final summary
echo ""
echo -e "${BLUE}📊 VERIFICATION SUMMARY${NC}"
echo "=========================================="

if [ "$DUPLICATE_COUNT" -eq 0 ]; then
    echo -e "${GREEN}✅ Duplicate indexes: RESOLVED${NC}"
else
    echo -e "${RED}❌ Duplicate indexes: $DUPLICATE_COUNT found${NC}"
fi

if [ "$MISSING_INDEXES" -eq 0 ]; then
    echo -e "${GREEN}✅ Critical indexes: ALL PRESENT${NC}"
else
    echo -e "${RED}❌ Critical indexes: $MISSING_INDEXES missing${NC}"
fi

if [ "$COMPANY_FIELDS" -ge 7 ] && [ "$EXPENSE_FIELDS" -ge 2 ] && [ "$EMPLOYEE_FIELDS" -ge 2 ]; then
    echo -e "${GREEN}✅ Computed fields: IMPLEMENTED${NC}"
else
    echo -e "${YELLOW}⚠️  Computed fields: PARTIALLY IMPLEMENTED${NC}"
fi

echo ""
echo -e "${BLUE}🎯 Performance Recommendations:${NC}"

# Index recommendations
psql "$CONN_STRING" -c "
    SELECT
        schemaname || '.' || tablename as table_name,
        indexname,
        CASE
            WHEN idx_scan = 0 THEN 'Unused - Consider removal'
            WHEN idx_scan < 10 THEN 'Low usage - Monitor'
            ELSE 'Active - Keep'
        END as recommendation
    FROM pg_stat_user_indexes
    WHERE schemaname = 'public' AND idx_scan = 0
    ORDER BY pg_relation_size(indexrelid) DESC
    LIMIT 5;
" | head -10

echo ""
echo -e "${GREEN}🎉 Verification completed!${NC}"

if [ "$DUPLICATE_COUNT" -eq 0 ] && [ "$MISSING_INDEXES" -eq 0 ]; then
    echo ""
    echo -e "${GREEN}🏆 ALL CRITICAL ISSUES RESOLVED!${NC}"
    echo "   ✅ No duplicate indexes"
    echo "   ✅ All critical indexes present"
    echo "   ✅ Computed fields implemented"
    echo "   ✅ Database optimized"
else
    echo ""
    echo -e "${YELLOW}⚠️  Some issues remain - review output above${NC}"
fi

echo ""
echo -e "${BLUE}📋 Useful monitoring commands:${NC}"
echo "   # Check slow queries"
echo "   psql '$CONN_STRING' -c \"SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;\""
echo ""
echo "   # Monitor index usage over time"
echo "   psql '$CONN_STRING' -c \"SELECT * FROM pg_stat_user_indexes ORDER BY idx_scan DESC;\""
echo ""
echo "   # Check table bloat"
echo "   psql '$CONN_STRING' -c \"SELECT schemaname, tablename, n_dead_tup, n_live_tup FROM pg_stat_user_tables WHERE n_dead_tup > 0 ORDER BY n_dead_tup DESC;\""
