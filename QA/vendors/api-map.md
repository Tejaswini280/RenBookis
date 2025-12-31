# API Map - Vendors Page

## Executive Summary
Comprehensive API mapping for the Vendors page, which handles vendor management, bill processing, payment tracking, and real-time updates through a complex set of backend endpoints.

**Current Implementation**: Fully functional with 8+ API endpoints
**Authentication**: JWT + RBAC required
**Real-time Updates**: WebSocket subscriptions for bill events
**Bulk Operations**: Mass processing capabilities
**Caching Strategy**: React Query with 5-minute stale time
**Error Handling**: Comprehensive error recovery with user feedback

## Core API Architecture

### Data Loading Pattern
The Vendors page uses parallel API loading with `Promise.allSettled` for resilience:

```typescript
const [vendorsRes, billsRes, dashboardRes] = await Promise.allSettled([
  api.get('/vendors'),
  api.get('/vendors/bills'),
  api.get('/vendors/dashboard')
]);
```

This ensures partial failures don't break the entire page.

## API Endpoints Inventory

### 1. Vendor Management APIs

#### GET `/api/vendors`
**Purpose**: Retrieve paginated list of vendors for the current company
**Method**: GET
**Auth Required**: Yes (JWT)
**RBAC Required**: None (authenticated users can view vendors)
**Query Parameters**:
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 50)
- `search`: string (optional, name/email search)
- `status`: 'active' | 'inactive' | 'all' (optional, default: 'all')
- `sortBy`: 'name' | 'email' | 'createdAt' (optional, default: 'name')
- `sortOrder`: 'asc' | 'desc' (optional, default: 'asc')

**Response**:
```typescript
{
  success: true,
  vendors: Array<{
    id: string,
    name: string,
    email: string,
    phone?: string,
    address?: string,
    paymentTerms: number, // days
    status: 'active' | 'inactive',
    services: string[], // service offerings
    createdAt: string,
    updatedAt: string,
    _count: {
      bills: number
    }
  }>,
  total: number,
  totalActive: number,
  page: number,
  limit: number,
  totalPages: number
}
```

**Database Query**:
```sql
SELECT
  v.*,
  COUNT(b.id) as bills_count
FROM vendors v
LEFT JOIN bills b ON v.id = b.vendor_id AND b.company_id = v.company_id
WHERE v.company_id = $1
  AND ($2::text IS NULL OR v.name ILIKE $2 OR v.email ILIKE $2)
  AND ($3 = 'all' OR v.status = $3)
GROUP BY v.id
ORDER BY $4 $5
LIMIT $6 OFFSET $7;
```

#### POST `/api/vendors`
**Purpose**: Create a new vendor
**Method**: POST
**Auth Required**: Yes
**RBAC Required**: `vendor:create`
**Request Body**:
```typescript
{
  name: string,
  email: string,
  phone?: string,
  address?: string,
  paymentTerms: number,
  services?: string[],
  status?: 'active' | 'inactive'
}
```

**Validation Rules**:
- Name: required, 2-100 chars, unique per company
- Email: required, valid email, unique per company
- Phone: optional, valid phone format
- Payment terms: required, 0-365 days
- Services: optional array of strings
- Status: optional, defaults to 'active'

#### PUT `/api/vendors/:id`
**Purpose**: Update an existing vendor
**Method**: PUT
**Auth Required**: Yes
**RBAC Required**: `vendor:edit`
**URL Parameters**: `id` (vendor ID)
**Request Body**: Same as POST, all fields optional

#### DELETE `/api/vendors/:id`
**Purpose**: Soft delete a vendor
**Method**: DELETE
**Auth Required**: Yes
**RBAC Required**: `vendor:delete`
**URL Parameters**: `id` (vendor ID)

**Business Rules**:
- Cannot delete vendor with associated bills
- Sets `deletedAt` timestamp instead of hard delete
- Maintains referential integrity

### 2. Bill Management APIs

#### GET `/api/vendors/bills`
**Purpose**: Retrieve bills for the current company
**Method**: GET
**Auth Required**: Yes
**RBAC Required**: None
**Query Parameters**:
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 50)
- `search`: string (optional, bill number/vendor/description)
- `status`: 'pending' | 'approved' | 'paid' | 'overdue' | 'all'
- `vendorId`: string (optional, filter by vendor)
- `dateFrom`: string (optional, ISO date)
- `dateTo`: string (optional, ISO date)

**Response**:
```typescript
{
  success: true,
  bills: Array<{
    id: string,
    billNumber: string,
    vendor: {
      id: string,
      name: string,
      email: string
    },
    description?: string,
    amount: number,
    taxRate?: number,
    taxAmount?: number,
    total: number,
    dueDate: string,
    status: 'pending' | 'approved' | 'paid' | 'overdue',
    createdAt: string,
    updatedAt: string
  }>,
  total: number,
  page: number,
  limit: number
}
```

#### POST `/api/vendors/bills`
**Purpose**: Create a new bill
**Method**: POST
**Auth Required**: Yes
**RBAC Required**: `vendor:bills:create`
**Request Body**:
```typescript
{
  vendorId: string,
  billNumber?: string, // auto-generated if not provided
  description?: string,
  amount: number,
  taxRate?: number,
  dueDate: string,
  status?: 'pending' | 'approved'
}
```

**Business Logic**:
- Auto-generates bill number if not provided
- Calculates tax amount from rate
- Sets due date validation
- Creates audit trail entry

#### PUT `/api/vendors/bills/:id`
**Purpose**: Update an existing bill
**Method**: PUT
**Auth Required**: Yes
**RBAC Required**: `bill:edit`
**URL Parameters**: `id` (bill ID)

#### DELETE `/api/vendors/bills/:id`
**Purpose**: Delete a bill
**Method**: DELETE
**Auth Required**: Yes
**RBAC Required**: `bill:delete`
**Business Rules**:
- Cannot delete paid bills
- Soft delete with audit trail

### 3. Bulk Operations APIs

#### POST `/api/vendors/bills/bulk`
**Purpose**: Perform bulk operations on multiple bills
**Method**: POST
**Auth Required**: Yes
**RBAC Required**: `bill:bulk:update`
**Request Body**:
```typescript
{
  action: 'mark_paid' | 'mark_sent' | 'delete',
  billIds: string[],
  data?: any // additional data for specific actions
}
```

**Supported Actions**:
- `mark_paid`: Updates status to 'paid', creates payment records
- `mark_sent`: Updates status to 'sent', sends notifications
- `delete`: Bulk soft delete with confirmation

**Response**:
```typescript
{
  success: true,
  processed: number,
  failed: number,
  errors?: Array<{
    billId: string,
    error: string
  }>
}
```

**Business Logic**:
- Processes bills in batches of 10
- Continues on individual failures
- Maintains transaction integrity
- Sends real-time updates via WebSocket

### 4. Payment Processing APIs

#### GET `/api/vendors/payments`
**Purpose**: Retrieve payment history
**Method**: GET
**Auth Required**: Yes
**RBAC Required**: None
**Query Parameters**:
- `billId`: string (optional, filter by bill)
- `dateFrom`: string (optional)
- `dateTo`: string (optional)
- `page`: number (optional)
- `limit`: number (optional)

**Response**: Currently placeholder - returns empty array

#### POST `/api/vendors/payments`
**Purpose**: Process a payment for a bill
**Method**: POST
**Auth Required**: Yes
**RBAC Required**: `bill:pay`
**Request Body**:
```typescript
{
  billId: string,
  amount: number,
  paymentMethod: 'check' | 'wire' | 'credit_card' | 'ach',
  paymentDate: string,
  reference?: string,
  notes?: string
}
```

**Business Logic**:
- Validates bill exists and isn't already paid
- Creates payment record
- Updates bill status to 'paid'
- Calculates remaining balance if partial payment
- Creates audit trail

### 5. Dashboard Analytics APIs

#### GET `/api/vendors/dashboard`
**Purpose**: Retrieve vendor management dashboard metrics
**Method**: GET
**Auth Required**: Yes
**RBAC Required**: None
**Query Parameters**:
- `period`: 'week' | 'month' | 'quarter' | 'year' (optional, default: 'month')

**Response**:
```typescript
{
  success: true,
  vendors: {
    total: number,
    active: number,
    inactive: number,
    newThisPeriod: number
  },
  bills: {
    total: number,
    pending: number,
    approved: number,
    paid: number,
    overdue: number,
    totalAmount: number,
    paidAmount: number
  },
  payments: {
    monthlyAmount: number,
    totalThisPeriod: number,
    averagePaymentTime: number, // days
    topVendors: Array<{
      vendorId: string,
      vendorName: string,
      totalPaid: number
    }>
  }
}
```

**Database Queries**:
```sql
-- Vendor metrics
SELECT
  COUNT(*) as total,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
  COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive,
  COUNT(CASE WHEN created_at >= $1 THEN 1 END) as new_this_period
FROM vendors
WHERE company_id = $2;

-- Bills metrics
SELECT
  COUNT(*) as total,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved,
  COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid,
  COUNT(CASE WHEN status = 'overdue' THEN 1 END) as overdue,
  COALESCE(SUM(total), 0) as total_amount,
  COALESCE(SUM(CASE WHEN status = 'paid' THEN total END), 0) as paid_amount
FROM bills
WHERE company_id = $2;
```

## Real-time Updates

### WebSocket Subscriptions
The Vendors page subscribes to real-time updates:

```typescript
// Bill updates
subscribe('bill:updated', (data) => {
  console.log('📡 Bill updated:', data);
  loadBills(); // Refresh bills data
});

// Bill creation
subscribe('bill:created', (data) => {
  console.log('📡 Bill created:', data);
  loadBills(); // Refresh bills data
});
```

**WebSocket Events**:
- `bill:created` - New bill added
- `bill:updated` - Bill modified
- `bill:deleted` - Bill removed
- `payment:created` - Payment processed
- `vendor:updated` - Vendor information changed

## Caching Strategy

### React Query Configuration
```typescript
// Vendors data - moderate freshness
const vendorsQuery = useQuery({
  queryKey: ['vendors', filters],
  queryFn: () => api.get('/vendors', filters),
  staleTime: 5 * 60 * 1000, // 5 minutes
  cacheTime: 10 * 60 * 1000, // 10 minutes
});

// Bills data - high freshness for financial data
const billsQuery = useQuery({
  queryKey: ['vendors', 'bills', filters],
  queryFn: () => api.get('/vendors/bills', filters),
  staleTime: 2 * 60 * 1000, // 2 minutes
  cacheTime: 5 * 60 * 1000, // 5 minutes
});

// Dashboard data - frequent updates
const dashboardQuery = useQuery({
  queryKey: ['vendors', 'dashboard', period],
  queryFn: () => api.get('/vendors/dashboard', { period }),
  staleTime: 1 * 60 * 1000, // 1 minute
  refetchInterval: 5 * 60 * 1000, // 5 minutes
});
```

## Error Handling Patterns

### API Error Responses
```typescript
// Validation errors
{
  success: false,
  error: 'VALIDATION_ERROR',
  details: {
    name: 'Name is required',
    email: 'Email already exists'
  }
}

// Permission errors
{
  success: false,
  error: 'INSUFFICIENT_PERMISSIONS',
  required: ['vendor:create']
}

// Business rule violations
{
  success: false,
  error: 'BUSINESS_RULE_VIOLATION',
  message: 'Cannot delete vendor with outstanding bills'
}
```

### Client-side Error Handling
```typescript
// Graceful degradation with Promise.allSettled
const results = await Promise.allSettled([
  api.get('/vendors').catch(err => ({ error: err })),
  api.get('/vendors/bills').catch(err => ({ error: err })),
  api.get('/vendors/dashboard').catch(err => ({ error: err }))
]);

// Process results, showing partial data when possible
if (results[0].status === 'fulfilled') {
  setVendors(results[0].value.vendors);
}
if (results[1].status === 'fulfilled') {
  setBills(results[1].value.bills);
}
// Show toast for failed requests
```

## Database Schema Design

### Vendors Table
```sql
CREATE TABLE vendors (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  payment_terms INTEGER NOT NULL DEFAULT 30,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  services TEXT[], -- PostgreSQL array type
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by TEXT,
  updated_by TEXT,

  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,

  UNIQUE(company_id, email),
  UNIQUE(company_id, name)
);
```

### Bills Table
```sql
CREATE TABLE bills (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  vendor_id TEXT NOT NULL,
  bill_number TEXT NOT NULL,
  description TEXT,
  amount DECIMAL(12,2) NOT NULL,
  tax_rate DECIMAL(5,2),
  tax_amount DECIMAL(12,2),
  total DECIMAL(12,2) NOT NULL,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'overdue', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by TEXT,
  updated_by TEXT,

  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,

  UNIQUE(company_id, bill_number),
  CHECK (amount > 0),
  CHECK (total >= amount),
  CHECK (due_date >= CURRENT_DATE)
);
```

### Indexes for Performance
```sql
-- Vendors indexes
CREATE INDEX idx_vendors_company ON vendors(company_id);
CREATE INDEX idx_vendors_company_status ON vendors(company_id, status);
CREATE INDEX idx_vendors_company_name ON vendors(company_id, name);
CREATE INDEX idx_vendors_company_email ON vendors(company_id, email);

-- Bills indexes
CREATE INDEX idx_bills_company ON bills(company_id);
CREATE INDEX idx_bills_company_vendor ON bills(company_id, vendor_id);
CREATE INDEX idx_bills_company_status ON bills(company_id, status);
CREATE INDEX idx_bills_company_due_date ON bills(company_id, due_date);
CREATE INDEX idx_bills_vendor_due_date ON bills(vendor_id, due_date);
```

## Security Considerations

### Data Isolation
- **Company Scoping**: All queries filtered by `req.user.companyId`
- **Row-Level Security**: Database-level tenant isolation
- **Audit Logging**: All financial operations logged

### Input Validation
- **Zod Schemas**: Runtime type validation for all inputs
- **SQL Injection Prevention**: Parameterized queries
- **XSS Prevention**: Input sanitization for rich text fields

### Permission Checks
- **Server-side RBAC**: All operations validated server-side
- **Granular Permissions**: Fine-grained access control
- **Audit Trail**: Permission checks logged

## Performance Optimization

### Query Optimization
- **Compound Indexes**: Optimized for common filter combinations
- **Pagination**: Server-side pagination for large datasets
- **Select Optimization**: Only fetch required fields
- **Join Optimization**: Efficient foreign key joins

### Response Time Targets
- **Dashboard Load**: < 500ms
- **Vendor List**: < 300ms
- **Bill List**: < 400ms
- **Bulk Operations**: < 2s for 50 items

## Monitoring & Observability

### Key Metrics
- **API Response Times**: P95 latency tracking
- **Error Rates**: Per-endpoint error monitoring
- **Bulk Operation Success**: Processing success rates
- **Real-time Update Latency**: WebSocket message delivery

### Alerts
- **Slow Queries**: >1s response time
- **High Error Rates**: >5% error rate
- **Bulk Operation Failures**: >10% failure rate
- **WebSocket Connection Issues**: Connection drop rate

## Conclusion

The Vendors page API architecture provides comprehensive vendor management capabilities with robust error handling, real-time updates, and performance optimizations. The parallel loading pattern ensures resilience, while the bulk operations API enables efficient mass processing. Security is maintained through proper RBAC controls and data isolation, with comprehensive audit logging for compliance.

Future enhancements should focus on payment processing API completion, advanced analytics, and integration with accounting systems.
