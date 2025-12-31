# Dashboard Database Map

## Overview
The Dashboard aggregates data from multiple database tables to provide comprehensive business insights. All queries are scoped to the user's company via `companyId` filtering.

## Primary Database Tables

### 1. Expense Table
**Purpose**: Core expense data for dashboard metrics and charts  
**Schema**:
```sql
CREATE TABLE Expense (
  id            String   @id @default(cuid())
  amount        Decimal  @db.Decimal(12, 2)
  category      String
  subcategory   String?
  description   String
  date          DateTime
  merchant      String?
  status        ExpenseStatus @default(Draft)
  receiptUrl    String?
  employeeId    String
  employeeName  String
  paymentMethod String?
  notes         String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  companyId     String
  amountBase    Decimal  @db.Decimal(12, 2)
  currency      String   @default("USD")
  fxRate        Decimal  @default(1) @db.Decimal(12, 6)
  projectId     String?
  budgetId      String?

  -- Relations
  company       Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  employee      Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  project       Project? @relation(fields: [projectId], references: [id])
  budget        Budget?  @relation(fields: [budgetId], references: [id], onDelete: SetNull)

  -- Indexes
  @@index([companyId])
  @@index([companyId, date])
  @@index([companyId, status])
  @@index([companyId, employeeId])
  @@index([companyId, category])
  @@index([projectId])
  @@index([employeeId])
  @@index([date])
  @@index([status])
  @@index([createdAt])
  @@index([companyId, employeeId, date])
)
```

**Dashboard Usage**:
- Total expenses calculation
- Monthly expense trends
- Expense distribution by category
- Recent expenses list
- Budget variance calculations

**Key Fields Used**:
- `amount`, `category`, `date`, `status`
- `employeeName`, `companyId`
- `currency`, `fxRate` (for multi-currency)

### 2. Employee Table
**Purpose**: Employee data for organizational insights  
**Schema**:
```sql
CREATE TABLE Employee (
  id         String   @id @default(cuid())
  name       String
  email      String
  roleId     String?
  department String
  position   String
  salary     Decimal  @db.Decimal(12, 2)
  hireDate   DateTime
  status     String
  avatar     String?
  phone      String?
  address    String?
  companyId  String
  createdAt  DateTime @default(now())
  managerId  String?
  -- ... additional fields for PII and benefits

  company Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
  manager Employee? @relation("EmployeeManager", fields: [managerId], references: [id])

  @@index([companyId])
  @@index([department])
  @@index([status])
  @@index([hireDate])
  @@index([createdAt])
)
```

**Dashboard Usage**:
- Department distribution pie chart
- Employee count metrics
- Manager-employee relationships

**Key Fields Used**:
- `department`, `status`, `companyId`

### 3. Project Table
**Purpose**: Project data for status tracking and resource allocation  
**Schema**:
```sql
CREATE TABLE Project (
  id          String   @id @default(cuid())
  name        String
  description String?
  startDate   DateTime
  endDate     DateTime?
  status      String   @default("Active")
  budget      Decimal? @db.Decimal(12, 2)
  clientId    String?
  managerId   String?
  companyId   String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  company     Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  client      Client?  @relation(fields: [clientId], references: [id])
  manager     Employee? @relation(fields: [managerId], references: [id])
  assignments ProjectAssignment[]
  expenses    Expense[]
  timeEntries TimeEntry[]

  @@index([companyId])
  @@index([companyId, status])
  @@index([status])
  @@index([startDate])
  @@index([endDate])
  @@index([createdAt])
)
```

**Dashboard Usage**:
- Project status distribution pie chart
- Project count metrics
- Project expense allocations

**Key Fields Used**:
- `status`, `companyId`, `startDate`, `endDate`

### 4. Invoice Table (from Billing)
**Purpose**: Invoice data for revenue tracking  
**Schema**: (Referenced from billing module)
```sql
CREATE TABLE Invoice (
  id        String   @id @default(cuid())
  total     Decimal  @db.Decimal(12, 2)
  status    String
  createdAt DateTime @default(now())
  dueDate   DateTime
  companyId String
  -- ... additional billing fields

  company Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
)
```

**Dashboard Usage**:
- Invoice trends over time
- Revenue calculations
- Cash flow projections

**Key Fields Used**:
- `total`, `status`, `createdAt`, `dueDate`

### 5. Category Table
**Purpose**: Expense categories with budget limits  
**Schema**:
```sql
CREATE TABLE Category (
  id           String   @id @default(cuid())
  name         String
  type         String
  budgetLimit  Decimal? @db.Decimal(12, 2)
  companyId    String
  createdAt    DateTime @default(now())

  company Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
  expenses Expense[]

  @@index([companyId])
  @@index([name])
  @@index([type])
)
```

**Dashboard Usage**:
- Budget vs actual comparisons
- Category-wise expense breakdowns

**Key Fields Used**:
- `name`, `budgetLimit`, `companyId`

## Secondary/Related Tables

### TimeEntry Table
**Purpose**: Time tracking data for project analytics  
**Schema**:
```sql
CREATE TABLE TimeEntry (
  id          String   @id @default(cuid())
  employeeId  String
  projectId   String?
  date        DateTime
  hours       Decimal  @db.Decimal(5, 2)
  description String?
  companyId   String
  createdAt   DateTime @default(now())

  employee Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  project  Project? @relation(fields: [projectId], references: [id])

  @@index([companyId])
  @@index([employeeId])
  @@index([projectId])
  @@index([date])
)
```

### RateCard Table
**Purpose**: Billing rates for revenue calculations  
**Schema**:
```sql
CREATE TABLE RateCard (
  id         String   @id @default(cuid())
  employeeId String?
  projectId  String?
  hourlyRate Decimal  @db.Decimal(12, 2)
  companyId  String
  effectiveDate DateTime
  endDate    DateTime?

  company  Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  employee Employee? @relation(fields: [employeeId], references: [id])
  project  Project? @relation(fields: [projectId], references: [id])
)
```

### Integration Table
**Purpose**: Connected service status for dashboard indicators  
**Schema**:
```sql
CREATE TABLE Integration (
  id        String   @id @default(cuid())
  name      String
  type      String
  status    String   @default("Disconnected")
  lastSync  DateTime?
  settings  Json?
  companyId String

  company Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
)
```

## Database Relationships

### Dashboard Data Relationships
```
Company (1) ──── (M) Expense
    │
    ├─── (M) Employee
    │       └── (M) TimeEntry
    │
    ├─── (M) Project
    │       ├── (M) ProjectAssignment ─── (1) Employee
    │       ├── (M) Expense
    │       └── (M) TimeEntry
    │
    ├─── (M) Invoice
    ├─── (M) Category ─── (M) Expense
    ├─── (M) RateCard
    └─── (M) Integration
```

### Key Foreign Key Constraints
- `Expense.companyId` → `Company.id` (CASCADE)
- `Expense.employeeId` → `Employee.id` (CASCADE)
- `Expense.projectId` → `Project.id` (SET NULL)
- `Project.companyId` → `Company.id` (CASCADE)
- `Employee.companyId` → `Company.id` (CASCADE)

## Indexes & Performance

### Critical Indexes for Dashboard Queries
```sql
-- Expense table indexes
CREATE INDEX expense_company_date ON Expense(companyId, date);
CREATE INDEX expense_company_status ON Expense(companyId, status);
CREATE INDEX expense_company_category ON Expense(companyId, category);
CREATE INDEX expense_company_employee ON Expense(companyId, employeeId);

-- Project table indexes
CREATE INDEX project_company_status ON Project(companyId, status);

-- Employee table indexes
CREATE INDEX employee_company_department ON Employee(companyId, department);
```

### Query Performance Considerations
- All dashboard queries filter by `companyId` first
- Date range queries use composite indexes
- Aggregation queries leverage database indexes
- Large result sets are paginated at application layer

## Data Integrity & Constraints

### Required Fields
- `Expense`: `amount`, `category`, `description`, `date`, `employeeId`, `companyId`
- `Employee`: `name`, `email`, `department`, `companyId`
- `Project`: `name`, `startDate`, `companyId`

### Check Constraints
- `Expense.amount > 0`
- `Employee.salary >= 0`
- `Project.budget >= 0`
- `TimeEntry.hours > 0`

### Unique Constraints
- Employee email per company
- Project assignment per employee-project pair

## Migration Considerations

### Recent Schema Changes
- Added multi-currency support (`amountBase`, `currency`, `fxRate`)
- Enhanced employee PII fields
- Added project document management
- Implemented benefit plan tracking
- Added anomaly detection tables

### Backward Compatibility
- All new fields have default values
- Optional foreign keys use `SET NULL` on delete
- Existing data migration scripts provided

## Data Retention & Archival

### Active Data
- Expenses: Last 2 years (configurable)
- Time entries: Last 3 years
- Projects: All active + completed last year

### Archived Data
- Moved to separate archival tables
- Compressed and stored in cold storage
- Accessible via separate archival API

## Security Considerations

### Row Level Security
- All queries include `companyId` filter
- No cross-company data access possible
- Soft deletes maintain referential integrity

### Sensitive Data Handling
- Employee PII encrypted at rest
- Financial data uses DECIMAL precision
- Audit logs for all data modifications
