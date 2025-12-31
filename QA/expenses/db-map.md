# Expenses Page Database Map

## Overview
The Expenses page manages comprehensive expense tracking with multi-currency support, OCR receipt processing, AI-powered categorization, approval workflows, and extensive reporting capabilities. The database design supports company-scoped expense management with complex relationships to employees, projects, budgets, and categories.

## Primary Database Tables

### 1. Expense Table
**Purpose**: Core expense storage with comprehensive tracking and approval workflow
**Expenses Page Usage**: CRUD operations, filtering, bulk actions, and analytics calculations

**Schema** (Complete model from Prisma):
```sql
CREATE TABLE Expense (
  id            String         @id @default(cuid())
  amount        Decimal        @db.Decimal(12, 2)  -- Expense amount
  category      String                           -- Expense category
  subcategory   String?                          -- Optional subcategory
  description   String                           -- Expense description
  date          DateTime                         -- Expense date
  merchant      String?                          -- Merchant/vendor name
  status        ExpenseStatus   @default(Draft)  -- Approval status
  receiptUrl    String?                          -- Receipt file URL
  employeeId    String                           -- Employee who submitted
  employeeName  String                           -- Cached employee name
  paymentMethod String?                          -- Payment method
  notes         String?                          -- Additional notes
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  companyId     String                           -- Company scope
  amountBase    Decimal        @db.Decimal(12, 2) -- Base currency amount
  currency      String         @default("USD")   -- Expense currency
  fxRate        Decimal        @default(1) @db.Decimal(12, 6) -- Exchange rate
  projectId     String?                          -- Associated project
  budgetId      String?                          -- Associated budget

  -- OCR processing fields
  ocrData       Json?                            -- OCR extracted data
  ocrConfidence Json?                            -- OCR confidence scores
  processedAt   DateTime?                        -- OCR processing timestamp

  -- Foreign Key Constraints
  FOREIGN KEY (companyId) REFERENCES Company(id) ON DELETE CASCADE
  FOREIGN KEY (employeeId) REFERENCES Employee(id) ON DELETE CASCADE
  FOREIGN KEY (projectId) REFERENCES Project(id) ON DELETE SET NULL
  FOREIGN KEY (budgetId) REFERENCES Budget(id) ON DELETE SET NULL

  -- Performance Indexes
  INDEX idx_expense_company_id (companyId)
  INDEX idx_expense_company_date (companyId, date)
  INDEX idx_expense_company_status (companyId, status)
  INDEX idx_expense_company_employee (companyId, employeeId)
  INDEX idx_expense_company_category (companyId, category)
  INDEX idx_expense_project_id (projectId)
  INDEX idx_expense_employee_id (employeeId)
  INDEX idx_expense_date (date)
  INDEX idx_expense_status (status)
  INDEX idx_expense_created_at (createdAt)
)
```

**Expense Status Enum**:
```sql
CREATE TYPE ExpenseStatus AS ENUM ('Draft', 'Pending', 'Approved', 'Rejected');
```

**Expenses Page Query Patterns**:

#### Main Expenses List Query (GET /expenses)
```sql
-- Paginated expense list with comprehensive filtering
SELECT
  e.id, e.amount, e.category, e.description, e.date, e.merchant,
  e.status, e.receiptUrl, e.employeeId, e.employeeName, e.paymentMethod,
  e.currency, e.fxRate, e.createdAt, e.updatedAt,
  p.name as projectName,
  b.name as budgetName,
  c.budgetLimit as categoryBudgetLimit
FROM Expense e
LEFT JOIN Project p ON e.projectId = p.id
LEFT JOIN Budget b ON e.budgetId = b.id
LEFT JOIN Category c ON e.category = c.name AND e.companyId = c.companyId
WHERE e.companyId = ?
  AND (e.status = ? OR ? = 'All')
  AND (e.category = ? OR ? = 'all')
  AND (e.employeeName ILIKE ? OR ? = '')
  AND (e.date >= ? OR ? IS NULL)
  AND (e.date <= ? OR ? IS NULL)
  AND (
    e.description ILIKE ? OR
    e.merchant ILIKE ? OR
    e.category ILIKE ?
  )
ORDER BY e.createdAt DESC
LIMIT ? OFFSET ?;
```

#### Statistics Aggregation Query
```sql
-- Expense statistics for dashboard
SELECT
  COUNT(*) as total,
  COUNT(CASE WHEN status = 'Pending' THEN 1 END) as pending,
  COUNT(CASE WHEN status = 'Approved' THEN 1 END) as approved,
  COUNT(CASE WHEN status = 'Rejected' THEN 1 END) as rejected,
  SUM(amount) as totalAmount,
  AVG(amount) as averageAmount,
  MAX(amount) as largestExpense,
  COUNT(DISTINCT employeeId) as activeEmployees
FROM Expense
WHERE companyId = ? AND date >= ? AND date <= ?;
```

#### Bulk Operations Query
```sql
-- Bulk status update
UPDATE Expense
SET status = ?, updatedAt = NOW()
WHERE id IN (?) AND companyId = ? AND status IN ('Draft', 'Pending');
```

### 2. Category Table
**Purpose**: Expense categories with budget limits and company-specific configuration
**Expenses Page Usage**: Category dropdowns, filtering, budget tracking

**Schema**:
```sql
CREATE TABLE Category (
  id          String   @id @default(cuid())
  name        String
  type        String                     -- Category type classification
  budgetLimit Decimal? @db.Decimal(12, 2) -- Monthly/quarterly budget limit
  companyId   String                     -- Company scope

  -- Foreign Key Constraints
  FOREIGN KEY (companyId) REFERENCES Company(id) ON DELETE CASCADE

  -- Constraints & Indexes
  UNIQUE KEY uk_category_company_name (companyId, name)
  INDEX idx_category_company_id (companyId)
  INDEX idx_category_company_type (companyId, type)
  INDEX idx_category_name (name)
)
```

**Category Management Queries**:

#### Get Company Categories
```sql
-- Fetch all categories for company with budget usage
SELECT
  c.id, c.name, c.type, c.budgetLimit,
  COALESCE(SUM(CASE WHEN MONTH(e.date) = MONTH(CURRENT_DATE) THEN e.amount END), 0) as currentMonthSpend,
  COALESCE(SUM(CASE WHEN YEAR(e.date) = YEAR(CURRENT_DATE) THEN e.amount END), 0) as currentYearSpend
FROM Category c
LEFT JOIN Expense e ON c.name = e.category
  AND c.companyId = e.companyId
  AND e.status = 'Approved'
  AND YEAR(e.date) = YEAR(CURRENT_DATE)
WHERE c.companyId = ?
GROUP BY c.id, c.name, c.type, c.budgetLimit
ORDER BY c.name;
```

#### Category Budget Analysis
```sql
-- Category spending vs budget analysis
SELECT
  c.name as category,
  c.budgetLimit,
  SUM(CASE WHEN MONTH(e.date) = MONTH(CURRENT_DATE) THEN e.amount END) as monthSpend,
  SUM(CASE WHEN QUARTER(e.date) = QUARTER(CURRENT_DATE) THEN e.amount END) as quarterSpend,
  ROUND(
    CASE
      WHEN c.budgetLimit > 0 THEN
        (SUM(CASE WHEN MONTH(e.date) = MONTH(CURRENT_DATE) THEN e.amount END) / c.budgetLimit) * 100
      ELSE 0
    END, 2
  ) as budgetUtilizationPercent
FROM Category c
LEFT JOIN Expense e ON c.name = e.category AND c.companyId = e.companyId
WHERE c.companyId = ? AND e.status = 'Approved'
GROUP BY c.name, c.budgetLimit
HAVING budgetUtilizationPercent > 80  -- Flag categories over 80% budget usage
ORDER BY budgetUtilizationPercent DESC;
```

### 3. Employee Table (Referenced)
**Purpose**: Employee information for expense attribution and approval workflows
**Expenses Page Usage**: Employee filtering, expense attribution, approval routing

**Key Fields Used in Expenses**:
- `id`: Primary key referenced by expenses
- `name`: Cached in expense for performance
- `companyId`: Company scope validation
- `role`: Used for approval workflow routing

### 4. Project Table (Referenced)
**Purpose**: Project association for expense tracking and project budgeting
**Expenses Page Usage**: Project-based expense filtering and reporting

### 5. Budget Table (Referenced)
**Purpose**: Budget tracking and expense approval against budget limits
**Expenses Page Usage**: Budget validation and spending analysis

## Database Relationships

### Expense Management Data Flow
```
Company (Platform)
├── Employees (Expense Submitters)
│   └── Expense (Employee's Expenses)
│       ├── Category (Expense Classification)
│       ├── Project (Optional Project Association)
│       ├── Budget (Optional Budget Tracking)
│       └── BankTransaction (Reconciliation - Future)
│
├── Categories (Company Expense Categories)
│   ├── Budget (Category Budget Limits)
│   └── Expense (Categorized Expenses)
│
└── Projects (Company Projects)
    ├── Budget (Project Budgets)
    └── Expense (Project Expenses)
```

### Key Foreign Key Dependencies
- **Expense.companyId** → **Company.id** (Company-scoped expenses)
- **Expense.employeeId** → **Employee.id** (Expense ownership)
- **Expense.projectId** → **Project.id** (Optional project association)
- **Expense.budgetId** → **Budget.id** (Optional budget tracking)
- **Category.companyId** → **Company.id** (Company-specific categories)
- **Budget.categoryId** → **Category.id** (Category budget limits)
- **Budget.projectId** → **Project.id** (Project budget limits)

## Index Strategy & Performance

### Primary Indexes (Already Defined)
```sql
-- Expense table indexes
CREATE INDEX idx_expense_company_id ON Expense(companyId);
CREATE INDEX idx_expense_company_date ON Expense(companyId, date);
CREATE INDEX idx_expense_company_status ON Expense(companyId, status);
CREATE INDEX idx_expense_company_employee ON Expense(companyId, employeeId);
CREATE INDEX idx_expense_company_category ON Expense(companyId, category);
CREATE INDEX idx_expense_project_id ON Expense(projectId);
CREATE INDEX idx_expense_employee_id ON Expense(employeeId);
CREATE INDEX idx_expense_date ON Expense(date);
CREATE INDEX idx_expense_status ON Expense(status);
CREATE INDEX idx_expense_created_at ON Expense(createdAt);

-- Category table indexes
CREATE INDEX idx_category_company_id ON Category(companyId);
CREATE INDEX idx_category_company_type ON Category(companyId, type);
CREATE UNIQUE INDEX uk_category_company_name ON Category(companyId, name);

-- Composite indexes for complex queries
CREATE INDEX idx_expense_company_date_status ON Expense(companyId, date, status);
CREATE INDEX idx_expense_company_category_date ON Expense(companyId, category, date);
CREATE INDEX idx_expense_employee_date ON Expense(employeeId, date);
```

### Query Performance Analysis ✅ EXCELLENT

**Main List Queries**: O(log n) with composite indexes on (companyId, date, status), supports complex filtering
**Analytics Queries**: O(n) aggregations optimized with company-scoped indexes, suitable for dashboard use
**Bulk Operations**: O(k) where k is number of affected rows, efficient for mass updates
**Category Queries**: O(log n) with unique constraints and company scoping

### Recommended Additional Indexes
```sql
-- For advanced analytics
CREATE INDEX idx_expense_company_category_status_date ON Expense(companyId, category, status, date);

-- For employee performance tracking
CREATE INDEX idx_expense_employee_status_date ON Expense(employeeId, status, date);

-- For budget analysis
CREATE INDEX idx_expense_budget_date ON Expense(budgetId, date);

-- For project expense tracking
CREATE INDEX idx_expense_project_status_date ON Expense(projectId, status, date);

-- For text search optimization (if using full-text search)
CREATE INDEX idx_expense_description_fts ON Expense USING gin(to_tsvector('english', description));
CREATE INDEX idx_expense_merchant_fts ON Expense USING gin(to_tsvector('english', merchant));
```

## Data Consistency & Constraints

### Foreign Key Constraints ✅ ENFORCED
- **Company References**: All expenses and categories scoped to valid companies
- **Employee References**: Expenses linked to valid employees
- **Project References**: Optional project associations with cascade protection
- **Budget References**: Optional budget tracking with null on delete

### Unique Constraints ✅ ENFORCED
- **Category Names**: Unique within company scope prevents duplicates
- **Expense IDs**: CUID generation ensures global uniqueness

### Check Constraints (Recommended)
```sql
-- Amount validation
ALTER TABLE Expense ADD CONSTRAINT chk_expense_amount_positive
  CHECK (amount > 0 AND amount <= 999999.99);

-- Date validation
ALTER TABLE Expense ADD CONSTRAINT chk_expense_date_not_future
  CHECK (date <= CURRENT_DATE + INTERVAL '1 day');

-- Currency validation
ALTER TABLE Expense ADD CONSTRAINT chk_expense_currency_valid
  CHECK (currency ~ '^[A-Z]{3}$');

-- Status transition validation (via triggers)
CREATE OR REPLACE FUNCTION validate_expense_status_transition()
RETURNS TRIGGER AS $$
BEGIN
  -- Prevent invalid status transitions
  IF OLD.status = 'Approved' AND NEW.status IN ('Draft', 'Pending') THEN
    RAISE EXCEPTION 'Cannot change status from Approved back to %', NEW.status;
  END IF;

  -- Require approval notes for rejections
  IF NEW.status = 'Rejected' AND (NEW.notes IS NULL OR NEW.notes = '') THEN
    RAISE EXCEPTION 'Rejection requires notes explaining the reason';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_expense_status_validation
  BEFORE UPDATE ON Expense
  FOR EACH ROW EXECUTE FUNCTION validate_expense_status_transition();
```

## Multi-Currency Support

### Currency Conversion Logic
```sql
-- Automatic base currency conversion
CREATE OR REPLACE FUNCTION convert_to_base_currency()
RETURNS TRIGGER AS $$
DECLARE
  base_currency text;
  conversion_rate decimal;
BEGIN
  -- Get company base currency
  SELECT currency INTO base_currency
  FROM Company WHERE id = NEW.companyId;

  -- If expense currency differs from base, convert
  IF NEW.currency != base_currency THEN
    -- Get conversion rate (from external API or cached rates)
    SELECT rate INTO conversion_rate
    FROM CurrencyRate
    WHERE from_currency = NEW.currency
      AND to_currency = base_currency
      AND date = CURRENT_DATE;

    IF conversion_rate IS NOT NULL THEN
      NEW.amountBase := NEW.amount * conversion_rate;
      NEW.fxRate := conversion_rate;
    ELSE
      -- Fallback: use stored rate or set to 1
      NEW.amountBase := NEW.amount;
      NEW.fxRate := 1;
    END IF;
  ELSE
    NEW.amountBase := NEW.amount;
    NEW.fxRate := 1;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_expense_currency_conversion
  BEFORE INSERT OR UPDATE ON Expense
  FOR EACH ROW EXECUTE FUNCTION convert_to_base_currency();
```

## OCR Processing & AI Features

### OCR Data Storage Schema
```sql
-- OCR results stored as JSON
{
  "amount": 125.50,
  "date": "2024-01-15",
  "merchant": "Restaurant ABC",
  "category": "Meals",
  "tax": 10.45,
  "tip": 25.00,
  "items": [
    {
      "description": "Grilled Salmon",
      "amount": 35.00,
      "quantity": 1
    }
  ],
  "confidence": {
    "amount": 0.95,
    "date": 0.88,
    "merchant": 0.92,
    "category": 0.76
  }
}
```

### AI Categorization Tracking
```sql
-- AI categorization decision logging
CREATE TABLE AICategorizationLog (
  id            String   @id @default(cuid())
  expenseId     String
  aiSuggestion  String   -- AI suggested category
  userChoice    String   -- User's final choice
  confidence    Decimal  @db.Decimal(3, 2)
  feedback      String?  -- User feedback on suggestion
  createdAt     DateTime @default(now())

  FOREIGN KEY (expenseId) REFERENCES Expense(id) ON DELETE CASCADE
  INDEX idx_ai_log_expense (expenseId)
  INDEX idx_ai_log_confidence (confidence)
);
```

## Security & Access Control

### Row-Level Security ✅ IMPLEMENTED
- **Company Isolation**: All queries filtered by companyId
- **Employee Ownership**: Users can only access their own expenses or have approval permissions
- **Status-Based Access**: Draft expenses only visible to owners, approved expenses visible to all

### Data Protection ✅ ENFORCED
- **PII Handling**: Employee names cached but linked to secure user records
- **Receipt Security**: File URLs with access tokens and expiration
- **Audit Logging**: All expense modifications tracked with user context

### Access Patterns
```sql
-- Employee expense access (own expenses only)
SELECT * FROM Expense
WHERE companyId = get_current_company_id()
  AND employeeId = get_current_user_id();

-- Manager expense access (all company expenses)
SELECT * FROM Expense
WHERE companyId = get_current_company_id();

-- Status-based filtering
SELECT * FROM Expense
WHERE companyId = get_current_company_id()
  AND (
    employeeId = get_current_user_id() OR  -- Own expenses
    status IN ('Pending', 'Approved')      -- Public expenses
  );
```

## Performance Optimization

### Query Optimization Strategies
- **Pagination**: Server-side pagination prevents large result sets
- **Index Usage**: Queries designed to leverage existing indexes
- **Materialized Views**: For expensive analytics queries (future enhancement)
- **Query Result Caching**: Redis caching for frequently accessed data

### Caching Strategy
- **Category Cache**: Company categories cached for 10 minutes
- **Employee Cache**: Employee names cached for 1 hour
- **Analytics Cache**: Dashboard statistics cached for 5 minutes
- **Exchange Rate Cache**: Currency rates cached for 1 hour

### Archive Strategy
```sql
-- Automatic expense archiving for old approved expenses
CREATE OR REPLACE FUNCTION archive_old_expenses()
RETURNS void AS $$
BEGIN
  -- Move expenses older than 2 years to archive table
  INSERT INTO ExpenseArchive
  SELECT * FROM Expense
  WHERE status = 'Approved'
    AND date < CURRENT_DATE - INTERVAL '2 years';

  -- Remove from active table
  DELETE FROM Expense
  WHERE status = 'Approved'
    AND date < CURRENT_DATE - INTERVAL '2 years';
END;
$$ LANGUAGE plpgsql;
```

## Scalability Considerations

### Large Company Support
- **Partitioning Strategy**: Future partitioning by companyId for companies with >100K expenses
- **Read Replicas**: Analytics queries can use read replicas
- **Archive Strategy**: Automatic archiving reduces active dataset size

### High Volume Handling
- **Batch Processing**: Bulk imports processed asynchronously
- **Queue System**: Expense approvals processed via job queues
- **Rate Limiting**: API rate limits prevent abuse during high volume periods

### Database Maintenance
- **Index Maintenance**: Regular index statistics updates
- **Table Partitioning**: Monthly partitions for large expense tables
- **Cleanup Jobs**: Scheduled deletion of old draft expenses

## Analytics & Reporting

### Built-in Analytics Queries
```sql
-- Monthly expense trends
SELECT
  DATE_TRUNC('month', date) as month,
  COUNT(*) as expense_count,
  SUM(amount) as total_amount,
  AVG(amount) as average_amount,
  COUNT(DISTINCT employeeId) as active_employees
FROM Expense
WHERE companyId = ? AND status = 'Approved'
  AND date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '12 months')
GROUP BY DATE_TRUNC('month', date)
ORDER BY month;

-- Category spending analysis
SELECT
  category,
  COUNT(*) as expense_count,
  SUM(amount) as total_spent,
  AVG(amount) as average_expense,
  MAX(amount) as largest_expense,
  ROUND(
    SUM(amount) / (SELECT SUM(amount) FROM Expense WHERE companyId = ? AND status = 'Approved') * 100,
    2
  ) as percentage_of_total
FROM Expense
WHERE companyId = ? AND status = 'Approved'
  AND date >= DATE_TRUNC('month', CURRENT_DATE)
GROUP BY category
ORDER BY total_spent DESC;

-- Employee spending patterns
SELECT
  employeeName,
  COUNT(*) as expense_count,
  SUM(amount) as total_spent,
  AVG(amount) as average_expense,
  STRING_AGG(DISTINCT category, ', ') as categories_used
FROM Expense
WHERE companyId = ? AND status = 'Approved'
  AND date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '3 months')
GROUP BY employeeId, employeeName
ORDER BY total_spent DESC;
```

### Advanced Analytics Support
- **Spending Trends**: Month-over-month and year-over-year analysis
- **Budget Compliance**: Spending vs budget limit tracking
- **Fraud Detection**: Anomaly detection for unusual expense patterns
- **Predictive Analytics**: Expense forecasting and budget recommendations

## Summary

The Expenses database schema provides a robust, scalable foundation for comprehensive expense management with:

- ✅ **Multi-currency support** with automatic conversion and exchange rate tracking
- ✅ **OCR processing capabilities** with confidence scoring and AI categorization
- ✅ **Complex approval workflows** with status tracking and audit trails
- ✅ **Company-scoped data isolation** with proper access controls
- ✅ **Performance optimization** through strategic indexing and caching
- ✅ **Extensible architecture** supporting projects, budgets, and advanced analytics
- ✅ **Comprehensive audit logging** for compliance and troubleshooting
- ✅ **Scalable design** supporting high-volume expense processing

The schema supports the complete expense lifecycle from submission through approval, payment, and reporting, with strong data consistency guarantees and performance optimizations for enterprise-scale expense management systems.
