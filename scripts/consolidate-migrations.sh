#!/bin/bash

# Migration Consolidation Script
# This script identifies and archives conflicting database migrations

set -e

echo "🔍 Analyzing Database Migrations..."

# Define base directory
MIGRATIONS_DIR="server/prisma/migrations"
ARCHIVE_DIR="server/prisma/migrations/archive_$(date +%Y%m%d_%H%M%S)"

# Create archive directory
mkdir -p "$ARCHIVE_DIR"

echo "📦 Created archive directory: $ARCHIVE_DIR"

# List of conflicting migrations to archive
CONFLICTS=(
  "20250101000001_add_performance_indexes"
  "20250105000000_performance_indexes_v2"
  "20250130000000_add_performance_indexes"
  "20250902205244_add_rbac_models"
  "20250825155337_test1"
)

echo ""
echo "⚠️  The following conflicting migrations will be archived:"
for migration in "${CONFLICTS[@]}"; do
  if [ -d "$MIGRATIONS_DIR/$migration" ]; then
    echo "  - $migration"
  fi
done

echo ""
read -p "Continue with archiving? (y/n) " -n 1 -r
echo

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "❌ Aborted"
  exit 1
fi

# Archive conflicting migrations
echo ""
echo "📦 Archiving conflicting migrations..."
for migration in "${CONFLICTS[@]}"; do
  if [ -d "$MIGRATIONS_DIR/$migration" ]; then
    mv "$MIGRATIONS_DIR/$migration" "$ARCHIVE_DIR/"
    echo "  ✓ Archived: $migration"
  else
    echo "  ⊘ Not found: $migration"
  fi
done

echo ""
echo "✅ Migration consolidation complete!"
echo ""
echo "📋 Summary:"
echo "  - Archived directory: $ARCHIVE_DIR"
echo "  - Remaining migrations: $(ls -1 $MIGRATIONS_DIR | grep -v archive | wc -l | tr -d ' ')"
echo ""
echo "⚠️  Next steps:"
echo "  1. Review remaining migrations for conflicts"
echo "  2. Test database migrations on staging"
echo "  3. Ensure all schema changes are captured"
echo "  4. Run: cd server && npx prisma migrate dev"
echo ""
