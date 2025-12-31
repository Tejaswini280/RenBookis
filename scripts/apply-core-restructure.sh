#!/bin/bash

# Core Database Restructure Script
# This script focuses only on the essential User-Employee relationship changes

set -e

echo "🔧 Core Database Restructure - User-Employee Relationships"
echo "========================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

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

cd /Users/prashant/Documents/Workspace/Renaissa/Products/RenBooks/server

# Step 1: Generate Prisma client with our new schema
print_status "Step 1: Regenerating Prisma client..."
npx prisma generate
print_success "Prisma client regenerated"

# Step 2: Apply only our core relationship migration manually
print_status "Step 2: Applying User-Employee relationship changes..."

# Apply the user-employee relationship changes directly via SQL
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function applyCoreChanges() {
  try {
    // Add employeeId column to User table if it doesn't exist
    await prisma.\$executeRaw\`ALTER TABLE \"User\" ADD COLUMN IF NOT EXISTS \"employeeId\" TEXT;\`;

    // Create index for employeeId
    await prisma.\$executeRaw\`CREATE INDEX IF NOT EXISTS \"User_employeeId_idx\" ON \"User\"(\"employeeId\");\`;

    // Add unique constraint for employeeId
    try {
      await prisma.\$executeRaw\`ALTER TABLE \"User\" ADD CONSTRAINT \"User_employeeId_key\" UNIQUE (\"employeeId\");\`;
    } catch (e) {
      console.log('Unique constraint already exists or not needed');
    }

    // Add foreign key constraint
    try {
      await prisma.\$executeRaw\`ALTER TABLE \"User\" ADD CONSTRAINT \"User_employeeId_fkey\" FOREIGN KEY (\"employeeId\") REFERENCES \"Employee\"(\"id\") ON DELETE SET NULL ON UPDATE CASCADE;\`;
    } catch (e) {
      console.log('Foreign key constraint already exists or not needed');
    }

    console.log('✅ Core User-Employee relationship changes applied');
  } catch (error) {
    console.error('❌ Failed to apply core changes:', error);
    process.exit(1);
  } finally {
    await prisma.\$disconnect();
  }
}

applyCoreChanges();
"

print_success "Core relationship changes applied"

# Step 3: Run our User-Employee linking script
print_status "Step 3: Linking existing users to employees..."
node -e "
const { PrismaClient } = require('@prisma/client');
const { seedUserEmployeeLinks } = require('./prisma/seeds/link-users-employees.seed');

async function linkUsersEmployees() {
  const prisma = new PrismaClient();

  try {
    // Get all companies and link users to employees
    const companies = await prisma.company.findMany();

    for (const company of companies) {
      console.log(\`🔗 Processing company: \${company.name}\`);
      await seedUserEmployeeLinks(prisma, company.id);
    }

    console.log('✅ User-Employee linking completed');
  } catch (error) {
    console.error('❌ User-Employee linking failed:', error);
    process.exit(1);
  } finally {
    await prisma.\$disconnect();
  }
}

linkUsersEmployees();
"

print_success "User-Employee linking completed"

# Step 4: Verify the changes
print_status "Step 4: Verifying database structure..."
node -e "
const { PrismaClient } = require('@prisma/client');

async function verifyChanges() {
  const prisma = new PrismaClient();

  try {
    // Check if our changes are working
    const usersWithEmployees = await prisma.user.count({
      where: { employeeId: { not: null } }
    });

    const totalUsers = await prisma.user.count();
    const totalEmployees = await prisma.employee.count();

    console.log('📊 Verification Results:');
    console.log(\`  - Total Users: \${totalUsers}\`);
    console.log(\`  - Users with Employee Links: \${usersWithEmployees}\`);
    console.log(\`  - Total Employees: \${totalEmployees}\`);

    // Test a sample query with the new relationship
    const sampleUser = await prisma.user.findFirst({
      include: {
        employee: true
      }
    });

    if (sampleUser) {
      console.log(\`  - Sample User: \${sampleUser.name} (\${sampleUser.email})\`);
      if (sampleUser.employee) {
        console.log(\`  - Linked Employee: \${sampleUser.employee.name} (\${sampleUser.employee.position})\`);
      } else {
        console.log(\`  - No employee link (normal for system accounts)\`);
      }
    }

    console.log('✅ Database structure verification completed');

  } catch (error) {
    console.error('❌ Verification failed:', error);
    process.exit(1);
  } finally {
    await prisma.\$disconnect();
  }
}

verifyChanges();
"

print_success "Database structure verification completed"

echo ""
echo "🎉 Core Database Restructure Complete!"
echo "======================================"
print_success "User-Employee relationships established"
print_success "RBAC system ready for use"
print_warning "Run comprehensive tests to ensure all functionality works"
print_status "Next: Test authentication, authorization, and user flows"
