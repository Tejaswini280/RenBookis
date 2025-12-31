# Expenses Page API Map

## Overview
The Expenses page provides comprehensive expense management through multiple REST API endpoints supporting CRUD operations, bulk actions, category management, import/export functionality, and real-time updates via WebSocket. The API supports company-scoped data isolation with role-based permissions for different expense operations.

## Primary API Endpoints

### 1. GET /api/expenses - Get Expenses List
**Purpose**: Fetch paginated list of expenses with filtering and search capabilities
**File**: `server/src/routes/expenses.ts`
**Method**: GET
**Auth**: Required (`authMiddleware()`)
**Company Scoped**: Yes (filtered by user's company)

**Query Parameters**:
```typescript
{
  page?: number;        // Default: 1, Max: 1000
  limit?: number;       // Default: 50, Max: 500
  search?: string;      // Text search across description, merchant, category
  status?: string;      // Filter by status: 'Draft', 'Pending', 'Approved', 'Rejected'
  category?: string;    // Filter by category name
  employeeId?: string;  // Filter by employee ID
  dateFrom?: string;    // ISO date string for start date
  dateTo?: string;      // ISO date string for end date
  sortBy?: string;      // Sort field: 'date', 'amount', 'status', 'createdAt'
  sortOrder?: string;   // Sort order: 'asc', 'desc'
}
```

**Request Example**:
```javascript
GET /api/expenses?page=1&limit=20&status=Pending&category=Meals&dateFrom=2024-01-01&sortBy=date&sortOrder=desc
```

**Response Structure**:
```json
{
  "data": [
    {
      "id": "exp_123456",
      "companyId": "comp_789",
      "employeeId": "user_456",
      "employeeName": "John Doe",
      "amount": 45.67,
      "currency": "USD",
      "fxRate": 1.0,
      "category": "Meals",
      "description": "Business lunch with client",
      "merchant": "Restaurant ABC",
      "date": "2024-01-15",
      "paymentMethod": "Personal - Reimbursement",
      "status": "Pending",
      "receiptUrl": "https://storage.example.com/receipts/exp_123456.jpg",
      "notes": "Met with potential client to discuss project requirements",
      "approvedBy": null,
      "approvedAt": null,
      "rejectedReason": null,
      "createdAt": "2024-01-15T14:30:00Z",
      "updatedAt": "2024-01-15T14:30:00Z"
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
  "summary": {
    "totalAmount": 12450.67,
    "pendingCount": 23,
    "approvedCount": 98,
    "rejectedCount": 35
  }
}
```

**Frontend Usage**:
- **Expenses List**: Main table/grid data source
- **Filtering**: Dynamic filtering based on user selections
- **Search**: Text search across multiple expense fields
- **Pagination**: Client-side pagination controls
- **Statistics**: Dashboard summary calculations

### 2. POST /api/expenses - Create Expense
**Purpose**: Create a new expense entry with validation and audit logging
**Method**: POST
**Auth**: Required with role-based permissions (`['Admin','Accountant','Employee','Manager']`)
**Company Scoped**: Yes (auto-assigned to user's company)

**Request Body**:
```json
{
  "amount": 125.50,
  "currency": "USD",
  "fxRate": 1.0,
  "category": "Travel",
  "description": "Flight to client meeting",
  "merchant": "Airline XYZ",
  "date": "2024-01-20",
  "paymentMethod": "Corporate Card",
  "receiptUrl": "https://storage.example.com/receipts/flight_123.jpg",
  "notes": "Round trip flight for quarterly review meeting"
}
```

**Validation Rules**:
- Amount: Required, positive number, max 999999.99
- Category: Must exist in company categories
- Date: Valid date, not in future (configurable)
- Description: Required, max 500 characters
- Receipt: Optional file upload with size/format validation

**Response Structure**:
```json
{
  "id": "exp_789012",
  "companyId": "comp_789",
  "employeeId": "user_456",
  "employeeName": "John Doe",
  "amount": 125.50,
  "status": "Draft",
  "createdAt": "2024-01-20T10:15:00Z",
  "updatedAt": "2024-01-20T10:15:00Z"
}
```

**Frontend Usage**:
- **Expense Form**: Submit new expense creation
- **Real-time Updates**: Triggers WebSocket broadcast for live updates
- **Audit Logging**: Automatic audit trail creation

### 3. PUT /api/expenses/:id - Update Expense
**Purpose**: Update existing expense with status changes and field modifications
**Method**: PUT
**Auth**: Required with ownership/manager permissions
**Company Scoped**: Yes (user must belong to expense's company)

**URL Parameters**:
- `id`: Expense ID (UUID format, required)

**Request Body** (Partial Update Supported):
```json
{
  "status": "Approved",
  "approvedBy": "user_123",
  "approvedAt": "2024-01-22T09:30:00Z",
  "notes": "Approved for business travel"
}
```

**Permission Matrix**:
- **Owner**: Can edit amount, description, category, date (if not approved)
- **Manager+**: Can change status (approve/reject), add approval notes
- **Admin**: Full edit permissions on all fields

**Response Structure**: Updated expense object with timestamps

**Frontend Usage**:
- **Status Changes**: Approve/reject expense actions
- **Field Updates**: Edit expense details before approval
- **Bulk Updates**: Mass status/category changes

### 4. DELETE /api/expenses/:id - Delete Expense
**Purpose**: Permanently remove an expense with audit logging
**Method**: DELETE
**Auth**: Required with manager+ permissions
**Company Scoped**: Yes

**Business Rules**:
- Only expenses in 'Draft' or 'Rejected' status can be deleted
- Approved expenses cannot be deleted (archival instead)
- Deletion triggers audit log and WebSocket notification

**Response Structure**:
```json
{
  "message": "Expense deleted successfully",
  "deletedId": "exp_789012"
}
```

**Frontend Usage**:
- **Expense Management**: Remove unwanted draft expenses
- **Bulk Deletions**: Mass removal of selected expenses

## Category Management Endpoints

### 5. GET /api/expenses/categories - Get Categories
**Purpose**: Fetch expense categories for the company with budget information
**Method**: GET
**Auth**: Required
**Company Scoped**: Yes

**Response Structure**:
```json
{
  "categories": [
    {
      "id": "cat_123",
      "companyId": "comp_789",
      "name": "Meals",
      "type": "Business Expense",
      "budgetLimit": 500.00,
      "currentSpend": 325.67,
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

**Frontend Usage**:
- **Category Dropdowns**: Populate expense form category selections
- **Budget Tracking**: Show spending vs budget limits
- **Category Management**: Display available categories for filtering

### 6. POST /api/expenses/categories - Create Category
**Purpose**: Add new expense category for the company
**Method**: POST
**Auth**: Required with Admin/Accountant/Manager permissions
**Company Scoped**: Yes

**Request Body**:
```json
{
  "name": "Software Licenses",
  "type": "IT Expense",
  "budgetLimit": 2500.00,
  "description": "Annual software subscriptions and licenses"
}
```

**Validation**:
- Unique category name within company
- Positive budget limit (optional)
- Valid category type from predefined list

## Bulk Operations Endpoints

### 7. POST /api/expenses/bulk - Bulk Expense Operations
**Purpose**: Perform bulk operations on multiple expenses
**Method**: POST
**Auth**: Required with manager+ permissions
**Company Scoped**: Yes

**Request Body**:
```json
{
  "action": "approve",
  "expenseIds": ["exp_123", "exp_456", "exp_789"],
  "data": {
    "approvedBy": "user_123",
    "notes": "Bulk approval for January expenses"
  }
}
```

**Supported Actions**:
- `approve`: Approve multiple expenses
- `reject`: Reject multiple expenses with reason
- `delete`: Delete multiple draft/rejected expenses
- `update_category`: Change category for multiple expenses
- `update_status`: Bulk status updates

**Response Structure**:
```json
{
  "success": true,
  "processed": 3,
  "failed": 0,
  "results": [
    {
      "id": "exp_123",
      "status": "approved",
      "approvedBy": "user_123",
      "approvedAt": "2024-01-22T10:00:00Z"
    }
  ]
}
```

**Frontend Usage**:
- **Bulk Actions Toolbar**: Mass approval/rejection operations
- **Efficiency**: Process multiple expenses simultaneously
- **Error Handling**: Partial success reporting for failed operations

## File Upload & OCR Endpoints

### 8. POST /api/expenses/upload-receipt - Upload Receipt
**Purpose**: Upload receipt images with OCR processing
**Method**: POST (multipart/form-data)
**Auth**: Required
**File Limits**: 10MB per file, supported formats: JPG, PNG, PDF

**Request Body**:
```form-data
receipt: <file>
expenseId: exp_123 (optional, for existing expense)
```

**OCR Processing Response**:
```json
{
  "receiptUrl": "https://storage.example.com/receipts/exp_123_ocr.jpg",
  "ocrData": {
    "amount": 45.67,
    "date": "2024-01-15",
    "merchant": "Restaurant ABC",
    "category": "Meals",
    "confidence": {
      "amount": 0.95,
      "date": 0.88,
      "merchant": 0.92,
      "category": 0.76
    }
  }
}
```

**Frontend Usage**:
- **Expense Form**: Auto-populate fields from receipt OCR
- **Receipt Storage**: Secure file storage with CDN delivery
- **OCR Confidence**: Show confidence scores for extracted data

## Analytics & Reporting Endpoints

### 9. GET /api/expenses/analytics - Expense Analytics
**Purpose**: Get expense analytics and reporting data
**Method**: GET
**Auth**: Required with manager+ permissions
**Company Scoped**: Yes

**Query Parameters**:
```typescript
{
  dateFrom?: string;    // Analysis start date
  dateTo?: string;      // Analysis end date
  groupBy?: string;     // 'category', 'employee', 'month', 'status'
  includeTrends?: boolean; // Include trend analysis
}
```

**Response Structure**:
```json
{
  "summary": {
    "totalExpenses": 156,
    "totalAmount": 12450.67,
    "averageExpense": 79.81,
    "topCategory": "Travel",
    "mostExpensiveEmployee": "John Doe"
  },
  "breakdown": {
    "byCategory": [
      { "category": "Travel", "count": 45, "amount": 8750.00 },
      { "category": "Meals", "count": 38, "amount": 2150.67 }
    ],
    "byStatus": [
      { "status": "Approved", "count": 98, "amount": 9876.43 },
      { "status": "Pending", "count": 23, "amount": 1876.24 }
    ],
    "byEmployee": [
      { "employee": "John Doe", "count": 23, "amount": 3456.78 }
    ]
  },
  "trends": {
    "monthly": [
      { "month": "2024-01", "amount": 2345.67, "count": 18 },
      { "month": "2024-02", "amount": 2890.12, "count": 22 }
    ],
    "growth": {
      "percentage": 12.5,
      "trend": "increasing"
    }
  }
}
```

## WebSocket Real-time Events

### Expense Events
**Namespace**: `/expenses`
**Events**:
```typescript
// New expense created
socket.emit('expense:created', {
  id: 'exp_123',
  employeeName: 'John Doe',
  amount: 125.50,
  category: 'Travel'
});

// Expense status updated
socket.emit('expense:updated', {
  id: 'exp_123',
  status: 'Approved',
  approvedBy: 'Jane Smith',
  approvedAt: '2024-01-22T09:30:00Z'
});

// Expense deleted
socket.emit('expense:deleted', {
  id: 'exp_123'
});

// Bulk operation completed
socket.emit('expense:bulk_operation', {
  action: 'approve',
  count: 5,
  processedBy: 'Jane Smith'
});
```

## Security & Access Control

### Authentication Requirements
- **All Endpoints**: Valid JWT token required
- **Session Validation**: Active session verification
- **Token Expiry**: Automatic token refresh handling

### Authorization Matrix
| Endpoint | Method | Required Roles | Additional Checks |
|----------|--------|----------------|-------------------|
| `/expenses` | GET | All authenticated | Company membership |
| `/expenses` | POST | Employee, Manager, Admin, Accountant | Category validation |
| `/expenses/:id` | PUT | Owner or Manager+ | Status transition rules |
| `/expenses/:id` | DELETE | Manager, Admin, Accountant | Status restrictions |
| `/expenses/bulk` | POST | Manager, Admin, Accountant | Bulk size limits |
| `/expenses/categories` | GET | All authenticated | Company scope |
| `/expenses/categories` | POST | Manager, Admin, Accountant | Unique name validation |

### Data Validation Rules
- **Amount**: 0.01 to 999999.99, 2 decimal places
- **Date**: Valid date, not future (configurable tolerance)
- **Category**: Must exist in company categories
- **Description**: 1-500 characters, XSS prevention
- **File Uploads**: Size limits, format validation, virus scanning

## Performance & Scalability

### Database Optimization
- **Indexes**: Optimized for common query patterns
  - `(companyId, createdAt)` for timeline queries
  - `(companyId, status)` for status filtering
  - `(companyId, category)` for category analytics
  - `(companyId, employeeId)` for employee filtering

### Caching Strategy
- **Category Cache**: Frequently accessed categories cached for 5 minutes
- **Analytics Cache**: Complex analytics queries cached for 15 minutes
- **User Permissions**: Role-based permissions cached per session

### Rate Limiting
- **Expense Creation**: 50 expenses per hour per user
- **Bulk Operations**: 5 bulk operations per hour per user
- **File Uploads**: 10 uploads per hour per user
- **API Calls**: 1000 requests per hour per user

### Pagination Strategy
- **Default Limit**: 50 items per page
- **Maximum Limit**: 500 items per page (admin only)
- **Cursor-based**: For large datasets with consistent ordering
- **Summary Data**: Always included for total counts and aggregations

## Error Handling & Monitoring

### Error Response Format
```json
{
  "error": "VALIDATION_ERROR",
  "message": "Expense amount must be greater than 0",
  "field": "amount",
  "code": "EXPENSE_AMOUNT_INVALID",
  "timestamp": "2024-01-20T10:15:00Z"
}
```

### Audit Logging
**All expense operations are audit logged**:
```json
{
  "actorId": "user_456",
  "actorName": "John Doe",
  "action": "expense:approved",
  "entityType": "expense",
  "entityId": "exp_123",
  "companyId": "comp_789",
  "details": {
    "previousStatus": "Pending",
    "newStatus": "Approved",
    "amount": 125.50,
    "category": "Travel"
  },
  "timestamp": "2024-01-22T09:30:00Z",
  "ipAddress": "192.168.1.100",
  "userAgent": "Mozilla/5.0..."
}
```

### Monitoring & Alerts
- **Performance Metrics**: Response times and error rates tracked
- **Usage Analytics**: Expense creation patterns and peak usage times
- **Security Events**: Failed authorization attempts and suspicious activities
- **Business Metrics**: Expense approval rates and processing times

## Integration Points

### External Services
- **File Storage**: AWS S3 or similar for receipt storage
- **OCR Service**: Google Cloud Vision or similar for receipt processing
- **Email Service**: SendGrid/Twilio for expense notifications
- **Currency API**: For multi-currency expense conversion

### Third-party Integrations
- **Accounting Software**: QuickBooks, Xero integration for expense sync
- **Bank Feeds**: Plaid or similar for transaction matching
- **Credit Card Systems**: Corporate card integration for automatic expense creation
- **Travel Booking**: Concur, TripActions integration for travel expense automation

The Expenses API architecture provides a comprehensive, scalable solution for expense management with robust security controls, real-time capabilities, and extensive integration options. The multi-layered permission system ensures appropriate access control while the bulk operations and analytics endpoints support efficient expense processing workflows.
