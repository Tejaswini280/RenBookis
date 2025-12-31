# Database Map - People Page

## Overview
The People page is a read-only dashboard that displays HR metrics and navigation. It doesn't perform direct database operations but relies on API endpoints that interact with multiple database tables. The data is aggregated from employee, leave, and payroll related tables.

## Database Tables Involved

### Primary Tables

#### employees
**Purpose**: Core employee information and organizational structure
**Key Fields**:
- `id` (Primary Key)
- `name`, `email` (Basic info)
- `role`, `department`, `position` (Organizational)
- `salary`, `hireDate`, `status` (Employment details)
- `avatar`, `phone`, `address` (Contact info)
- `emergencyContact*` (Emergency contacts)
- `healthInsurance`, `retirement401k`, `paidTimeOff` (Benefits)
- `dateOfBirth`, `nationality`, `maritalStatus` (Personal)
- `managerId` (Hierarchy - Foreign Key to employees)

**Relationships**:
- Self-referencing: `managerId` → `employees.id`
- One-to-many: employees → leave_requests (via employeeId)
- One-to-many: employees → payroll (via employeeId)

**Indexes Needed**:
- `status` (for active employee counts)
- `department` (for department aggregations)
- `managerId` (for hierarchy queries)

#### leave_requests
**Purpose**: Time-off and leave management
**Key Fields**:
- `id` (Primary Key)
- `employeeId` (Foreign Key to employees)
- `type` ('Vacation' | 'Sick' | 'Personal' | 'Maternity' | 'Paternity')
- `startDate`, `endDate`, `days`
- `reason`, `status` ('Pending' | 'Approved' | 'Rejected')
- `approvedBy`, `createdAt`, `updatedAt`

**Relationships**:
- Many-to-one: `employeeId` → `employees.id`

**Indexes Needed**:
- `employeeId` (for employee-specific queries)
- `status` (for pending request counts)
- `startDate`, `endDate` (for date range queries)

#### payroll
**Purpose**: Salary processing and payment records
**Key Fields**:
- `id` (Primary Key)
- `employeeId` (Foreign Key to employees)
- `period` (Pay period identifier)
- `grossPay`, `taxes`, `insurance`, `retirement`, `other`, `netPay`
- `status`, `payDate`, `createdAt`

**Relationships**:
- Many-to-one: `employeeId` → `employees.id`

**Indexes Needed**:
- `employeeId` (for employee payroll history)
- `period` (for pay period queries)
- `payDate` (for chronological sorting)

## Data Aggregation Queries

### Statistics Calculations
The People page displays several computed metrics that would require aggregation queries:

#### Total Employees Count
```sql
SELECT COUNT(*) as total_employees
FROM employees
WHERE status = 'Active'
```

#### Pending Leave Requests
```sql
SELECT COUNT(*) as pending_requests
FROM leave_requests
WHERE status = 'Pending'
```

#### Department Count
```sql
SELECT COUNT(DISTINCT department) as department_count
FROM employees
WHERE status = 'Active'
```

#### Monthly Payroll Total
```sql
SELECT SUM(salary / 12) as monthly_payroll
FROM employees
WHERE status = 'Active'
```

## Query Patterns

### Dashboard Load Query
The API endpoint `/employees` likely performs a complex join or multiple queries:

**Option 1: Multiple Separate Queries**
```sql
-- Employees
SELECT * FROM employees WHERE status = 'Active' ORDER BY name;

-- Leave Requests (recent)
SELECT * FROM leave_requests
WHERE createdAt >= DATE_SUB(NOW(), INTERVAL 30 DAY)
ORDER BY createdAt DESC LIMIT 50;

-- Payroll (recent periods)
SELECT * FROM payroll
ORDER BY payDate DESC LIMIT 100;
```

**Option 2: Single Complex Query with Joins**
```sql
SELECT
  e.*,
  lr.id as leave_id, lr.type as leave_type, lr.status as leave_status,
  lr.startDate, lr.endDate, lr.days, lr.reason,
  p.id as payroll_id, p.period, p.grossPay, p.netPay, p.payDate
FROM employees e
LEFT JOIN leave_requests lr ON e.id = lr.employeeId
  AND lr.createdAt >= DATE_SUB(NOW(), INTERVAL 30 DAY)
LEFT JOIN payroll p ON e.id = p.employeeId
  AND p.payDate >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
WHERE e.status = 'Active'
ORDER BY e.name, lr.createdAt DESC, p.payDate DESC;
```

## Real-time Data Updates

### Database Triggers/Change Streams
The real-time subscriptions suggest the backend uses database change streams or triggers:

**Possible Implementation**:
- MongoDB Change Streams
- PostgreSQL Logical Replication
- Database triggers with WebSocket notifications

**Event Types**:
- `employee:updated` → Employee record modified
- `leave:created` → New leave request inserted
- `leave:updated` → Leave request status changed
- `leave:deleted` → Leave request removed

## Performance Considerations

### Query Optimization
1. **Employee Count**: Use COUNT(*) with covering indexes
2. **Recent Leave**: Time-based partitioning on createdAt
3. **Payroll Aggregation**: Pre-computed monthly totals

### Caching Strategy
1. **Employee Stats**: Cache for 5-15 minutes
2. **Recent Activity**: Cache for 1-5 minutes
3. **Full Lists**: No caching (real-time requirements)

### Scalability Issues
1. **Large Organizations**: Employee table could have 10k+ records
2. **Leave History**: Could accumulate quickly
3. **Payroll Records**: Long-term retention requirements

## Data Integrity Constraints

### Foreign Key Constraints
- `leave_requests.employeeId` → `employees.id`
- `payroll.employeeId` → `employees.id`
- `employees.managerId` → `employees.id` (circular reference)

### Business Rules
- Employees must have unique email addresses
- Leave dates must be valid (startDate <= endDate)
- Payroll periods must not overlap for same employee
- Manager hierarchy must not create cycles

## Backup and Recovery

### Critical Data
- Employee personal information (PII)
- Payroll financial data
- Leave request audit trail

### Retention Policies
- Employee records: Indefinite
- Leave requests: 7 years (legal requirement)
- Payroll records: 7 years (tax requirement)

## Security Considerations

### Data Classification
- **Public**: Name, position, department
- **Internal**: Salary, personal contact info
- **Confidential**: Emergency contacts, medical leave

### Access Controls
- HR Managers: Full access to all data
- Department Managers: Access to their reports
- Employees: Access to own data only
- Auditors: Read-only access to all data

### Audit Requirements
- All changes to employee data logged
- Leave request approvals tracked
- Payroll modifications audited
- Access attempts monitored