# Dashboard API Map

## Overview
The Dashboard page aggregates data from multiple API endpoints to provide comprehensive business insights. All endpoints require authentication and are scoped to the user's company.

## Primary API Endpoints

### 1. GET /analytics
**Purpose**: Main dashboard statistics and analytics data  
**File**: `server/src/routes/analytics.ts`  
**Method**: GET  
**Auth**: Required (`authMiddleware()`)  
**Cache**: Short TTL (`CACHE_TTL.SHORT`)  
**Request**:
```
Headers: Authorization: Bearer <token>
Query: None
```
**Response**:
```json
{
  "cashFlowForecast": [
    { "month": "2024-01", "projectedIncome": 50000, "projectedExpenses": 35000 }
  ],
  "budgetItems": [
    { "category": "Office", "budgetedAmount": 5000, "actualAmount": 4200 }
  ],
  "financialKPIs": [
    { "name": "Revenue Growth", "value": 125000, "target": 100000, "change": 25, "trend": "up" }
  ],
  "nextMonthCashFlow": 15000,
  "budgetVariance": -2500,
  "budgetVariancePercent": -5.2
}
```
**Database Queries**:
- `Expense.findMany()` - All company expenses
- `Invoice.findMany()` - All company invoices
- `Category.findMany()` - All company categories
- `Integration.findMany()` - All company integrations
- `Project.findMany()` - All company projects with relations
- `TimeEntry.findMany()` - All company time entries
- `Employee.findMany()` - All company employees
- `RateCard.findMany()` - All company rate cards

**Processing Logic**:
- Calculates 6-month cash flow projections
- Computes budget variances
- Generates financial KPIs
- Performs anomaly detection
- Aggregates monthly trends

### 2. GET /expenses
**Purpose**: Recent expenses for dashboard list  
**File**: `server/src/routes/expenses.ts`  
**Method**: GET  
**Auth**: Required  
**Cache**: Medium TTL  
**Query Params**:
- `limit`: Number of records (default: 50)
- `offset`: Pagination offset
- `status`: Filter by status
- `employeeId`: Filter by employee
- `category`: Filter by category
- `startDate`/`endDate`: Date range filters

**Response**:
```json
[
  {
    "id": "exp_123",
    "amount": 250.50,
    "category": "Travel",
    "description": "Flight to conference",
    "date": "2024-01-15",
    "status": "Approved",
    "employeeName": "John Doe",
    "merchant": "United Airlines"
  }
]
```

### 3. GET /employees
**Purpose**: Employee data for department distribution chart  
**File**: `server/src/routes/employees.ts`  
**Method**: GET  
**Auth**: Required  
**Cache**: Medium TTL  
**Response Fields**: `department`, `role`, `salary`, `status`

### 4. GET /projects
**Purpose**: Project data for status distribution chart  
**File**: `server/src/routes/projects.ts`  
**Method**: GET  
**Auth**: Required  
**Response Includes**: `assignments`, `expenses`, `timeEntries`

### 5. GET /billing/invoices
**Purpose**: Invoice data for trends chart  
**File**: `server/src/routes/billing.ts`  
**Method**: GET  
**Auth**: Required  
**Response**:
```json
[
  {
    "id": "inv_123",
    "total": 5000.00,
    "status": "Paid",
    "createdAt": "2024-01-01T00:00:00Z",
    "dueDate": "2024-01-31T00:00:00Z"
  }
]
```

## Secondary API Endpoints

### GET /expenses/categories
**Purpose**: Expense categories for validation and display  
**Response**:
```json
[
  {
    "id": "cat_123",
    "name": "Travel",
    "type": "Business",
    "budgetLimit": 10000,
    "companyId": "comp_123"
  }
]
```

### POST /dev/comprehensive-seed (Development Only)
**Purpose**: Populate database with sample data  
**Auth**: Required  
**Dev Only**: Only available in development environment  
**Response**: Success/error message

## WebSocket Integration

### Expense Real-time Updates
**Events**:
- `expense:created` - New expense added
- `expense:updated` - Expense modified
- `expense:deleted` - Expense removed

**Data Structure**:
```json
{
  "id": "exp_123",
  "amount": 250.50,
  "category": "Travel",
  "description": "Flight to conference",
  "date": "2024-01-15",
  "status": "Approved",
  "employeeName": "John Doe"
}
```

## Database Relationships

### Dashboard Data Flow
```
Company (root)
├── Expenses (amounts, categories, dates)
├── Employees (departments, roles)
├── Projects (status, assignments)
├── Invoices (payments, dates)
├── Categories (budgets, types)
├── TimeEntries (hours, rates)
├── RateCards (billing rates)
└── Integrations (connected services)
```

### Key Relationships
- `Expense.employeeId` → `Employee.id`
- `Expense.category` → `Category.name`
- `Project.assignments` → `Employee[]`
- `TimeEntry.employeeId` → `Employee.id`
- `TimeEntry.projectId` → `Project.id`
- `Invoice.companyId` → `Company.id`

## Error Handling

### API Error Responses
- **401 Unauthorized**: Invalid/missing authentication
- **403 Forbidden**: Insufficient permissions
- **500 Internal Server Error**: Database/query failures
- **429 Too Many Requests**: Rate limiting

### Client Error Handling
- Network failures: Retry with exponential backoff
- 4xx errors: Show user-friendly messages
- 5xx errors: Show generic error with retry option
- Timeout: 30-second timeout with cancellation

## Caching Strategy

### Cache TTL Values
- **Analytics**: Short (5 minutes) - frequently changing data
- **Expenses**: Medium (15 minutes) - moderate change frequency
- **Employees/Projects**: Medium (15 minutes) - stable data
- **Categories**: Long (1 hour) - rarely changes

### Cache Invalidation
- Real-time WebSocket updates bypass cache
- Manual refresh triggers fresh API calls
- Company context changes clear all caches

## Performance Considerations

### Query Optimization
- Uses Prisma `findMany` with selective field fetching
- Includes only necessary relations
- Filters by `companyId` for tenant isolation
- Aggregates data in application layer vs database

### Data Processing
- Memoized calculations in React components
- Lazy loading of heavy chart components
- Progressive enhancement for large datasets
- Client-side filtering and sorting

## Security Considerations

### Data Access Control
- All queries filtered by `companyId` from JWT
- RBAC permissions checked for sensitive operations
- No cross-company data leakage
- Encrypted sensitive fields (geo-location data)

### Input Validation
- Server-side validation on all parameters
- Sanitization of user inputs
- Type checking with Zod schemas
- Rate limiting on analytics endpoints

## Monitoring & Observability

### Analytics Events
- Page load performance metrics
- API response times
- Error rates by endpoint
- User interaction patterns

### Logs
- API request/response logging
- Database query performance
- Error stack traces
- User action audit trails
