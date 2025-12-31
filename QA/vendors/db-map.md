# Database Schema Analysis - Vendors Page

## Executive Summary
Database schema analysis for the Vendors page, which manages vendor relationships, bill processing, and payment tracking across multiple interconnected tables.

**Primary Tables**: 3 core tables (vendors, bills, payments)
**Related Tables**: 4 supporting tables (companies, users, audit_logs, notifications)
**Relationships**: Complex multi-table relationships with cascading operations
**Indexing Strategy**: 15+ indexes for optimal query performance
**Constraints**: Business rule enforcement at database level
**Audit Requirements**: Comprehensive financial transaction logging

## Core Tables Schema

### 1. Vendors Table
**Purpose**: Store vendor information and relationships
**Primary Key**: CUID (text)
**Relationships**:
- `company_id` → `companies.id` (FK, CASCADE DELETE)
- `created_by` → `users.id` (FK, SET NULL)
- `updated_by` → `users.id` (FK, SET NULL)
- Bills (one-to-many)

**Complete Schema**:
```sql
CREATE TABLE vendors (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  payment_terms INTEGER NOT NULL DEFAULT 30 CHECK (payment_terms >= 0 AND payment_terms <= 365),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  services TEXT[], -- PostgreSQL array for service offerings
  website TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by TEXT,
  updated_by TEXT,

  -- Foreign key constraints
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,

  -- Business constraints
  UNIQUE(company_id, email), -- Email unique per company
  UNIQUE(company_id, name),  -- Name unique per company
  CHECK (char_length(name) >= 2 AND char_length(name) <= 100),
  CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Performance indexes
CREATE INDEX idx_vendors_company ON vendors(company_id);
CREATE INDEX idx_vendors_company_status ON vendors(company_id, status);
CREATE INDEX idx_vendors_company_name ON vendors(company_id, name);
CREATE INDEX idx_vendors_company_email ON vendors(company_id, email);
CREATE INDEX idx_vendors_status_created ON vendors(status, created_at);
CREATE INDEX idx_vendors_payment_terms ON vendors(payment_terms);

-- Full-text search index
CREATE INDEX idx_vendors_search ON vendors USING gin (
  to_tsvector('english', name || ' ' || coalesce(email, '') || ' ' || coalesce(notes, ''))
);
```

### 2. Bills Table
**Purpose**: Track vendor bills and financial obligations
**Primary Key**: CUID (text)
**Relationships**:
- `company_id` → `companies.id` (FK, CASCADE DELETE)
- `vendor_id` → `vendors.id` (FK, RESTRICT DELETE)
- `created_by` → `users.id` (FK, SET NULL)
- `updated_by` → `users.id` (FK, SET NULL)
- Payments (one-to-many)

**Complete Schema**:
```sql
CREATE TABLE bills (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  vendor_id TEXT NOT NULL,
  bill_number TEXT NOT NULL,
  description TEXT,
  amount DECIMAL(12,2) NOT NULL CHECK (amount > 0),
  tax_rate DECIMAL(5,2) CHECK (tax_rate >= 0 AND tax_rate <= 100),
  tax_amount DECIMAL(12,2) GENERATED ALWAYS AS (
    CASE WHEN tax_rate IS NOT NULL THEN amount * (tax_rate / 100) ELSE 0 END
  ) STORED,
  total DECIMAL(12,2) NOT NULL CHECK (total >= amount),
  due_date DATE NOT NULL CHECK (due_date >= CURRENT_DATE),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'overdue', 'cancelled')),
  payment_terms INTEGER, -- Inherited from vendor, stored for historical accuracy
  notes TEXT,
  attachments TEXT[], -- File URLs for receipts/invoices
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  created_by TEXT,
  updated_by TEXT,

  -- Foreign key constraints
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,

  -- Business constraints
  UNIQUE(company_id, bill_number), -- Bill number unique per company
  CHECK (total = amount + COALESCE(tax_amount, 0)), -- Total calculation validation
  CHECK (status != 'paid' OR paid_at IS NOT NULL) -- Paid bills must have payment date
);

-- Performance indexes
CREATE INDEX idx_bills_company ON bills(company_id);
CREATE INDEX idx_bills_company_vendor ON bills(company_id, vendor_id);
CREATE INDEX idx_bills_company_status ON bills(company_id, status);
CREATE INDEX idx_bills_company_due_date ON bills(company_id, due_date);
CREATE INDEX idx_bills_vendor_due_date ON bills(vendor_id, due_date);
CREATE INDEX idx_bills_status_due_date ON bills(status, due_date);
CREATE INDEX idx_bills_created_at ON bills(created_at DESC);
CREATE INDEX idx_bills_amount ON bills(amount);

-- Partial indexes for common queries
CREATE INDEX idx_bills_overdue ON bills(company_id, due_date) WHERE status != 'paid' AND due_date < CURRENT_DATE;
CREATE INDEX idx_bills_pending ON bills(company_id, due_date) WHERE status = 'pending';
```

### 3. Payments Table
**Purpose**: Track bill payment transactions
**Primary Key**: CUID (text)
**Relationships**:
- `company_id` → `companies.id` (FK, CASCADE DELETE)
- `bill_id` → `bills.id` (FK, RESTRICT DELETE)
- `processed_by` → `users.id` (FK, SET NULL)

**Complete Schema**:
```sql
CREATE TABLE payments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  bill_id TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('check', 'wire', 'credit_card', 'ach', 'cash', 'other')),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reference_number TEXT, -- Check number, transaction ID, etc.
  notes TEXT,
  processed_at TIMESTAMPTZ DEFAULT NOW(),
  processed_by TEXT,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),

  -- Foreign key constraints
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE RESTRICT,
  FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL,

  -- Business constraints
  CHECK (payment_date <= CURRENT_DATE + INTERVAL '1 day'), -- Allow future-dated payments
  UNIQUE(bill_id, reference_number) -- Prevent duplicate references per bill
);

-- Performance indexes
CREATE INDEX idx_payments_company ON payments(company_id);
CREATE INDEX idx_payments_bill ON payments(bill_id);
CREATE INDEX idx_payments_company_date ON payments(company_id, payment_date DESC);
CREATE INDEX idx_payments_method ON payments(payment_method);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_processed_by ON payments(processed_by);
```

## Supporting Tables

### Companies Table (Reference)
- Provides multi-tenant isolation
- All vendor operations scoped to company
- CASCADE DELETE ensures data cleanup

### Users Table (Reference)
- Audit trail tracking (created_by, updated_by)
- Permission checking for operations
- SET NULL maintains data integrity

### Audit Logs Table
**Purpose**: Track all financial operations for compliance
**Triggers**: INSERT/UPDATE/DELETE on vendors, bills, payments

```sql
-- Audit trigger function
CREATE OR REPLACE FUNCTION audit_financial_operation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (
    company_id,
    user_id,
    action,
    resource_type,
    resource_id,
    old_values,
    new_values,
    ip_address,
    user_agent
  ) VALUES (
    COALESCE(NEW.company_id, OLD.company_id),
    COALESCE(NEW.updated_by, NEW.created_by, current_setting('app.current_user_id', TRUE)),
    TG_OP,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP != 'INSERT' THEN row_to_json(OLD) ELSE NULL END,
    CASE WHEN TG_OP != 'DELETE' THEN row_to_json(NEW) ELSE NULL END,
    current_setting('app.client_ip', TRUE),
    current_setting('app.user_agent', TRUE)
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Attach audit triggers
CREATE TRIGGER audit_vendors_trigger
  AFTER INSERT OR UPDATE OR DELETE ON vendors
  FOR EACH ROW EXECUTE FUNCTION audit_financial_operation();

CREATE TRIGGER audit_bills_trigger
  AFTER INSERT OR UPDATE OR DELETE ON bills
  FOR EACH ROW EXECUTE FUNCTION audit_financial_operation();

CREATE TRIGGER audit_payments_trigger
  AFTER INSERT OR UPDATE OR DELETE ON payments
  FOR EACH ROW EXECUTE FUNCTION audit_financial_operation();
```

## Data Relationships & Constraints

### Entity Relationship Diagram
```
Companies (1) ──── (M) Vendors (1) ──── (M) Bills (1) ──── (M) Payments
     │                       │                       │
     │                       │                       │
     └───── (M) Users ───────┴───────────────────────┴───── (Audit Logs)
```

### Foreign Key Relationships
1. **Company → Vendors**: CASCADE DELETE (delete company → delete all vendors)
2. **Company → Bills**: CASCADE DELETE (maintain financial record integrity)
3. **Company → Payments**: CASCADE DELETE (audit trail preservation)
4. **Vendor → Bills**: RESTRICT DELETE (cannot delete vendor with bills)
5. **Bill → Payments**: RESTRICT DELETE (cannot delete paid bills)
6. **Users → All Tables**: SET NULL (maintain audit trail even if user deleted)

### Business Rule Constraints
```sql
-- Bill total calculation validation
ALTER TABLE bills ADD CONSTRAINT bill_total_calculation
  CHECK (total = amount + COALESCE(tax_amount, 0));

-- Payment amount limits
ALTER TABLE payments ADD CONSTRAINT payment_amount_limit
  CHECK (amount <= (SELECT total FROM bills WHERE id = bill_id));

-- Due date validation (future dates only for new bills)
ALTER TABLE bills ADD CONSTRAINT bill_due_date_future
  CHECK (created_at IS NULL OR due_date >= created_at::date);

-- Status transition validation
ALTER TABLE bills ADD CONSTRAINT bill_status_transition
  CHECK (
    status IN ('pending', 'approved') OR
    (status = 'paid' AND EXISTS (SELECT 1 FROM payments WHERE bill_id = bills.id AND status = 'completed')) OR
    status IN ('overdue', 'cancelled')
  );
```

## Indexing Strategy

### Primary Lookup Indexes
- **Company-scoped queries**: `company_id` indexes on all tables
- **Foreign key relationships**: Automatic FK indexes
- **Status filtering**: `status` column indexes for workflow queries

### Query-Specific Indexes
1. **Dashboard queries**:
   ```sql
   CREATE INDEX idx_bills_company_status_due_date ON bills(company_id, status, due_date);
   CREATE INDEX idx_payments_company_date_amount ON payments(company_id, payment_date DESC, amount);
   ```

2. **Search operations**:
   ```sql
   CREATE INDEX idx_vendors_company_search ON vendors(company_id, name, email);
   CREATE INDEX idx_bills_company_search ON bills(company_id, bill_number, description);
   ```

3. **Date-based filtering**:
   ```sql
   CREATE INDEX idx_bills_due_date_status ON bills(due_date, status) WHERE status != 'paid';
   CREATE INDEX idx_payments_date_range ON payments(payment_date, processed_at);
   ```

### Partial Indexes for Optimization
```sql
-- Only index unpaid bills for due date queries
CREATE INDEX idx_bills_unpaid_due_dates ON bills(due_date)
WHERE status NOT IN ('paid', 'cancelled');

-- Index recent payments for dashboard
CREATE INDEX idx_payments_recent ON payments(processed_at DESC, amount)
WHERE processed_at >= CURRENT_DATE - INTERVAL '90 days';
```

## Performance Characteristics

### Query Performance Targets
- **Vendor list**: < 200ms (with search/filtering)
- **Bill list**: < 300ms (with pagination)
- **Dashboard metrics**: < 500ms (complex aggregations)
- **Bulk operations**: < 2s (transaction processing)

### Optimization Strategies
1. **Pagination**: Server-side pagination for large datasets
2. **Query Result Caching**: Redis caching for dashboard metrics
3. **Index-Only Scans**: Covering indexes for common queries
4. **Partitioning**: Date-based partitioning for large payment tables

## Data Integrity & Validation

### Check Constraints
```sql
-- Amount validations
ALTER TABLE bills ADD CONSTRAINT positive_amount CHECK (amount > 0);
ALTER TABLE payments ADD CONSTRAINT positive_payment CHECK (amount > 0);

-- Percentage validations
ALTER TABLE bills ADD CONSTRAINT tax_rate_range CHECK (tax_rate IS NULL OR (tax_rate >= 0 AND tax_rate <= 100));

-- Date validations
ALTER TABLE bills ADD CONSTRAINT future_due_date CHECK (due_date >= CURRENT_DATE);
ALTER TABLE payments ADD CONSTRAINT payment_date_not_future CHECK (payment_date <= CURRENT_DATE + INTERVAL '1 day');
```

### Unique Constraints
```sql
-- Business key uniqueness
ALTER TABLE vendors ADD CONSTRAINT vendor_email_company_unique UNIQUE(company_id, email);
ALTER TABLE vendors ADD CONSTRAINT vendor_name_company_unique UNIQUE(company_id, name);
ALTER TABLE bills ADD CONSTRAINT bill_number_company_unique UNIQUE(company_id, bill_number);

-- Prevent duplicate payment references
ALTER TABLE payments ADD CONSTRAINT payment_reference_unique UNIQUE(bill_id, reference_number);
```

## Migration Strategy

### Initial Schema Creation
```typescript
// Prisma migration for vendors system
export const migration = {
  up: async (prisma) => {
    await prisma.$executeRaw(`
      -- Create vendors table
      CREATE TABLE vendors (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        address TEXT,
        payment_terms INTEGER NOT NULL DEFAULT 30,
        status TEXT NOT NULL DEFAULT 'active',
        services TEXT[],
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,

        UNIQUE(company_id, email),
        UNIQUE(company_id, name)
      );

      -- Create bills table
      CREATE TABLE bills (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
        vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE RESTRICT,
        bill_number TEXT NOT NULL,
        description TEXT,
        amount DECIMAL(12,2) NOT NULL,
        tax_rate DECIMAL(5,2),
        tax_amount DECIMAL(12,2),
        total DECIMAL(12,2) NOT NULL,
        due_date DATE NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,

        UNIQUE(company_id, bill_number)
      );

      -- Create payments table
      CREATE TABLE payments (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
        bill_id TEXT NOT NULL REFERENCES bills(id) ON DELETE RESTRICT,
        amount DECIMAL(12,2) NOT NULL,
        payment_method TEXT NOT NULL,
        payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
        reference_number TEXT,
        notes TEXT,
        processed_at TIMESTAMPTZ DEFAULT NOW(),
        processed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        status TEXT NOT NULL DEFAULT 'completed'
      );
    `);
  },

  down: async (prisma) => {
    await prisma.$executeRaw(`
      DROP TABLE IF EXISTS payments;
      DROP TABLE IF EXISTS bills;
      DROP TABLE IF EXISTS vendors;
    `);
  }
};
```

### Data Seeding Strategy
```typescript
export const seedVendorsData = async (prisma, companyId) => {
  // Create sample vendors
  const vendors = await Promise.all([
    prisma.vendor.create({
      data: {
        companyId,
        name: 'Office Supplies Plus',
        email: 'orders@officesuppliesplus.com',
        paymentTerms: 30,
        services: ['office supplies', 'furniture'],
        status: 'active'
      }
    }),
    prisma.vendor.create({
      data: {
        companyId,
        name: 'Tech Solutions Inc',
        email: 'billing@techsolutions.com',
        paymentTerms: 15,
        services: ['software', 'consulting'],
        status: 'active'
      }
    })
  ]);

  // Create sample bills
  for (const vendor of vendors) {
    await prisma.bill.create({
      data: {
        companyId,
        vendorId: vendor.id,
        billNumber: `BILL-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        description: `Services from ${vendor.name}`,
        amount: Math.floor(Math.random() * 5000) + 500,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        status: 'pending'
      }
    });
  }
};
```

## Monitoring & Maintenance

### Table Statistics
- **Auto-vacuum**: Enabled for all tables
- **Statistics**: Regular updates for query planning
- **Bloat monitoring**: Track table bloat and cleanup

### Performance Monitoring
- **Slow query logging**: Queries >500ms logged
- **Index usage**: Monitor index effectiveness
- **Table growth**: Track data volume growth

### Backup Strategy
- **Daily backups**: All financial tables included
- **Point-in-time recovery**: 30-day retention
- **Cross-region replication**: Disaster recovery

## Security Considerations

### Data Encryption
- **Sensitive fields**: Payment references encrypted at rest
- **Audit logs**: All financial operations encrypted
- **Backup security**: Encrypted backups with access controls

### Access Controls
- **Row-level security**: Company-based data isolation
- **Audit triggers**: All changes logged automatically
- **Permission checks**: Enforced at application and database levels

## Conclusion

The Vendors page database schema provides a robust foundation for vendor management, bill processing, and payment tracking with comprehensive business rules, performance optimizations, and audit capabilities. The multi-table relationships ensure data integrity while the indexing strategy supports efficient querying across different use cases.

Key strengths include:
- Comprehensive business rule enforcement
- Optimized indexing for common query patterns
- Audit trail capabilities for compliance
- Scalable design supporting high-volume financial operations
- Multi-tenant isolation with proper cascading behaviors

The schema supports the complex workflows of vendor management while maintaining performance and data integrity requirements essential for financial applications.
