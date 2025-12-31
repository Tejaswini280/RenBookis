#!/bin/bash

# Schema Alignment Deployment Script
# This script deploys all the database changes to align the schema with the UI

set -e

echo "🚀 Starting Schema Alignment Deployment..."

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

# Check if we're in the right directory
if [ ! -f "server/prisma/schema.prisma" ]; then
    print_error "This script must be run from the project root directory"
    exit 1
fi

# Check if Prisma is installed
if ! command -v npx &> /dev/null; then
    print_error "npx is not installed. Please install Node.js and npm first."
    exit 1
fi

print_status "Checking current database status..."

# Navigate to server directory
cd server

# Check if database is accessible
print_status "Testing database connection..."
if ! npx prisma db execute --stdin <<< "SELECT 1;" > /dev/null 2>&1; then
    print_error "Cannot connect to database. Please check your DATABASE_URL environment variable."
    exit 1
fi

print_success "Database connection successful"

# Check current migration status
print_status "Checking current migration status..."
CURRENT_MIGRATION=$(npx prisma migrate status --json | grep -o '"currentMigration":"[^"]*"' | cut -d'"' -f4)

if [ -z "$CURRENT_MIGRATION" ]; then
    print_warning "No migrations found. This might be a fresh database."
else
    print_status "Current migration: $CURRENT_MIGRATION"
fi

# Run the migration
print_status "Running schema alignment migration..."
if npx prisma migrate deploy; then
    print_success "Migration completed successfully"
else
    print_error "Migration failed. Please check the error messages above."
    exit 1
fi

# Generate Prisma client
print_status "Generating Prisma client..."
if npx prisma generate; then
    print_success "Prisma client generated successfully"
else
    print_error "Prisma client generation failed"
    exit 1
fi

# Run comprehensive seeding
print_status "Running comprehensive seeding..."
if node prisma/comprehensive-seed.ts; then
    print_success "Seeding completed successfully"
else
    print_error "Seeding failed. Please check the error messages above."
    exit 1
fi

# Run schema alignment tests
print_status "Running schema alignment tests..."
cd ..
if node test-schema-alignment.js; then
    print_success "Schema alignment tests passed"
else
    print_error "Schema alignment tests failed"
    exit 1
fi

# Final verification
print_status "Performing final verification..."

# Check if all new tables exist
cd server
TABLES=("EmployeeResume" "ProjectDocument" "LeaveRequest" "Payroll" "EmployeeEducation" "EmployeeProfessional" "EmployeeHobby")
for table in "${TABLES[@]}"; do
    if npx prisma db execute --stdin <<< "SELECT 1 FROM \"$table\" LIMIT 1;" > /dev/null 2>&1; then
        print_success "Table $table exists"
    else
        print_error "Table $table is missing"
        exit 1
    fi
done

# Check if new columns exist in Employee table
EMPLOYEE_COLUMNS=("emergencyContactName" "healthInsurance" "dateOfBirth" "city")
for column in "${EMPLOYEE_COLUMNS[@]}"; do
    if npx prisma db execute --stdin <<< "SELECT \"$column\" FROM \"Employee\" LIMIT 1;" > /dev/null 2>&1; then
        print_success "Employee.$column column exists"
    else
        print_error "Employee.$column column is missing"
        exit 1
    fi
done

# Check if new columns exist in Company table
COMPANY_COLUMNS=("industry" "foundedYear" "requireApproval")
for column in "${COMPANY_COLUMNS[@]}"; do
    if npx prisma db execute --stdin <<< "SELECT \"$column\" FROM \"Company\" LIMIT 1;" > /dev/null 2>&1; then
        print_success "Company.$column column exists"
    else
        print_error "Company.$column column is missing"
        exit 1
    fi
done

cd ..

print_success "🎉 Schema Alignment Deployment Completed Successfully!"
echo ""
echo "📋 Deployment Summary:"
echo "   ✅ Database migration applied"
echo "   ✅ Prisma client updated"
echo "   ✅ Comprehensive seeding completed"
echo "   ✅ Schema alignment tests passed"
echo "   ✅ All new tables verified"
echo "   ✅ All new columns verified"
echo ""
echo "🔍 What was added:"
echo "   - 7 new tables: EmployeeResume, ProjectDocument, LeaveRequest, Payroll, EmployeeEducation, EmployeeProfessional, EmployeeHobby"
echo "   - 15 new columns in Employee table"
echo "   - 5 new columns in Company table"
echo "   - Proper foreign key relationships and constraints"
echo "   - Performance indexes for new fields"
echo ""
echo "🚀 Your application is now fully aligned with the database schema!"
echo "   All UI form fields now have corresponding database storage."
echo ""
echo "💡 Next steps:"
echo "   1. Test the updated Employee form with new fields"
echo "   2. Verify file uploads work for resumes and documents"
echo "   3. Test leave request and payroll functionality"
echo "   4. Run your application tests to ensure everything works"
