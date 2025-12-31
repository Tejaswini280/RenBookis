# RenBooks API Documentation

## Overview

RenBooks is a comprehensive business management platform with multi-tenant architecture, RBAC (Role-Based Access Control), and integrated expense tracking, employee management, and project management features.

## Architecture

### Multi-Tenant Architecture
- Each company has isolated data with `companyId` enforcement
- Cross-company data access is strictly prevented
- All queries automatically filter by authenticated user's company

### User-Employee Relationship
- Users can exist without being employees (e.g., external consultants)
- Employees are always linked to users for authentication
- One-to-one relationship between User and Employee within a company

### RBAC Permission System
- Granular permissions based on resource:action pairs
- Hierarchical role inheritance
- Permission caching for performance
- Audit logging for all permission changes
- Superadmin role with platform-level access
- Company-specific role customization

### Enterprise Features
- **Multi-Company Workflows**: Cross-company relationships, resource sharing, inter-company transactions
- **Advanced Analytics**: Real-time KPIs, predictive analytics, custom reporting
- **Advanced Notifications**: Multi-channel notifications, templates, preferences
- **Real-time Updates**: WebSocket integration for instant UI updates
- **Performance Optimization**: Redis caching, database indexing, query optimization

## Authentication

### JWT Token Structure
```json
{
  "sub": "user_id",
  "email": "user@example.com",
  "companyId": "company_id",
  "role": "Employee",
  "permissions": ["employees:read", "expenses:create"],
  "iat": 1640995200,
  "exp": 1641081600,
  "iss": "renbooks",
  "aud": "renbooks-users"
}
```

### Authentication Endpoints

#### POST /api/auth/login
Authenticate user and return JWT token.

**Request:**
```json
{
  "email": "user@company.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "user@company.com",
    "companyId": "company_id",
    "role": "Employee"
  }
}
```

#### POST /api/auth/register
Register new user (admin only).

#### POST /api/auth/logout
Invalidate current session.

#### POST /api/auth/refresh
Refresh JWT token before expiration.

### MFA Endpoints

#### POST /api/auth/mfa/enable
Enable Multi-Factor Authentication.

#### POST /api/auth/mfa/verify
Verify MFA code.

#### POST /api/auth/mfa/disable
Disable MFA (requires MFA verification).

## Employees API

### GET /api/employees
Get all employees in user's company.

**Permissions Required:** `employees:read`

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 50)
- `search` - Search by name, email, or position
- `department` - Filter by department
- `status` - Filter by status (Active, On Leave, Terminated)

**Response:**
```json
{
  "employees": [
    {
      "id": "emp_123",
      "name": "John Doe",
      "email": "john@company.com",
      "role": "Manager",
      "department": "Engineering",
      "position": "Senior Developer",
      "salary": 85000,
      "hireDate": "2023-01-15",
      "status": "Active",
      "phone": "+1-555-0123",
      "address": "123 Main St, City, ST 12345",
      "manager": {
        "id": "emp_456",
        "name": "Jane Smith",
        "email": "jane@company.com"
      },
      "emergencyContactName": "Emergency Contact",
      "emergencyContactPhone": "+1-555-0199",
      "healthInsurance": true,
      "retirement401k": true,
      "paidTimeOff": 15,
      "createdAt": "2023-01-15T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 25,
    "pages": 1
  }
}
```

### GET /api/employees/hierarchy
Get organizational hierarchy.

**Permissions Required:** `employees:read`

**Response:**
```json
[
  {
    "id": "emp_ceo",
    "name": "CEO Name",
    "role": "CEO",
    "department": "Executive",
    "position": "Chief Executive Officer",
    "children": [
      {
        "id": "emp_cfo",
        "name": "CFO Name",
        "role": "CFO",
        "department": "Finance",
        "position": "Chief Financial Officer",
        "children": []
      }
    ]
  }
]
```

### POST /api/employees
Create new employee.

**Permissions Required:** `employees:create`

**Request:**
```json
{
  "name": "John Doe",
  "email": "john@company.com",
  "role": "Employee",
  "department": "Engineering",
  "position": "Software Developer",
  "salary": 75000,
  "hireDate": "2024-01-15",
  "phone": "+1-555-0123",
  "address": "123 Main St, City, ST 12345",
  "managerId": "emp_manager_id",
  "emergencyContactName": "Jane Doe",
  "emergencyContactPhone": "+1-555-0199",
  "emergencyContactRelationship": "Spouse",
  "healthInsurance": true,
  "retirement401k": false,
  "paidTimeOff": 10
}
```

### PATCH /api/employees/:id
Update employee information.

**Permissions Required:** `employees:update`

### DELETE /api/employees/:id
Delete employee.

**Permissions Required:** `employees:delete`

## Leave Management API

### GET /api/employees/leave
Get leave requests (combined with GET /api/employees).

### POST /api/employees/leave
Create leave request.

**Permissions Required:** `leave:create`

**Request:**
```json
{
  "employeeId": "emp_123",
  "type": "Vacation",
  "startDate": "2024-07-01",
  "endDate": "2024-07-05",
  "reason": "Summer vacation"
}
```

### PATCH /api/employees/leave/:id
Update leave request (approve/reject).

**Permissions Required:** `leave:update`

### DELETE /api/employees/leave/:id
Delete leave request.

**Permissions Required:** `leave:delete`

## Payroll API

### POST /api/employees/payroll
Create payroll entry.

**Permissions Required:** `payroll:create`

**Request:**
```json
{
  "employeeId": "emp_123",
  "period": "2024-06",
  "grossPay": 7500.00,
  "taxes": 1125.00,
  "insurance": 225.00,
  "retirement": 375.00,
  "other": 0.00,
  "netPay": 5775.00,
  "payDate": "2024-06-30"
}
```

## Expenses API

### GET /api/expenses
Get expenses with filtering and pagination.

**Permissions Required:** `expenses:read`

**Query Parameters:**
- `page`, `limit` - Pagination
- `status` - Filter by status (Draft, Pending, Approved, Rejected)
- `category` - Filter by category
- `employeeId` - Filter by employee
- `projectId` - Filter by project
- `dateFrom`, `dateTo` - Date range filter

### POST /api/expenses
Create new expense.

**Permissions Required:** `expenses:create`

**Request:**
```json
{
  "amount": 125.50,
  "category": "Office Supplies",
  "description": "Printer paper and ink cartridges",
  "date": "2024-01-15",
  "merchant": "Office Depot",
  "receiptUrl": "https://example.com/receipt.jpg",
  "projectId": "proj_123",
  "employeeId": "emp_current_user" // Optional, defaults to current user
}
```

### PATCH /api/expenses/:id
Update expense.

**Permissions Required:** `expenses:update`

### DELETE /api/expenses/:id
Delete expense.

**Permissions Required:** `expenses:delete`

## Projects API

### GET /api/projects
Get projects with filtering.

**Permissions Required:** `projects:read`

### POST /api/projects
Create new project.

**Permissions Required:** `projects:create`

**Request:**
```json
{
  "name": "Website Redesign",
  "description": "Complete overhaul of company website",
  "startDate": "2024-02-01",
  "endDate": "2024-06-30",
  "budget": 50000,
  "clientId": "client_123",
  "managerId": "emp_456"
}
```

## Time Tracking API

### GET /api/time
Get time entries.

**Permissions Required:** `time:read`

### POST /api/time
Create time entry.

**Permissions Required:** `time:create`

**Request:**
```json
{
  "employeeId": "emp_123",
  "projectId": "proj_456",
  "date": "2024-01-15",
  "startTime": "09:00",
  "endTime": "17:00",
  "description": "Website development",
  "billable": true
}
```

## User Management API

### GET /api/users/profile
Get current user profile with employee data.

**Response:**
```json
{
  "user": {
    "id": "user_123",
    "name": "John Doe",
    "email": "john@company.com",
    "companyId": "comp_456",
    "role": "Employee",
    "avatar": "https://example.com/avatar.jpg",
    "employeeId": "emp_789"
  },
  "employee": {
    "id": "emp_789",
    "name": "John Doe",
    "email": "john@company.com",
    "department": "Engineering",
    "position": "Senior Developer",
    "hireDate": "2023-01-15",
    "salary": 85000,
    "status": "Active",
    "phone": "+1-555-0123",
    "address": "123 Main St, City, ST 12345",
    "emergencyContactName": "Jane Doe",
    "emergencyContactPhone": "+1-555-0199",
    "healthInsurance": true,
    "retirement401k": true,
    "paidTimeOff": 15
  }
}
```

### PATCH /api/users/profile
Update user profile.

## Companies API

### GET /api/companies
Get company information.

**Permissions Required:** Company admin

### PATCH /api/companies
Update company settings.

## RBAC Permission System

### Permission Structure
Permissions follow the format: `resource:action`

**Available Resources:**
- `employees` - Employee management
- `expenses` - Expense tracking
- `projects` - Project management
- `time` - Time tracking
- `reports` - Reporting and analytics
- `users` - User management
- `companies` - Company settings
- `billing` - Invoice and billing management

**Available Actions:**
- `read` - View/list resources
- `create` - Create new resources
- `update` - Modify existing resources
- `delete` - Delete resources
- `approve` - Approve requests/reimbursements

### Role Hierarchy

1. **SuperAdmin** - Full system access
2. **Admin** - Full company access with restrictions
3. **FinanceManager** - Finance and accounting access
4. **HRManager** - Human resources access
5. **ProjectManager** - Project management access
6. **Accountant** - Accounting and financial reporting
7. **Manager** - Team management access
8. **Employee** - Basic employee access
9. **Viewer** - Read-only access
10. **Auditor** - Audit and compliance access

### Permission Checking
All API endpoints automatically check permissions based on the user's role and assigned permissions.

## Error Handling

### Error Response Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "field": "email",
      "value": "invalid-email",
      "expected": "valid email format"
    },
    "timestamp": "2024-01-15T10:30:00.000Z",
    "path": "/api/employees",
    "requestId": "req_123456"
  }
}
```

### Common Error Codes

- `UNAUTHORIZED` - Authentication required
- `FORBIDDEN` - Insufficient permissions
- `VALIDATION_ERROR` - Invalid input data
- `RESOURCE_NOT_FOUND` - Requested resource doesn't exist
- `RESOURCE_CONFLICT` - Resource already exists or conflict
- `INTERNAL_ERROR` - Server error
- `DATABASE_ERROR` - Database operation failed
- `RATE_LIMIT_EXCEEDED` - Too many requests
- `CROSS_COMPANY_ACCESS` - Attempted cross-company data access

## File Upload API

### POST /api/files/upload
Upload files with validation.

**Supported file types:**
- Images: PNG, JPG, JPEG, GIF, WebP
- Documents: PDF
- Maximum size: 10MB

**Request:**
```http
POST /api/files/upload
Content-Type: multipart/form-data

file: [file data]
```

**Response:**
```json
{
  "id": "file_123",
  "filename": "receipt.jpg",
  "url": "/uploads/receipt_123.jpg",
  "size": 245760,
  "contentType": "image/jpeg",
  "uploadedAt": "2024-01-15T10:30:00.000Z"
}
```

## Search API

### GET /api/search
Global search across multiple resources.

**Permissions Required:** `search:read`

**Query Parameters:**
- `q` - Search query
- `resources` - Comma-separated list of resources to search (employees,projects,expenses)
- `limit` - Maximum results per resource (default: 10)

**Response:**
```json
{
  "employees": [
    {
      "id": "emp_123",
      "name": "John Doe",
      "email": "john@company.com",
      "type": "employee"
    }
  ],
  "projects": [
    {
      "id": "proj_456",
      "name": "Website Project",
      "description": "Company website redesign",
      "type": "project"
    }
  ],
  "expenses": [
    {
      "id": "exp_789",
      "description": "Office supplies",
      "amount": 125.50,
      "type": "expense"
    }
  ]
}
```

## Analytics API

### GET /api/analytics/dashboard
Get dashboard analytics.

**Permissions Required:** `analytics:read`

### GET /api/analytics/expenses
Get expense analytics with trends.

### GET /api/analytics/projects
Get project performance metrics.

## Health Check API

### GET /api/health
System health check.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "environment": "production",
  "database": "healthy",
  "version": "1.0.0"
}
```

## Rate Limiting

- Authentication endpoints: 5 requests per 15 minutes
- General API endpoints: 100 requests per minute per user
- File upload: 10 uploads per hour per user

Rate limit headers are included in all responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 1640995260
```

## Multi-Company Workflows API

### Company Relationships

#### POST /api/multi-company/relationships
Create a new company relationship.

**Request:**
```json
{
  "relatedCompanyId": "uuid",
  "relationshipType": "partner|client|vendor|parent|subsidiary|competitor",
  "permissions": {
    "sharedProjects": true,
    "canApproveExpenses": false,
    "resourceAccess": ["projects", "documents"]
  },
  "metadata": {
    "partnershipStart": "2024-01-01",
    "contractValue": 50000
  }
}
```

**Response:**
```json
{
  "id": "uuid",
  "companyId": "uuid",
  "relatedCompanyId": "uuid",
  "relationshipType": "partner",
  "status": "active",
  "permissions": {...},
  "metadata": {...},
  "createdAt": "2024-01-01T00:00:00Z"
}
```

#### GET /api/multi-company/relationships
List company relationships with optional filtering.

**Query Parameters:**
- `relationshipType` - Filter by relationship type
- `status` - Filter by status (active|inactive|pending)
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)

#### PUT /api/multi-company/relationships/:id
Update relationship status and permissions.

### Shared Resources

#### POST /api/multi-company/resources/share
Share a resource with another company.

**Request:**
```json
{
  "resourceType": "project|employee|vendor|template|document",
  "resourceId": "uuid",
  "sharedWithCompanyId": "uuid",
  "accessLevel": "read|write|admin",
  "permissions": {
    "canComment": true,
    "canExport": false
  },
  "expiresAt": "2024-12-31T23:59:59Z"
}
```

#### GET /api/multi-company/resources/accessible
List resources accessible to the current company.

### Inter-Company Transactions

#### POST /api/multi-company/transactions
Create an inter-company transaction.

**Request:**
```json
{
  "toCompanyId": "uuid",
  "transactionType": "invoice|payment|expense|transfer",
  "amount": 5000.00,
  "description": "Consulting services for Q1",
  "referenceId": "REF-2024-001",
  "dueDate": "2024-02-01"
}
```

#### PUT /api/multi-company/transactions/:id/status
Update transaction status (approval workflow).

### Company Hierarchy

#### POST /api/multi-company/hierarchy
Create company hierarchy relationship.

#### GET /api/multi-company/hierarchy/tree
Get company hierarchy tree structure.

### Analytics Overview

#### GET /api/multi-company/analytics/overview
Get multi-company analytics overview.

## Advanced Analytics API

### Real-time KPIs

#### GET /api/analytics/kpis
Get real-time key performance indicators.

**Query Parameters:**
- `period` - Time period (day|week|month|quarter|year)
- `companyId` - Specific company (for superadmin)

### Predictive Analytics

#### GET /api/analytics/predictions
Get expense predictions and trends.

### Custom Reports

#### POST /api/analytics/reports
Generate custom report.

**Request:**
```json
{
  "name": "Q1 Expense Analysis",
  "type": "expense_analysis",
  "filters": {
    "dateFrom": "2024-01-01",
    "dateTo": "2024-03-31",
    "categories": ["Travel", "Meals"]
  },
  "groupBy": ["category", "department"],
  "format": "json|csv|pdf"
}
```

### Scheduled Reports

#### POST /api/analytics/scheduled-reports
Schedule automated report generation.

## Advanced Notifications API

### Notification Management

#### GET /api/notifications
List user notifications with filtering.

**Query Parameters:**
- `status` - unread|read|archived
- `type` - expense_approval|system|marketing
- `priority` - low|medium|high|urgent

#### PUT /api/notifications/:id/read
Mark notification as read.

### Notification Templates

#### GET /api/notifications/templates
List available notification templates.

#### POST /api/notifications/templates
Create custom notification template.

### Notification Preferences

#### GET /api/notifications/preferences
Get user's notification preferences.

#### PUT /api/notifications/preferences
Update notification preferences.

## WebSocket Events

The API supports real-time updates via WebSocket:

### Connection
```javascript
const socket = io('/api/socket', {
  auth: { token: 'jwt_token' }
});
```

### Events

#### Core Business Events
- `employee:updated` - Employee data changed
- `expense:created` - New expense submitted
- `expense:updated` - Expense modified
- `expense:approved` - Expense approved/rejected
- `project:updated` - Project status changed
- `leave:created` - New leave request submitted
- `leave:updated` - Leave request status changed
- `leave:deleted` - Leave request deleted
- `bill:created` - New bill created
- `bill:updated` - Bill status changed
- `vendor:created` - New vendor added
- `vendor:updated` - Vendor information updated

#### Multi-Company Events
- `relationship:created` - New company relationship established
- `relationship:updated` - Relationship modified
- `relationship:deleted` - Relationship removed
- `resource:shared` - Resource shared with another company
- `resource:accessed` - Shared resource accessed
- `resource:revoked` - Resource sharing revoked
- `transaction:created` - Inter-company transaction created
- `transaction:updated` - Transaction status changed
- `transaction:approved` - Transaction approved
- `transaction:completed` - Transaction completed
- `hierarchy:created` - Company hierarchy relationship created
- `hierarchy:updated` - Hierarchy modified

#### Notification Events
- `notification:received` - New notification for user
- `notification:read` - Notification marked as read
- `notification:archived` - Notification archived
- `notification:deleted` - Notification deleted
- `notification:bulk-action` - Bulk notification operation

#### Analytics Events
- `kpi:updated` - KPI values updated
- `report:generated` - Custom report completed
- `report:failed` - Report generation failed
- `prediction:updated` - Predictive analytics updated
- `scheduled-report:executed` - Scheduled report run

#### System Events
- `cache:invalidated` - Cache invalidated for resource
- `backup:completed` - Database backup completed
- `maintenance:started` - Maintenance window started
- `maintenance:completed` - Maintenance window completed

## Vendors API

### GET /api/vendors
Get all vendors for the authenticated user's company.

**Query Parameters:**
- `page` (number): Page number for pagination (default: 1)
- `limit` (number): Number of items per page (default: 20, max: 100)
- `search` (string): Search term for vendor name or email
- `status` (string): Filter by vendor status ('Active', 'Inactive')

**Response:**
```json
{
  "vendors": [
    {
      "id": "vendor_id",
      "name": "Vendor Name",
      "email": "vendor@email.com",
      "phone": "+1234567890",
      "paymentTerms": 30,
      "status": "Active",
      "services": ["Consulting", "IT Support"],
      "_count": {
        "bills": 5
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 50,
    "pages": 3
  }
}
```

### POST /api/vendors
Create a new vendor.

**Request:**
```json
{
  "name": "New Vendor",
  "email": "vendor@company.com",
  "phone": "+1234567890",
  "paymentTerms": 30,
  "services": ["Consulting"]
}
```

### PATCH /api/vendors/:id
Update a vendor.

### DELETE /api/vendors/:id
Delete a vendor.

## Bills API

### GET /api/bills
Get all bills for the authenticated user's company.

**Query Parameters:**
- `page`, `limit`: Pagination parameters
- `search`: Search term for bill number or description
- `status`: Filter by bill status
- `vendorId`: Filter by specific vendor
- `category`: Filter by bill category

**Response:**
```json
{
  "bills": [
    {
      "id": "bill_id",
      "billNumber": "BILL-2024-001",
      "vendorId": "vendor_id",
      "vendor": {
        "name": "Vendor Name",
        "email": "vendor@email.com"
      },
      "amount": 1500.00,
      "dueDate": "2024-02-01",
      "status": "Pending",
      "category": "Consulting"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 25,
    "pages": 2
  }
}
```

### POST /api/bills
Create a new bill.

**Request:**
```json
{
  "billNumber": "BILL-2024-001",
  "vendorId": "vendor_id",
  "amount": 1500.00,
  "dueDate": "2024-02-01",
  "description": "Consulting services",
  "category": "Consulting"
}
```

### GET /api/bills/:id/pdf
Generate and download PDF for a bill.

**Response:** PDF file download

### PATCH /api/bills/:id
Update a bill.

### DELETE /api/bills/:id
Delete a bill (only if status is 'Pending').

## SuperAdmin API

### GET /api/superadmin/dashboard
Get platform-wide dashboard statistics.

**Response:**
```json
{
  "overview": {
    "totalCompanies": 25,
    "activeCompanies": 23,
    "totalUsers": 150,
    "totalSuperAdmins": 2
  },
  "recentCompanies": [...],
  "recentUsers": [...]
}
```

### GET /api/superadmin/companies
List all companies across the platform.

### POST /api/superadmin/companies
Create a new company.

### PATCH /api/superadmin/companies/:id
Update company settings.

### DELETE /api/superadmin/companies/:id
Delete a company.

### GET /api/superadmin/users
List all users across companies.

### POST /api/superadmin/users/:id/promote
Promote user to superadmin.

### POST /api/superadmin/users/:id/demote
Demote superadmin to regular user.

### GET /api/superadmin/analytics
Get platform analytics data.

## Security Features

### Data Encryption
- Passwords hashed with bcrypt
- Sensitive data encrypted at rest
- JWT tokens with short expiration

### Audit Logging
- All user actions logged with timestamps
- Permission changes tracked
- Failed authentication attempts logged

### CORS Configuration
- Configurable origins
- Preflight request handling
- Secure headers enforcement

## Development

### Environment Variables
```bash
DATABASE_URL=postgresql://user:password@localhost:5432/renbooks
JWT_SECRET=your_jwt_secret
AWS_REGION=ap-south-1
AWS_S3_BUCKET=your_bucket
GOOGLE_VISION_API_KEY=your_api_key
```

### Running Tests
```bash
npm test
```

### API Documentation Generation
```bash
npm run docs
```

## Support

For API support or questions:
- Email: api-support@renbooks.com
- Documentation: https://docs.renbooks.com
- Status Page: https://status.renbooks.com
