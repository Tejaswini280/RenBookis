# Employees Page API Map

## Overview
The Employees page provides comprehensive HR management through multiple REST API endpoints supporting employee lifecycle management, leave requests, payroll processing, benefits administration, and organizational structure queries. The API supports company-scoped data isolation with complex role-based permissions for different HR operations.

## Primary API Endpoints

### 1. GET /api/employees - Get Employees List
**Purpose**: Fetch paginated list of employees with comprehensive filtering and role-based access
**File**: `server/src/routes/employees.ts`
**Method**: GET
**Auth**: Required with role-based permissions (`['employees:view']`)
**Company Scoped**: Yes (filtered by user's company)

**Query Parameters**:
```typescript
{
  page?: number;        // Default: 1, Max: 1000
  limit?: number;       // Default: 50, Max: 500
  search?: string;      // Text search across name, email, position, department
  department?: string;  // Filter by department name
  status?: string;      // Filter by status: 'Active', 'On Leave', 'Terminated'
  role?: string;        // Filter by role (Admin, Manager, Employee, etc.)
  sortBy?: string;      // Sort field: 'name', 'hireDate', 'salary', 'department'
  sortOrder?: string;   // Sort order: 'asc', 'desc'
  includeInactive?: boolean; // Include terminated employees (default: false)
}
```

**Request Example**:
```javascript
GET /api/employees?page=1&limit=20&department=Engineering&status=Active&sortBy=name&sortOrder=asc
```

**Response Structure**:
```json
{
  "employees": [
    {
      "id": "emp_123456",
      "companyId": "comp_789",
      "name": "John Doe",
      "email": "john.doe@company.com",
      "phone": "+1-555-0123",
      "avatar": "https://storage.example.com/avatars/john.jpg",
      "position": "Senior Software Engineer",
      "department": "Engineering",
      "role": "Employee",
      "salary": 95000.00,
      "hireDate": "2022-03-15",
      "status": "Active",
      "healthInsurance": true,
      "retirement401k": false,
      "paidTimeOff": 15,
      "managerId": "emp_789012",
      "emergencyContactName": "Jane Doe",
      "emergencyContactPhone": "+1-555-0124",
      "createdAt": "2022-03-15T09:00:00Z",
      "updatedAt": "2024-01-15T14:30:00Z"
    }
  ],
  "leaveRequests": [
    {
      "id": "leave_123",
      "employeeId": "emp_123456",
      "employeeName": "John Doe",
      "type": "Vacation",
      "startDate": "2024-02-01",
      "endDate": "2024-02-05",
      "days": 5,
      "reason": "Family vacation",
      "status": "Pending",
      "approvedBy": null,
      "createdAt": "2024-01-20T10:00:00Z"
    }
  ],
  "payroll": [
    {
      "id": "pay_123",
      "employeeId": "emp_123456",
      "employeeName": "John Doe",
      "period": "2024-01",
      "grossPay": 7916.67,
      "taxes": 1187.50,
      "insurance": 200.00,
      "retirement": 0.00,
      "netPay": 6529.17,
      "status": "Processed",
      "payDate": "2024-01-31T00:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 156,
    "pages": 8,
    "hasNext": true,
    "hasPrev": false
  },
  "stats": {
    "totalEmployees": 156,
    "activeEmployees": 142,
    "pendingLeaveRequests": 8,
    "totalPayroll": 1250000.00
  }
}
```

**Frontend Usage**:
- **Employee Directory**: Main table/grid data source with filtering
- **Dashboard Stats**: Real-time HR metrics calculation
- **Leave Management**: Pending leave requests display
- **Payroll Overview**: Recent payroll data for verification

### 2. POST /api/employees - Create Employee
**Purpose**: Create a new employee record with comprehensive validation and audit logging
**Method**: POST
**Auth**: Required with Admin/Manager permissions (`['employees:create']`)
**Company Scoped**: Yes (auto-assigned to user's company)

**Request Body** (Comprehensive):
```json
{
  "name": "John Doe",
  "email": "john.doe@company.com",
  "phone": "+1-555-0123",
  "position": "Software Engineer",
  "department": "Engineering",
  "role": "Employee",
  "salary": 75000.00,
  "hireDate": "2024-01-15",
  "status": "Active",

  "emergencyContactName": "Jane Doe",
  "emergencyContactPhone": "+1-555-0124",
  "emergencyContactRelationship": "Spouse",
  "emergencyContactEmail": "jane.doe@email.com",
  "emergencyContactAddress": "123 Main St, City, ST 12345",

  "healthInsurance": true,
  "retirement401k": false,
  "paidTimeOff": 10,

  "dateOfBirth": "1990-05-15",
  "nationality": "American",
  "maritalStatus": "Married",
  "city": "San Francisco",
  "state": "CA",
  "zipCode": "94105",
  "country": "USA",

  "education": [
    {
      "institution": "University of California",
      "degree": "Bachelor of Science",
      "field": "Computer Science",
      "startDate": "2012-09-01",
      "endDate": "2016-05-15",
      "gpa": "3.8",
      "honors": "Summa Cum Laude"
    }
  ],

  "professional": [
    {
      "company": "Tech Corp",
      "position": "Junior Developer",
      "startDate": "2016-06-01",
      "endDate": "2018-12-31",
      "description": "Developed web applications using React and Node.js",
      "achievements": [
        "Improved application performance by 40%",
        "Led migration to microservices architecture"
      ],
      "skills": ["JavaScript", "React", "Node.js", "AWS"]
    }
  ],

  "hobbies": [
    {
      "name": "Photography",
      "category": "Creative",
      "description": "Portrait and landscape photography",
      "skillLevel": "Advanced"
    }
  ]
}
```

**Validation Rules**:
- Required fields: name, email, department, position, hireDate
- Email uniqueness within company
- Salary range validation (configurable min/max)
- Date validations (hire date not in future, DOB reasonable age)
- Emergency contact information completeness
- Education and professional history validation
- File size limits for avatar uploads

**Response Structure**:
```json
{
  "id": "emp_789012",
  "companyId": "comp_789",
  "name": "John Doe",
  "email": "john.doe@company.com",
  "status": "Active",
  "createdAt": "2024-01-15T10:15:00Z",
  "updatedAt": "2024-01-15T10:15:00Z"
}
```

**Frontend Usage**:
- **Employee Creation**: Comprehensive form submission
- **Real-time Updates**: Triggers WebSocket broadcast
- **Audit Logging**: Automatic audit trail creation

### 3. PUT /api/employees/:id - Update Employee
**Purpose**: Update existing employee with status changes and field modifications
**Method**: PUT
**Auth**: Required with ownership/manager permissions
**Company Scoped**: Yes (user must belong to employee's company)

**URL Parameters**:
- `id`: Employee ID (UUID format, required)

**Request Body** (Partial Update Supported):
```json
{
  "status": "On Leave",
  "paidTimeOff": 12,
  "department": "Product Engineering",
  "salary": 85000.00
}
```

**Permission Matrix**:
- **Self**: Can update personal information, emergency contacts
- **Manager**: Can update team members' basic info, status, PTO
- **Admin**: Full update permissions on all fields
- **HR**: Can update benefits, personal information

**Business Rules**:
- Status transitions validated (Active ↔ On Leave ↔ Terminated)
- Salary changes logged with approval workflow
- Department changes may affect reporting structure
- PTO updates validated against company policy

**Response Structure**: Updated employee object with timestamps

**Frontend Usage**:
- **Employee Editing**: Form-based updates with validation
- **Status Changes**: Quick status toggles with confirmation
- **Bulk Updates**: Mass PTO or benefits adjustments

### 4. DELETE /api/employees/:id - Delete Employee
**Purpose**: Soft delete employee with comprehensive audit logging
**Method**: DELETE
**Auth**: Required with Admin permissions (`['employees:delete']`)
**Company Scoped**: Yes

**Business Rules**:
- Soft delete (status → 'Terminated') to preserve historical data
- Cascade effects on leave requests, time entries, projects
- Payroll records preserved for compliance
- Manager reassignments required for direct reports

**Audit Logging**:
```json
{
  "action": "employee:terminated",
  "entityType": "employee",
  "entityId": "emp_123",
  "details": {
    "name": "John Doe",
    "department": "Engineering",
    "terminationReason": "Voluntary resignation",
    "finalPayrollProcessed": true
  }
}
```

**Response Structure**:
```json
{
  "message": "Employee terminated successfully",
  "terminatedId": "emp_123",
  "affectedRecords": {
    "leaveRequests": 2,
    "timeEntries": 45,
    "projects": 3
  }
}
```

## Leave Management Endpoints

### 5. POST /api/employees/leave - Create Leave Request
**Purpose**: Submit leave request with approval workflow
**Method**: POST
**Auth**: Required with employee permissions (`['leave:create']`)
**Company Scoped**: Yes

**Request Body**:
```json
{
  "type": "Vacation",
  "startDate": "2024-02-01",
  "endDate": "2024-02-05",
  "days": 5,
  "reason": "Family vacation to celebrate anniversary",
  "attachmentUrl": "https://storage.example.com/attachments/medical_cert.pdf"
}
```

**Leave Types**:
- `Vacation`: Annual paid leave
- `Sick`: Medical leave
- `Personal`: Personal time off
- `Maternity`: Maternity leave
- `Paternity`: Paternity leave
- `Bereavement`: Bereavement leave

**Validation Rules**:
- Date range validation (start ≤ end)
- Business day calculations (excluding weekends)
- PTO balance validation for vacation requests
- Company policy compliance
- Attachment requirements for medical/sick leave

### 6. PUT /api/employees/leave/:id - Update Leave Request
**Purpose**: Approve/reject leave requests or update details
**Method**: PUT
**Auth**: Required with appropriate permissions
**Company Scoped**: Yes

**Permission Matrix**:
- **Employee**: Can update own pending requests
- **Manager**: Can approve/reject team member requests
- **HR**: Can approve any request within policy limits

**Status Transitions**:
- `Draft` → `Pending` (employee submission)
- `Pending` → `Approved` (manager approval)
- `Pending` → `Rejected` (manager rejection)
- `Approved` → `Cancelled` (employee cancellation)

### 7. GET /api/employees/leave - Get Leave Requests
**Purpose**: Fetch leave requests with filtering
**Method**: GET
**Auth**: Required with appropriate permissions
**Company Scoped**: Yes

**Query Parameters**:
```typescript
{
  status?: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  employeeId?: string;  // For manager view
  startDate?: string;   // Date range filtering
  endDate?: string;
  type?: string;        // Leave type filtering
}
```

## Payroll Management Endpoints

### 8. POST /api/employees/payroll - Process Payroll
**Purpose**: Calculate and process payroll for employees
**Method**: POST
**Auth**: Required with payroll permissions (`['payroll:create']`)
**Company Scoped**: Yes

**Complex Payroll Calculation Logic**:
```typescript
// Comprehensive payroll processing
const processPayrollForEmployee = async (employee, period) => {
  // 1. Base salary calculation
  const monthlySalary = employee.salary / 12;

  // 2. Project-based hourly rates
  const projectAssignments = employee.projectAssignments || [];
  const hourlyRate = projectAssignments.length > 0
    ? projectAssignments[0].hourlyRate
    : employee.salary / (40 * 52); // Default calculation

  // 3. Time tracking integration
  const timeEntries = await getTimeEntriesForPeriod(employee.id, period);
  const hoursWorked = timeEntries.reduce((sum, entry) => sum + entry.hours, 0);

  // 4. Overtime calculation
  const regularHours = Math.min(hoursWorked, 160); // 160 hours/month
  const overtimeHours = Math.max(0, hoursWorked - 160);
  const overtimeRate = hourlyRate * 1.5;

  // 5. Gross pay calculation
  const regularPay = regularHours * hourlyRate;
  const overtimePay = overtimeHours * overtimeRate;
  const grossPay = regularPay + overtimePay;

  // 6. Deductions calculation
  const taxRate = 0.20; // Simplified tax rate
  const taxes = grossPay * taxRate;

  const healthInsurance = employee.healthInsurance ? 200 : 0; // Monthly premium
  const retirement = employee.retirement401k ? (grossPay * 0.05) : 0; // 5% contribution

  const totalDeductions = taxes + healthInsurance + retirement;

  // 7. Net pay calculation
  const netPay = grossPay - totalDeductions;

  return {
    grossPay: Math.round(grossPay * 100) / 100,
    taxes: Math.round(taxes * 100) / 100,
    insurance: healthInsurance,
    retirement: Math.round(retirement * 100) / 100,
    netPay: Math.max(0, Math.round(netPay * 100) / 100) // Ensure non-negative
  };
};
```

### 9. GET /api/employees/payroll - Get Payroll Data
**Purpose**: Retrieve payroll records with filtering and analytics
**Method**: GET
**Auth**: Required with payroll permissions (`['payroll:view']`)
**Company Scoped**: Yes

**Query Parameters**:
```typescript
{
  employeeId?: string;  // Specific employee
  period?: string;      // YYYY-MM format
  status?: 'Draft' | 'Processed' | 'Paid';
  startDate?: string;   // Date range for analytics
  endDate?: string;
}
```

## Organization Management Endpoints

### 10. GET /api/employees/hierarchy - Get Organization Hierarchy
**Purpose**: Fetch organizational structure for visualization
**Method**: GET
**Auth**: Required with employee view permissions (`['employees:view']`)
**Company Scoped**: Yes

**Response Structure**:
```json
[
  {
    "id": "emp_123",
    "name": "Sarah Johnson",
    "email": "sarah@company.com",
    "position": "Engineering Manager",
    "department": "Engineering",
    "role": "Manager",
    "directReports": [
      {
        "id": "emp_456",
        "name": "John Doe",
        "email": "john@company.com",
        "position": "Senior Engineer",
        "department": "Engineering",
        "role": "Employee"
      }
    ]
  }
]
```

**Fallback Logic**: If hierarchy API fails, frontend constructs hierarchy from flat employee data based on department and role relationships.

### 11. POST /api/employees/payroll/calculate - Calculate Payroll Preview
**Purpose**: Preview payroll calculations before processing
**Method**: POST
**Auth**: Required with payroll permissions
**Company Scoped**: Yes

**Request Body**:
```json
{
  "employeeIds": ["emp_123", "emp_456"],
  "period": "2024-01",
  "previewOnly": true
}
```

**Response**: Detailed payroll breakdown with calculations but no persistence

### 12. POST /api/employees/resume/parse - Resume Parsing
**Purpose**: Parse uploaded resume/CV for employee data extraction
**Method**: POST (multipart/form-data)
**Auth**: Required with employee creation permissions
**File Limits**: 10MB per file, PDF/DOC/DOCX formats

**OCR and AI Processing**:
```typescript
const parseResume = async (file) => {
  // 1. Text extraction from document
  const extractedText = await extractTextFromDocument(file);

  // 2. AI-powered information extraction
  const parsedData = await aiParseResume(extractedText);

  return {
    personalInfo: {
      name: parsedData.name,
      email: parsedData.email,
      phone: parsedData.phone,
      address: parsedData.address
    },
    education: parsedData.education,
    experience: parsedData.experience,
    skills: parsedData.skills,
    confidence: parsedData.confidence
  };
};
```

## Advanced Analytics Endpoints

### 13. GET /api/employees/analytics - HR Analytics
**Purpose**: Comprehensive HR metrics and reporting
**Method**: GET
**Auth**: Required with analytics permissions
**Company Scoped**: Yes

**Response Structure**:
```json
{
  "headcount": {
    "total": 156,
    "byDepartment": {
      "Engineering": 45,
      "Sales": 23,
      "Marketing": 18
    },
    "byRole": {
      "Employee": 120,
      "Manager": 25,
      "Admin": 8,
      "Accountant": 3
    }
  },
  "turnover": {
    "rate": 0.12,
    "byDepartment": {
      "Engineering": 0.08,
      "Sales": 0.18
    },
    "averageTenure": 2.3
  },
  "compensation": {
    "averageSalary": 87500,
    "medianSalary": 82000,
    "byDepartment": {
      "Engineering": 95000,
      "Sales": 78000
    }
  },
  "leave": {
    "utilizationRate": 0.75,
    "byType": {
      "Vacation": 45,
      "Sick": 12,
      "Personal": 8
    }
  }
}
```

## Security & Access Control

### Authentication Requirements
- **All Endpoints**: Valid JWT token required
- **Session Validation**: Active session verification
- **Token Expiry**: Automatic refresh handling

### Authorization Matrix
| Endpoint | Method | Required Roles | Additional Checks |
|----------|--------|----------------|-------------------|
| `/employees` | GET | All authenticated | Company scope, role-based visibility |
| `/employees` | POST | Admin, Manager | Email uniqueness, salary validation |
| `/employees/:id` | PUT | Admin, Manager, Self | Field-level permissions, business rules |
| `/employees/:id` | DELETE | Admin | Soft delete, cascade effects |
| `/employees/leave` | POST | All employees | PTO balance, company policy |
| `/employees/payroll` | POST | Admin, Accountant | Complex calculation validation |
| `/employees/hierarchy` | GET | All authenticated | Department visibility rules |

### Data Protection
- **PII Encryption**: Sensitive data encrypted at rest
- **Access Logging**: All employee data access logged
- **Data Retention**: Configurable retention policies
- **GDPR Compliance**: Right to erasure, data portability

## Performance & Scalability

### Query Optimization
- **Employee List**: Indexed queries with pagination (50 items/page max)
- **Analytics**: Pre-computed aggregates with daily refresh
- **Hierarchy**: Cached organization structure with invalidation
- **Payroll**: Batch processing with progress tracking

### Caching Strategy
- **Employee Data**: 5-minute cache for frequently accessed records
- **Hierarchy**: 10-minute cache with department-based invalidation
- **Analytics**: 1-hour cache for complex aggregations
- **Payroll Calculations**: Computed on-demand with result caching

### Rate Limiting
- **Employee Creation**: 10 employees per hour per user
- **Bulk Operations**: 5 bulk operations per hour per user
- **API Calls**: 1000 requests per hour per user
- **File Uploads**: 20 uploads per hour per user

## Integration Points

### External Services
- **Document Storage**: AWS S3/Google Cloud for resume/avatar storage
- **OCR Service**: Google Cloud Vision/Azure OCR for resume parsing
- **Email Service**: SendGrid/Twilio for leave notifications
- **Calendar Integration**: Google Calendar/Outlook for leave blocking

### Third-party Integrations
- **HRIS Systems**: Workday, BambooHR, ADP integration
- **Payroll Systems**: Gusto, ADP, Paychex integration
- **Background Check**: Checkr, Sterling integration
- **Benefits Administration**: Benefits administration platform integration

## Error Handling & Monitoring

### Error Response Format
```json
{
  "error": "VALIDATION_ERROR",
  "message": "Employee email already exists in the company",
  "field": "email",
  "code": "EMPLOYEE_EMAIL_DUPLICATE",
  "timestamp": "2024-01-15T10:15:00Z"
}
```

### Audit Logging
**All employee operations are audit logged**:
```json
{
  "actorId": "user_456",
  "actorName": "Jane Smith",
  "action": "employee:updated",
  "entityType": "employee",
  "entityId": "emp_123",
  "companyId": "comp_789",
  "details": {
    "changes": {
      "salary": { "from": 75000, "to": 85000 },
      "department": { "from": "Engineering", "to": "Product" }
    },
    "reason": "Promotion and department transfer"
  },
  "timestamp": "2024-01-15T14:30:00Z",
  "ipAddress": "192.168.1.100",
  "userAgent": "Mozilla/5.0..."
}
```

### Monitoring & Alerts
- **Performance Metrics**: API response times and error rates tracked
- **Business Metrics**: Employee onboarding time, leave approval rates
- **Security Events**: Failed access attempts, data export activities
- **Compliance Monitoring**: Audit log integrity and retention verification

## Summary

The Employees API architecture provides a comprehensive HR management solution with:

✅ **Complete Employee Lifecycle**: Creation, updates, termination with full audit trails
✅ **Leave Management**: Request, approval, and tracking workflows
✅ **Payroll Processing**: Complex calculations with benefits and deductions
✅ **Organization Management**: Hierarchical structure visualization and management
✅ **Advanced Analytics**: Comprehensive HR metrics and reporting
✅ **Security & Compliance**: Role-based access, data encryption, audit logging
✅ **Integration Ready**: Multiple third-party system integration points
✅ **Performance Optimized**: Caching, pagination, and batch processing
✅ **Scalable Architecture**: Support for large organizations with complex hierarchies

The API supports the complete spectrum of HR operations from initial employee onboarding through ongoing management, benefits administration, payroll processing, and eventual termination, all with enterprise-grade security, compliance, and performance characteristics.
