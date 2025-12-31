# Input to Database Mapping Matrix

## TL;DR Summary Table

| Page/Form | Input Field | DB Table.Column | Data Type | Constraints | Validation | Status | Notes |
|-----------|-------------|-----------------|-----------|-------------|------------|---------|--------|
| Expense Form | amount | Expense.amount (Decimal) | Decimal(12,2) | > 0 | ✅ Client + Server | ✅ OK | Currency conversion applied |
| Expense Form | category | Expense.category (String) | VARCHAR | Required | ✅ Client + Server | ✅ OK | Must exist in Category table |
| Expense Form | description | Expense.description (String) | TEXT | Required | ✅ Client + Server | ✅ OK | Min 1 char |
| Employee Form | name | Employee.name (String) | VARCHAR | Required | ✅ Client + Server | ✅ OK | Min 2 chars |
| Employee Form | email | Employee.email (String) | VARCHAR UNIQUE | Valid email | ✅ Client + Server | ✅ OK | Company-scoped uniqueness |
| Employee Form | salary | Employee.salary (Decimal) | Decimal(12,2) | >= 0 | ✅ Client + Server | ✅ OK | Annual salary |

## Complete Input-to-Database Mapping

### 1. Expense Form (`/expenses` → `src/components/expenses/ExpenseForm.tsx`)

| Frontend Input | Database Mapping | Data Type | Constraints | Validation | Status | Notes |
|----------------|------------------|-----------|-------------|------------|---------|--------|
| amount | Expense.amount | Decimal(12,2) | > 0.01 | ✅ Zod + Server | ✅ OK | Multiplied by fxRate for amountBase |
| currency | Expense.currency | String | USD/EUR/GBP/INR | ✅ Zod + Server | ✅ OK | Default: USD |
| fxRate | Expense.fxRate | Decimal(12,6) | > 0 | ✅ Zod + Server | ✅ OK | Default: 1.0 |
| category | Expense.category | String | Required, exists in Category | ✅ Zod + Server | ✅ OK | References Category.name |
| description | Expense.description | Text | Required, min 1 char | ✅ Zod + Server | ✅ OK | |
| date | Expense.date | DateTime | Required, not future | ✅ Zod + Server | ✅ OK | |
| merchant | Expense.merchant | String | Optional | ✅ Zod | ✅ OK | OCR extracted |
| paymentMethod | Expense.paymentMethod | String | Required | ✅ Zod + Server | ✅ OK | |
| notes | Expense.notes | Text | Optional | ✅ Zod | ✅ OK | |
| receipt (file) | Expense.receiptUrl | String | Optional, file upload | ✅ Server | ✅ OK | S3 URL stored |
| projectId | Expense.projectId | String | Optional, FK to Project | ✅ Server | ✅ OK | |

### 2. Employee Form (`/employees` → `src/components/employees/EmployeeForm.tsx`)

| Frontend Input | Database Mapping | Data Type | Constraints | Validation | Status | Notes |
|----------------|------------------|-----------|-------------|------------|---------|--------|
| name | Employee.name | String | Required, 2-100 chars | ✅ Zod + Server | ✅ OK | |
| email | Employee.email | String UNIQUE | Valid email | ✅ Zod + Server | ✅ OK | Company-scoped unique |
| role | Employee.role | Enum | Admin/Manager/etc. | ✅ Zod + Server | ✅ OK | |
| department | Employee.department | String | Required | ✅ Zod + Server | ✅ OK | |
| position | Employee.position | String | Required | ✅ Zod + Server | ✅ OK | |
| salary | Employee.salary | Decimal(12,2) | >= 0 | ✅ Zod + Server | ✅ OK | Annual salary |
| hireDate | Employee.hireDate | DateTime | Required, not future | ✅ Zod + Server | ✅ OK | |
| phone | Employee.phone | String | Optional | ✅ Zod | ✅ OK | |
| address | Employee.address | String | Optional | ✅ Zod | ✅ OK | |
| emergencyContactName | Employee.emergencyContactName | String | Optional | ✅ Zod | ✅ OK | JSON stored |
| emergencyContactPhone | Employee.emergencyContactPhone | String | Optional | ✅ Zod | ✅ OK | JSON stored |
| emergencyContactEmail | Employee.emergencyContactEmail | String | Valid email if provided | ✅ Zod | ✅ OK | JSON stored |
| emergencyContactRelationship | Employee.emergencyContactRelationship | String | Optional | ✅ Zod | ✅ OK | JSON stored |
| emergencyContactAddress | Employee.emergencyContactAddress | String | Optional | ✅ Zod | ✅ OK | JSON stored |
| healthInsurance | Employee.healthInsurance | Boolean | Default: false | ✅ Zod | ✅ OK | JSON stored |
| retirement401k | Employee.retirement401k | Boolean | Default: false | ✅ Zod | ✅ OK | JSON stored |
| paidTimeOff | Employee.paidTimeOff | Integer | >= 0 | ✅ Zod | ✅ OK | JSON stored |
| dateOfBirth | Employee.dateOfBirth | DateTime | Optional, not future | ✅ Zod | ✅ OK | JSON stored |
| nationality | Employee.nationality | String | Optional | ✅ Zod | ✅ OK | JSON stored |
| maritalStatus | Employee.maritalStatus | String | Optional | ✅ Zod | ✅ OK | JSON stored |
| city | Employee.city | String | Optional | ✅ Zod | ✅ OK | JSON stored |
| state | Employee.state | String | Optional | ✅ Zod | ✅ OK | JSON stored |
| zipCode | Employee.zipCode | String | Optional | ✅ Zod | ✅ OK | JSON stored |
| country | Employee.country | String | Optional | ✅ Zod | ✅ OK | JSON stored |

### 3. Employee Education Sub-Form

| Frontend Input | Database Mapping | Data Type | Constraints | Validation | Status | Notes |
|----------------|------------------|-----------|-------------|------------|---------|--------|
| institution | EmployeeEducation.institution | String | Required | ✅ Zod | ✅ OK | Separate table |
| degree | EmployeeEducation.degree | String | Required | ✅ Zod | ✅ OK | |
| field | EmployeeEducation.field | String | Required | ✅ Zod | ✅ OK | |
| startDate | EmployeeEducation.startDate | DateTime | Required | ✅ Zod | ✅ OK | |
| endDate | EmployeeEducation.endDate | DateTime | Optional | ✅ Zod | ✅ OK | |
| gpa | EmployeeEducation.gpa | String | Optional | ✅ Zod | ✅ OK | |
| honors | EmployeeEducation.honors | String | Optional | ✅ Zod | ✅ OK | |
| description | EmployeeEducation.description | String | Optional | ✅ Zod | ✅ OK | |

### 4. Employee Professional Experience Sub-Form

| Frontend Input | Database Mapping | Data Type | Constraints | Validation | Status | Notes |
|----------------|------------------|-----------|-------------|------------|---------|--------|
| company | EmployeeProfessional.company | String | Required | ✅ Zod | ✅ OK | Separate table |
| position | EmployeeProfessional.position | String | Required | ✅ Zod | ✅ OK | |
| startDate | EmployeeProfessional.startDate | DateTime | Required | ✅ Zod | ✅ OK | |
| endDate | EmployeeProfessional.endDate | DateTime | Optional | ✅ Zod | ✅ OK | |
| description | EmployeeProfessional.description | String | Required | ✅ Zod | ✅ OK | |
| achievements | EmployeeProfessional.achievements | String[] | Required, min 1 | ✅ Zod | ✅ OK | JSON array |
| skills | EmployeeProfessional.skills | String[] | Required, min 1 | ✅ Zod | ✅ OK | JSON array |

### 5. Employee Hobbies Sub-Form

| Frontend Input | Database Mapping | Data Type | Constraints | Validation | Status | Notes |
|----------------|------------------|-----------|-------------|------------|---------|--------|
| name | EmployeeHobby.name | String | Required | ✅ Zod | ✅ OK | Separate table |
| category | EmployeeHobby.category | String | Required | ✅ Zod | ✅ OK | |
| description | EmployeeHobby.description | String | Optional | ✅ Zod | ✅ OK | |
| skillLevel | EmployeeHobby.skillLevel | Enum | Beginner/Intermediate/Advanced/Expert | ✅ Zod | ✅ OK | |

### 6. Leave Request Form (`/employees` → `src/components/employees/LeaveRequestForm.tsx`)

| Frontend Input | Database Mapping | Data Type | Constraints | Validation | Status | Notes |
|----------------|------------------|-----------|-------------|------------|---------|--------|
| employeeId | LeaveRequest.employeeId | String | Required, FK to Employee | ✅ Server | ✅ OK | Auto-set from user |
| type | LeaveRequest.type | String | Required | ✅ Zod + Server | ✅ OK | |
| startDate | LeaveRequest.startDate | DateTime | Required, not past | ✅ Zod + Server | ✅ OK | |
| endDate | LeaveRequest.endDate | DateTime | Required, after start | ✅ Zod + Server | ✅ OK | |
| days | LeaveRequest.days | Integer | Auto-calculated | ✅ Server | ✅ OK | Calculated from dates |
| reason | LeaveRequest.reason | Text | Required, min 1 char | ✅ Zod + Server | ✅ OK | |
| status | LeaveRequest.status | String | Default: 'Pending' | ✅ Server | ✅ OK | |

### 7. Client Form (`/billing` → `src/components/billing/ClientForm.tsx`)

| Frontend Input | Database Mapping | Data Type | Constraints | Validation | Status | Notes |
|----------------|------------------|-----------|-------------|------------|---------|--------|
| name | Client.name | String | Required | ✅ Client | ✅ OK | |
| email | Client.email | String UNIQUE | Valid email | ✅ Client | ✅ OK | Company-scoped unique |
| phone | Client.phone | String | Optional | ✅ Client | ✅ OK | |
| address | Client.address | String | Optional | ✅ Client | ✅ OK | |
| taxId | Client.taxId | String | Optional | ✅ Client | ✅ OK | |
| paymentTerms | Client.paymentTerms | Integer | Required | ✅ Client | ✅ OK | Days |

### 8. Invoice Form (`/billing` → `src/components/billing/InvoiceForm.tsx`)

| Frontend Input | Database Mapping | Data Type | Constraints | Validation | Status | Notes |
|----------------|------------------|-----------|-------------|------------|---------|--------|
| invoiceNumber | Invoice.invoiceNumber | String UNIQUE | Required | ✅ Client | ✅ OK | Company-scoped unique |
| clientId | Invoice.clientId | String | Required, FK to Client | ✅ Client | ✅ OK | |
| issueDate | Invoice.issueDate | DateTime | Required | ✅ Client | ✅ OK | |
| dueDate | Invoice.dueDate | DateTime | Required, after issue | ✅ Client | ✅ OK | |
| subtotal | Invoice.subtotal | Decimal(12,2) | Auto-calculated | ✅ Server | ✅ OK | |
| taxRate | Invoice.taxRate | Decimal(5,2) | 0-100 | ✅ Client | ✅ OK | |
| taxAmount | Invoice.taxAmount | Decimal(12,2) | Auto-calculated | ✅ Server | ✅ OK | |
| total | Invoice.total | Decimal(12,2) | Auto-calculated | ✅ Server | ✅ OK | |
| status | Invoice.status | String | Required | ✅ Client | ✅ OK | |
| paymentMethod | Invoice.paymentMethod | String | Optional | ✅ Client | ✅ OK | |
| notes | Invoice.notes | String | Optional | ✅ Client | ✅ OK | |

### 9. Project Form (`/projects`)

| Frontend Input | Database Mapping | Data Type | Constraints | Validation | Status | Notes |
|----------------|------------------|-----------|-------------|------------|---------|--------|
| name | Project.name | String | Required | ✅ Client | ✅ OK | |
| description | Project.description | Text | Optional | ✅ Client | ✅ OK | |
| startDate | Project.startDate | DateTime | Required | ✅ Client | ✅ OK | |
| endDate | Project.endDate | DateTime | Optional, after start | ✅ Client | ✅ OK | |
| budget | Project.budget | Decimal(12,2) | >= 0 | ✅ Client | ✅ OK | |
| clientId | Project.clientId | String | Optional, FK to Client | ✅ Client | ✅ OK | |
| managerId | Project.managerId | String | Optional, FK to Employee | ✅ Client | ✅ OK | |

### 10. Time Entry Form (`/time-tracking`)

| Frontend Input | Database Mapping | Data Type | Constraints | Validation | Status | Notes |
|----------------|------------------|-----------|-------------|------------|---------|--------|
| employeeId | TimeEntry.employeeId | String | Required, FK to Employee | ✅ Server | ✅ OK | Auto-set from user |
| projectId | TimeEntry.projectId | String | Optional, FK to Project | ✅ Client | ✅ OK | |
| date | TimeEntry.date | DateTime | Required | ✅ Client | ✅ OK | |
| startTime | TimeEntry.startTime | DateTime | Required | ✅ Client | ✅ OK | |
| endTime | TimeEntry.endTime | DateTime | Optional | ✅ Client | ✅ OK | |
| hours | TimeEntry.hours | Decimal(5,2) | Auto-calculated or manual | ✅ Server | ✅ OK | |
| description | TimeEntry.description | Text | Optional | ✅ Client | ✅ OK | |
| category | TimeEntry.category | String | Optional | ✅ Client | ✅ OK | |
| billable | TimeEntry.billable | Boolean | Default: true | ✅ Client | ✅ OK | |

## Validation Consistency Analysis

### Frontend vs Backend Validation Parity

| Field Type | Frontend (Zod) | Backend | Status | Notes |
|------------|----------------|---------|---------|--------|
| Email | ✅ Format validation | ✅ Format + uniqueness | ✅ OK | Company-scoped uniqueness |
| Required strings | ✅ Min length | ✅ Min length | ✅ OK | Consistent validation |
| Numbers | ✅ Range validation | ✅ Range validation | ✅ OK | Consistent constraints |
| Dates | ✅ Format + future check | ✅ Format + business rules | ✅ OK | Some business rules only server-side |
| File uploads | ✅ Type + size | ✅ Type + size + processing | ✅ OK | Server handles storage |

### Missing Validations

| Issue | Location | Impact | Priority |
|-------|----------|--------|----------|
| Leave request date range limits | Server only | Business rule enforcement | Medium |
| Expense category existence check | Server only | Data integrity | Low |
| File type validation consistency | Frontend missing some types | User experience | Low |
| Password strength requirements | Frontend missing | Security | High |

## Data Flow Analysis

### Form Submission Patterns

1. **Client-side Validation**: Zod schemas validate input format and basic constraints
2. **Server-side Validation**: Duplicate validation with business rules
3. **Database Constraints**: Prisma schema enforces data types and relationships
4. **Error Handling**: Client displays validation errors with specific field targeting

### Multi-tenant Data Isolation

- All business entities include `companyId` foreign key
- Server middleware automatically scopes queries by authenticated user's company
- Cross-company data access prevented at query level
- Unique constraints properly scoped within companies

### Real-time Updates

- Form submissions trigger Socket.IO events for live updates
- Company-scoped rooms ensure proper multi-tenant isolation
- UI components subscribe to relevant events for automatic refresh
- Missing events for employees/leave requests cause UI staleness

## Recommendations

### Critical Fixes Needed

1. **Implement Missing Endpoint**: `PATCH /api/employees/leave/:id` for leave request updates
2. **Add Real-time Events**: Emit `employee:updated`, `leave:created|updated|deleted`
3. **Fix Document Search**: Implement actual document search logic
4. **Wire Integration UI**: Connect frontend buttons to server endpoints
5. **Security**: Replace default JWT secret in production

### Enhancement Opportunities

1. **Validation Standardization**: Create shared validation schemas between FE/BE
2. **Error Message Consistency**: Standardize error response formats
3. **File Upload UX**: Improve upload progress and error handling
4. **Real-time Feedback**: Add optimistic updates for better UX
5. **Audit Logging**: Implement comprehensive form submission logging
