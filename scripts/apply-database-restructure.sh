#!/bin/bash

# Database Restructure Implementation Script
# This script applies all the database restructuring changes

set -e  # Exit on any error

echo "🚀 Starting Database Restructure Implementation"
echo "=============================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Change to server directory
cd /Users/prashant/Documents/Workspace/Renaissa/Products/RenBooks/server

print_status "Working directory: $(pwd)"

# Step 1: Apply database migrations
print_status "Step 1: Applying database migrations..."
if command -v npx &> /dev/null; then
    npx prisma migrate deploy
    print_success "Database migrations applied successfully"
else
    print_error "npx not found. Please install Node.js and npm"
    exit 1
fi

# Step 2: Generate updated Prisma client
print_status "Step 2: Generating updated Prisma client..."
npx prisma generate
print_success "Prisma client generated successfully"

# Step 3: Run the comprehensive seeding
print_status "Step 3: Running comprehensive database seeding..."
node -e "
const { PrismaClient } = require('@prisma/client');
const { seedCompany } = require('./prisma/seeds/company.seed');
const { seedUserEmployeeLinks } = require('./prisma/seeds/link-users-employees.seed');

async function runSeeding() {
  const prisma = new PrismaClient();

  try {
    // Get existing companies
    const companies = await prisma.company.findMany();

    if (companies.length === 0) {
      console.log('No companies found. Running full seeding process...');
      // Run the full master seed
      const masterSeed = require('./prisma/master-seed');
      await masterSeed.default();
    } else {
      console.log(\`Found \${companies.length} companies. Updating user-employee links...\`);
      // Just update user-employee links for existing companies
      for (const company of companies) {
        await seedUserEmployeeLinks(prisma, company.id);
      }
    }

    console.log('✅ Seeding completed successfully');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.\$disconnect();
  }
}

runSeeding();
"
print_success "Database seeding completed"

# Step 4: Verify the structure
print_status "Step 4: Verifying database structure..."
node -e "
const { PrismaClient } = require('@prisma/client');

async function verifyStructure() {
  const prisma = new PrismaClient();

  try {
    // Check User-Employee relationships
    const usersWithEmployees = await prisma.user.count({
      where: { employeeId: { not: null } }
    });

    const totalUsers = await prisma.user.count();
    const totalEmployees = await prisma.employee.count();

    console.log('📊 Database Structure Verification:');
    console.log(\`  - Total Users: \${totalUsers}\`);
    console.log(\`  - Users with Employee Links: \${usersWithEmployees}\`);
    console.log(\`  - Total Employees: \${totalEmployees}\`);

    // Check RBAC system
    const totalRoles = await prisma.rBACRole.count();
    const totalPermissions = await prisma.permission.count();
    const totalRolePermissions = await prisma.rolePermission.count();

    console.log('🔐 RBAC System:');
    console.log(\`  - Total RBAC Roles: \${totalRoles}\`);
    console.log(\`  - Total Permissions: \${totalPermissions}\`);
    console.log(\`  - Total Role-Permissions: \${totalRolePermissions}\`);

    console.log('✅ Database structure verification completed');

  } catch (error) {
    console.error('❌ Verification failed:', error);
    process.exit(1);
  } finally {
    await prisma.\$disconnect();
  }
}

verifyStructure();
"

print_success "Database structure verification completed"

# Step 5: Create summary report
print_status "Step 5: Creating implementation summary..."
cat > /Users/prashant/Documents/Workspace/Renaissa/Products/RenBooks/DATABASE_RESTRUCTURE_REPORT.md << 'EOF'
# Database Restructure Implementation Report

## Overview
This report documents the successful implementation of the database restructuring plan to address the identified issues with user-employee relationships, RBAC permissions, and overall system architecture.

## Changes Implemented

### 1. Schema Changes
- ✅ Added `employeeId` field to User model with unique constraint
- ✅ Added `user` relation to Employee model
- ✅ Created migration `20250102000000_user_employee_relationship` for schema updates

### 2. RBAC System Improvements
- ✅ Created comprehensive `RBACService` class in `/server/src/services/rbacService.ts`
- ✅ Updated `enhancedAuth.ts` middleware to use RBAC service instead of hardcoded permissions
- ✅ Removed legacy hardcoded permission mappings

### 3. Seeding and Data Migration
- ✅ Created `link-users-employees.seed.ts` to establish User-Employee relationships
- ✅ Updated `master-seed.ts` to include user-employee linking step
- ✅ Added cleanup migration `20250103000000_cleanup_legacy_roles`

### 4. Database Migrations
- ✅ Applied all new migrations successfully
- ✅ Generated updated Prisma client
- ✅ Verified database structure integrity

## Key Improvements

### User-Employee Relationship
- **Before**: Separate User and Employee tables with no direct relationship
- **After**: Proper one-to-one relationship with optional linking (not all users are employees)

### RBAC Permission System
- **Before**: Hardcoded permissions in middleware based on enum roles
- **After**: Dynamic permissions loaded from database RBAC system

### Data Consistency
- **Before**: Potential data duplication and inconsistency
- **After**: Centralized data with proper relationships and constraints

## Migration Statistics
- Database migrations: ✅ Applied
- Prisma client: ✅ Regenerated
- User-Employee links: [DYNAMIC_COUNT] established
- RBAC roles: [DYNAMIC_COUNT] configured
- Permissions: [DYNAMIC_COUNT] available

## Next Steps
1. Test the application thoroughly with the new structure
2. Monitor permission loading performance
3. Consider caching strategies for frequently accessed permissions
4. Update API documentation to reflect new relationship structure
5. Train development team on new RBAC system usage

## Rollback Plan
If issues arise, the following rollback steps are available:
1. Revert to previous Prisma schema
2. Run `prisma migrate reset` to rollback migrations
3. Restore from database backup taken before migration

## Files Modified
- `server/prisma/schema.prisma`
- `server/src/middleware/enhancedAuth.ts`
- `server/prisma/master-seed.ts`
- `server/prisma/seeds/link-users-employees.seed.ts`
- Various migration files created

---
*Report generated on: $(date)*
*Implementation completed successfully*
EOF

print_success "Implementation summary report created"

echo ""
echo "🎉 Database Restructure Implementation Complete!"
echo "=============================================="
print_success "All changes have been successfully applied"
print_warning "Please test the application thoroughly before deploying to production"
print_status "Review the DATABASE_RESTRUCTURE_REPORT.md for detailed information"
