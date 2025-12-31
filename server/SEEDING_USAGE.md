# Database Seeding Usage Guide

## Overview
This guide explains how to use the comprehensive database seeding scripts for different environments.

## Available Scripts

### 1. Local Development Seeding
**File**: `seed-local-comprehensive.js`
**Purpose**: Seed the local development database with comprehensive test data

**Usage**:
```bash
# Basic usage (uses default local database URL)
node seed-local-comprehensive.js

# With custom database URL
DATABASE_URL="your-custom-url" node seed-local-comprehensive.js
```

### 2. Staging Environment Seeding
**File**: `seed-staging-comprehensive.js`
**Purpose**: Seed the staging database with comprehensive test data

**Usage**:
```bash
# In staging environment (uses default staging database URL)
node seed-staging-comprehensive.js

# With custom database URL
DATABASE_URL="your-custom-url" node seed-staging-comprehensive.js

# Test locally with local database
DATABASE_URL="postgresql://renbooks_dev_user:renbooks@@54321@localhost:5432/renbooks_dev_db?schema=public" node seed-staging-comprehensive.js

# Full deployment and seeding (run in staging environment)
./deploy-and-seed-staging.sh
```

**Important**: The staging database is only accessible from the staging environment. 
If you see connection errors when running locally, this is expected behavior.

### 3. Prisma TypeScript Seeding
**File**: `prisma/comprehensive-seed.ts`
**Purpose**: TypeScript version with full type safety

**Usage**:
```bash
# Uses DATABASE_URL from environment or .env file
npx tsx prisma/comprehensive-seed.ts
```

## Environment Variables

### DATABASE_URL
All scripts support the `DATABASE_URL` environment variable:

- **Local Development**: `postgresql://renbooks_dev_user:renbooks@@54321@localhost:5432/renbooks_dev_db?schema=public`
- **Staging**: `postgresql://renbooks_staging_user:9Fr%3AkkJI%238%2C6%26nP%3Cmc2.@renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432/renbooks_staging_db?schema=public&sslmode=require`

## What Gets Seeded

### Core Business Data
- ✅ Company profile with settings
- ✅ 8 expense categories with budget limits
- ✅ 6 integration types (Accounting, Banking, Payroll, etc.)
- ✅ 4 user types (Admin, Accountant, Employee, Manager)
- ✅ 3 client companies with billing information
- ✅ 5 employees with hierarchical structure
- ✅ 3 projects with budgets and timelines

### Financial Data
- ✅ 50 detailed expenses with categories and projects
- ✅ 2 invoices with line items and payment status
- ✅ 20 vendor bills with various statuses
- ✅ 6 recurring expenses (monthly/quarterly)
- ✅ Complete payroll records for all employees

### HR & Time Tracking
- ✅ 3 leave requests with different types
- ✅ 50 time entries linked to projects and employees
- ✅ Employee-project assignments with roles and allocation

## Expected Output

When successful, you should see output like:
```
🌱 Starting comprehensive local database seeding...
✅ Company: Acme Corporation
✅ Categories: 5 existing, created 3 new
✅ Integrations: 6 existing, created 0 new
✅ Users: 4 existing, created 0 new
✅ Clients: 3 existing, created 0 new
✅ Employees: 5 existing, created 0 new
✅ Projects: 3 existing, created 0 new
✅ Project Assignments: 6 existing, created 0 new
✅ Expenses: 30 existing, created 20 new
✅ Invoices: 2 existing, created 0 new
✅ Bill Payments: 20 existing, created 0 new
✅ Recurring Expenses: 4 existing, created 2 new
✅ Leave Requests: 3 existing, created 0 new
✅ Time Entries: 30 existing, created 20 new
✅ Payroll: 5 existing, created 0 new
🎉 Comprehensive local database seeding completed successfully!
```

## Troubleshooting

### Connection Errors
If you see connection errors like:
```
Can't reach database server at `renbooks-staging-pg.c1k2yqceu5v4.ap-south-1.rds.amazonaws.com:5432`
```

This is normal for staging/production databases when running locally. These databases are intentionally isolated for security.

**Solutions**:
1. Run the script in the target environment (staging/production)
2. Use a local database URL for testing
3. Ensure your local database is running (`docker-compose -f docker-compose.dev.yml up -d`)

### Staging Frontend Not Showing Data
If the staging frontend at [https://d3f1negykc0y7p.cloudfront.net/dashboard](https://d3f1negykc0y7p.cloudfront.net/dashboard) is not showing data:

**Check Database Status**:
```bash
node check-staging-data.js
```

**Deploy and Seed Staging**:
```bash
./deploy-and-seed-staging.sh
```

**Test Frontend Connectivity**:
```bash
node test-staging-frontend.js
```

### Permission Errors
If you see permission errors:
```
Error: EACCES: permission denied
```

**Solutions**:
1. Ensure you have proper database credentials
2. Check that the database user has necessary permissions
3. Verify the database URL is correct

### Missing Dependencies
If you see module not found errors:
```
Cannot find package '@prisma/client'
```

**Solutions**:
1. Run `npm install` in the server directory
2. Run `npx prisma generate` to generate the Prisma client
3. Ensure you're running the script from the server directory

## Best Practices

1. **Always backup** before seeding production databases
2. **Test locally** first using the local database
3. **Use environment variables** for database URLs in production
4. **Run in the target environment** for staging/production seeding
5. **Verify the output** to ensure all data was created successfully

## Database Summary After Seeding

```
📊 Database Summary:
   Company: 1
   Categories: 8
   Users: 4
   Employees: 5
   Clients: 3
   Projects: 3
   Project Assignments: 6
   Expenses: 50
   Invoices: 2
   Bill Payments: 20
   Recurring Expenses: 6
   Leave Requests: 3
   Time Entries: 50
   Payroll: 5
   Integrations: 6
```
