# TimeTracking Page API Contract & Integration Map

## Overview
Comprehensive API integration map for the TimeTracking page, covering time entry CRUD operations, approval workflows, AI-powered suggestions, real-time synchronization, and reporting endpoints. The API supports complex time tracking scenarios with proper authentication, authorization, and data validation.

## API Architecture

### Base Configuration
- **Base URL**: `/api` (relative to application root)
- **Authentication**: JWT Bearer tokens via `Authorization` header
- **Content-Type**: `application/json` for all requests
- **Rate Limiting**: Applied per user/company
- **CORS**: Configured for web application origins

### Common Headers
```http
Authorization: Bearer <jwt_token>
Content-Type: application/json
X-Company-ID: <company_id>  // Auto-injected by middleware
X-User-ID: <user_id>        // Auto-injected by middleware
```

## Core Time Entry APIs

### 1. GET /time - Fetch Time Entries
**Purpose**: Retrieve time entries with filtering and pagination
**Method**: GET
**Authentication**: Required (authMiddleware)
**Authorization**: Role-based data access

#### Request Parameters
**Query Parameters**:
- `employeeId` (string, optional): Filter by specific employee
- `projectId` (string, optional): Filter by project
- `startDate` (string, optional): Start date filter (YYYY-MM-DD)
- `endDate` (string, optional): End date filter (YYYY-MM-DD)
- `status` (string, optional): Filter by approval status (Pending/Approved/Rejected)
- `page` (number, optional): Page number for pagination (default: 1)
- `limit` (number, optional): Items per page (default: 50, max: 100)

#### Business Logic Rules
```typescript
// Employee access control
if (req.user.role === 'Employee') {
  // Can only see own entries
  where.employeeId = req.user.sub;
} else if (employeeId && ['Admin', 'Manager'].includes(req.user.role)) {
  // Managers/Admins can filter by employee
  where.employeeId = employeeId;
}

// Date range filtering
if (startDate && endDate) {
  where.date = {
    gte: new Date(startDate),
    lte: new Date(endDate)
  };
}
```

#### Response Format
```typescript
interface TimeEntriesResponse {
  data: TimeEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  stats: {
    totalHours: number;
    billableHours: number;
    entriesCount: number;
  };
}
```

#### Sample Response
```json
{
  "data": [
    {
      "id": "time_123",
      "employeeId": "emp_456",
      "employee": {
        "id": "emp_456",
        "name": "John Doe",
        "email": "john@company.com"
      },
      "projectId": "proj_789",
      "project": {
        "id": "proj_789",
        "name": "Website Redesign"
      },
      "date": "2024-01-15",
      "startTime": "09:00",
      "endTime": "17:00",
      "hours": 8.0,
      "description": "Frontend development work",
      "category": "Development",
      "billable": true,
      "approved": false,
      "approvedBy": null,
      "createdAt": "2024-01-15T09:00:00Z",
      "updatedAt": "2024-01-15T17:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 1,
    "pages": 1
  },
  "stats": {
    "totalHours": 8.0,
    "billableHours": 8.0,
    "entriesCount": 1
  }
}
```

#### Error Responses
- `400 Bad Request`: Invalid date format or parameters
- `403 Forbidden`: Insufficient permissions for requested data
- `500 Internal Server Error`: Database or server errors

### 2. POST /time - Create Time Entry
**Purpose**: Create a new time entry
**Method**: POST
**Authentication**: Required
**Authorization**: Employee can create own entries, Admin/Manager can create for others

#### Request Body
```typescript
interface CreateTimeEntryRequest {
  employeeId?: string;  // Required for Admin/Manager, auto-set for Employee
  projectId?: string;   // Optional project association
  date: string;         // YYYY-MM-DD format
  startTime: string;    // HH:MM format
  endTime?: string;     // HH:MM format (optional for manual entry)
  hours: number;        // Decimal hours (0.01 - 24.00)
  description: string;  // Required, max 500 chars
  category?: string;    // Default: "Development"
  billable?: boolean;   // Default: true
}
```

#### Validation Rules
```typescript
// Business logic validation
const validateTimeEntry = (data) => {
  // Required fields
  if (!data.date || !data.hours || !data.description) {
    throw new Error('Missing required fields');
  }

  // Hours validation
  if (data.hours < 0.01 || data.hours > 24.00) {
    throw new Error('Hours must be between 0.01 and 24.00');
  }

  // Employee permission check
  if (req.user.role === 'Employee' && data.employeeId !== req.user.sub) {
    throw new Error('Cannot create entries for other employees');
  }

  // Time range validation (if provided)
  if (data.startTime && data.endTime) {
    const start = new Date(`2000-01-01T${data.startTime}`);
    const end = new Date(`2000-01-01T${data.endTime}`);
    if (end <= start) {
      throw new Error('End time must be after start time');
    }
  }

  // Reference validation
  if (data.employeeId) {
    const employee = await prisma.employee.findFirst({
      where: { id: data.employeeId, companyId: req.user.companyId }
    });
    if (!employee) throw new Error('Invalid employee ID');
  }

  if (data.projectId) {
    const project = await prisma.project.findFirst({
      where: { id: data.projectId, companyId: req.user.companyId }
    });
    if (!project) throw new Error('Invalid project ID');
  }
};
```

#### Response Format
```typescript
interface CreateTimeEntryResponse extends TimeEntry {
  // Full TimeEntry object with populated relations
}
```

#### Real-time Broadcasting
```typescript
// WebSocket broadcast after successful creation
io.to(`company:${companyId}`).emit('time:created', timeEntry);
```

### 3. PATCH /time/:id - Update Time Entry
**Purpose**: Modify an existing time entry
**Method**: PATCH
**Authentication**: Required
**Authorization**: Owner or Admin/Manager with approval permissions

#### URL Parameters
- `id` (string): Time entry ID

#### Request Body
```typescript
interface UpdateTimeEntryRequest {
  projectId?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  hours?: number;
  description?: string;
  category?: string;
  billable?: boolean;
}
```

#### Permission Logic
```typescript
const canUpdateEntry = (user, entry) => {
  // Employee can update own unapproved entries
  if (user.role === 'Employee') {
    return entry.employeeId === user.sub && !entry.approved;
  }

  // Admin/Manager can update any entry
  if (['Admin', 'Manager'].includes(user.role)) {
    return true;
  }

  return false;
};
```

#### Optimistic Updates
The frontend implements optimistic updates with rollback on failure:
```typescript
// Frontend optimistic update
setTimeEntries(prev => prev.map(entry =>
  entry.id === id ? { ...entry, ...updates } : entry
));

try {
  await api.patch(`/time/${id}`, updates);
} catch (error) {
  // Rollback on error
  setTimeEntries(prev => prev.map(entry =>
    entry.id === id ? { ...entry, ...updates } : entry
  ));
}
```

### 4. DELETE /time/:id - Delete Time Entry
**Purpose**: Remove a time entry permanently
**Method**: DELETE
**Authentication**: Required
**Authorization**: Owner or Admin/Manager

#### Permission Logic
```typescript
const canDeleteEntry = (user, entry) => {
  // Employee can delete own unapproved entries
  if (user.role === 'Employee') {
    return entry.employeeId === user.sub && !entry.approved;
  }

  // Admin/Manager can delete any entry
  if (['Admin', 'Manager'].includes(user.role)) {
    return true;
  }

  return false;
};
```

### 5. PATCH /time/:id/approve - Approve/Reject Time Entry
**Purpose**: Approve or reject pending time entries
**Method**: PATCH
**Authentication**: Required
**Authorization**: Admin or Manager roles only

#### Request Body
```typescript
interface ApproveTimeEntryRequest {
  approved: boolean;  // true for approve, false for reject
}
```

#### Approval Workflow
```typescript
const processApproval = async (entryId, approved, userId) => {
  const entry = await prisma.timeEntry.update({
    where: { id: entryId },
    data: {
      approved,
      approvedBy: approved ? userId : null
    },
    include: { employee: true, project: true }
  });

  // Audit logging
  await prisma.auditLog.create({
    data: {
      action: approved ? 'time_entry_approved' : 'time_entry_rejected',
      entityType: 'timeEntry',
      entityId: entryId,
      userId,
      companyId: entry.companyId,
      details: { approved, entryId }
    }
  });

  // Real-time notification
  io.to(`company:${entry.companyId}`).emit('time:approved', entry);

  return entry;
};
```

## Time Suggestions APIs

### 6. GET /time/suggestions - Fetch AI Suggestions
**Purpose**: Retrieve AI-generated time entry suggestions
**Method**: GET
**Authentication**: Required
**Authorization**: All authenticated users

#### Response Format
```typescript
interface TimeSuggestionsResponse {
  data: TimeSuggestion[];
}

interface TimeSuggestion {
  id: string;
  companyId: string;
  employeeId: string;
  date: string;
  hours: number;
  description: string;
  source: string;  // 'ai', 'manual', 'integration'
  status: 'Pending' | 'Accepted' | 'Rejected';
  createdAt: string;
}
```

#### Business Logic
```typescript
// AI suggestion generation (background process)
const generateSuggestions = async (employeeId, companyId) => {
  // Analyze historical patterns
  const historicalData = await analyzeTimePatterns(employeeId);

  // Generate suggestions based on:
  // - Recent project work
  // - Common time ranges
  // - Typical descriptions
  // - Seasonal patterns

  const suggestions = generateAISuggestions(historicalData);

  return await prisma.timeSuggestion.createMany({
    data: suggestions.map(s => ({
      ...s,
      companyId,
      employeeId,
      status: 'Pending'
    }))
  });
};
```

### 7. POST /time/suggestions/:id/accept - Accept Suggestion
**Purpose**: Accept an AI-generated time suggestion
**Method**: POST
**Authentication**: Required
**Authorization**: Suggestion owner only

#### Process Flow
```typescript
const acceptSuggestion = async (suggestionId, userId) => {
  // Mark suggestion as accepted
  await prisma.timeSuggestion.update({
    where: { id: suggestionId },
    data: { status: 'Accepted' }
  });

  // Create actual time entry
  const suggestion = await prisma.timeSuggestion.findUnique({
    where: { id: suggestionId }
  });

  const timeEntry = await prisma.timeEntry.create({
    data: {
      employeeId: suggestion.employeeId,
      projectId: suggestion.projectId,
      date: suggestion.date,
      hours: suggestion.hours,
      description: suggestion.description,
      category: 'Development', // Default
      billable: true,
      companyId: suggestion.companyId
    }
  });

  return timeEntry;
};
```

### 8. POST /time/suggestions/:id/reject - Reject Suggestion
**Purpose**: Reject an AI-generated time suggestion
**Method**: POST
**Authentication**: Required
**Authorization**: Suggestion owner only

## Reporting & Analytics APIs

### 9. GET /time/summary/:employeeId - Time Summary
**Purpose**: Get aggregated time statistics for an employee
**Method**: GET
**Authentication**: Required
**Authorization**: Admin/Manager or self

#### Query Parameters
- `startDate` (string, optional): Start date for summary
- `endDate` (string, optional): End date for summary

#### Response Format
```typescript
interface TimeSummaryResponse {
  employeeId: string;
  totalHours: number;
  billableHours: number;
  nonBillableHours: number;
  entryCount: number;
  averageHoursPerDay: number;
  projectBreakdown: {
    projectId: string;
    projectName: string;
    hours: number;
    percentage: number;
  }[];
  categoryBreakdown: {
    category: string;
    hours: number;
    percentage: number;
  }[];
  dateRange: {
    start: string;
    end: string;
  };
}
```

#### Aggregation Logic
```typescript
const calculateTimeSummary = async (employeeId, startDate, endDate) => {
  const whereClause = {
    employeeId,
    ...(startDate && endDate && {
      date: { gte: new Date(startDate), lte: new Date(endDate) }
    })
  };

  const entries = await prisma.timeEntry.findMany({ where: whereClause });

  return {
    totalHours: entries.reduce((sum, e) => sum + e.hours, 0),
    billableHours: entries.filter(e => e.billable).reduce((sum, e) => sum + e.hours, 0),
    entryCount: entries.length,
    // Additional aggregations...
  };
};
```

## Real-time WebSocket Integration

### Socket.IO Events
**Namespace**: `/time`
**Room Pattern**: `company:${companyId}`

#### Outgoing Events (Server → Client)
```typescript
// New time entry created
socket.emit('time:created', timeEntry);

// Time entry updated
socket.emit('time:updated', timeEntry);

// Time entry deleted
socket.emit('time:deleted', { id: deletedEntryId });

// Time entry approved/rejected
socket.emit('time:approved', timeEntry);
```

#### Client Subscription
```typescript
// Frontend real-time subscription
const unsubscribe = subscribeTimeTracking(
  (newEntry) => setTimeEntries(prev => [newEntry, ...prev]),
  (updatedEntry) => setTimeEntries(prev => prev.map(e =>
    e.id === updatedEntry.id ? updatedEntry : e
  )),
  (deletedEntry) => setTimeEntries(prev => prev.filter(e =>
    e.id !== deletedEntry.id
  ))
);
```

## Error Handling & Validation

### Common Error Responses
```typescript
interface ApiError {
  error: string;
  code?: string;
  details?: any;
}

// Validation errors
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": {
    "hours": "Hours must be between 0.01 and 24.00",
    "description": "Description is required"
  }
}

// Permission errors
{
  "error": "Insufficient permissions",
  "code": "FORBIDDEN",
  "details": { "requiredRole": "Manager" }
}

// Business logic errors
{
  "error": "Cannot approve own time entry",
  "code": "BUSINESS_RULE_VIOLATION"
}
```

### Rate Limiting
```typescript
// Rate limit configuration
const timeEntryLimits = {
  create: '10 per minute',
  update: '30 per minute',
  delete: '10 per minute',
  approve: '50 per minute'
};
```

## Database Schema Integration

### TimeEntry Model Relationships
```prisma
model TimeEntry {
  id          String    @id @default(cuid())
  employeeId  String
  projectId   String?
  date        DateTime
  startTime   DateTime
  endTime     DateTime?
  hours       Decimal   @db.Decimal(5, 2)
  description String?
  category    String?
  billable    Boolean   @default(true)
  approved    Boolean   @default(false)
  approvedBy  String?
  companyId   String
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  // Relations
  company     Company   @relation(fields: [companyId], references: [id], onDelete: Cascade)
  employee    Employee  @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  project     Project?  @relation(fields: [projectId], references: [id])

  // Indexes for performance
  @@index([companyId])
  @@index([companyId, employeeId])
  @@index([companyId, date])
  @@index([companyId, projectId])
  @@index([employeeId])
  @@index([employeeId, date])
  @@index([projectId])
  @@index([companyId, approved])
  @@index([date])
  @@index([approved])
  @@index([createdAt])
}
```

## API Testing Strategy

### Unit Tests - API Logic
```typescript
describe('Time Entry API', () => {
  test('validates required fields on creation', async () => {
    const invalidData = { date: '2024-01-01' }; // Missing hours, description
    const response = await api.post('/time', invalidData);
    expect(response.status).toBe(400);
    expect(response.data.error).toContain('required');
  });

  test('enforces employee permissions', async () => {
    const otherEmployeeEntry = {
      employeeId: 'other_emp_id',
      // ... other data
    };

    const response = await employeeClient.post('/time', otherEmployeeEntry);
    expect(response.status).toBe(403);
  });
});
```

### Integration Tests - Full Workflows
```typescript
describe('Time Tracking Workflow', () => {
  test('complete timer to approval workflow', async ({ browser }) => {
    // Employee creates timer entry
    const employeePage = await createEmployeeSession(browser);

    // Start and stop timer
    await employeePage.click('[data-testid="start-timer"]');
    await employeePage.fill('[data-testid="timer-description"]', 'Development work');
    await employeePage.click('[data-testid="stop-timer"]');

    // Manager approves entry
    const managerPage = await createManagerSession(browser);
    await managerPage.click('[data-testid="approve-time-entry"]');

    // Verify approval
    await employeePage.reload();
    await expect(employeePage.locator('[data-testid="approved-badge"]')).toBeVisible();
  });
});
```

## Performance Considerations

### Query Optimization
- **Indexed Fields**: companyId, employeeId, date, projectId, approved
- **Pagination**: Default 50 items, max 100
- **Eager Loading**: Include employee and project relations
- **Date Filtering**: Efficient range queries

### Caching Strategy
- **Time Summaries**: Cache for 15 minutes
- **Project Lists**: Cache for 30 minutes
- **Employee Lists**: Cache for 10 minutes

### Real-time Scalability
- **Room-based Broadcasting**: Company-scoped events
- **Connection Limits**: Max 1000 connections per company
- **Event Throttling**: Debounce rapid updates

## Security Considerations

### Data Isolation
- **Company-scoped Queries**: All data filtered by companyId
- **User Permissions**: Row-level access control
- **Audit Logging**: All operations logged with user context

### Input Validation
- **SQL Injection Protection**: Parameterized queries
- **XSS Prevention**: Input sanitization
- **Data Type Validation**: Strict type checking
- **Business Rule Enforcement**: Server-side validation

### API Security
- **Rate Limiting**: Per-user and per-company limits
- **Request Size Limits**: Max payload sizes
- **Timeout Handling**: 30-second request timeouts
- **Error Masking**: No sensitive data in error responses

## Monitoring & Observability

### API Metrics
```typescript
// Prometheus metrics
const apiMetrics = {
  requestDuration: new Histogram('api_request_duration_seconds', {
    labelNames: ['method', 'endpoint', 'status']
  }),
  requestCount: new Counter('api_requests_total', {
    labelNames: ['method', 'endpoint', 'status']
  }),
  activeConnections: new Gauge('websocket_active_connections', {
    labelNames: ['companyId']
  })
};
```

### Error Tracking
```typescript
// Sentry error reporting
Sentry.withScope(scope => {
  scope.setTag('endpoint', '/time');
  scope.setTag('method', req.method);
  scope.setUser({ id: req.user.sub, companyId: req.user.companyId });
  Sentry.captureException(error);
});
```

## Future API Enhancements

### Planned Features
- **Bulk Operations**: Multi-entry approval/deletion
- **Time Entry Templates**: Reusable entry templates
- **Integration APIs**: Calendar, project management tool sync
- **Advanced Reporting**: Custom date ranges, export formats
- **Mobile APIs**: Offline sync, push notifications

### API Versioning Strategy
- **URL Versioning**: `/api/v1/time`
- **Backward Compatibility**: Maintain old versions during transitions
- **Deprecation Warnings**: Headers for deprecated endpoints
- **Migration Guides**: Documentation for API changes

This comprehensive API map provides the complete contract for TimeTracking functionality, ensuring reliable integration between frontend components, backend services, and database operations while maintaining security, performance, and scalability standards.
