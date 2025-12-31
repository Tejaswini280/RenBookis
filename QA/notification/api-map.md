# Notification Page API Map

## Overview
The Notification page provides comprehensive notification management through a multi-tab interface that handles inbox management, template creation, preference settings, and analytics. The API endpoints support full CRUD operations for notifications, templates, and preferences, with company-scoped data isolation and user-specific filtering.

## Primary API Endpoints

### 1. GET /api/notifications - Get User Notifications
**Purpose**: Fetch paginated list of user notifications with filtering options
**File**: `server/src/routes/notifications.ts`
**Method**: GET
**Auth**: Required (`authMiddleware()`)
**Company Scoped**: Yes (filtered by user's company)

**Query Parameters**:
```typescript
{
  page?: number;        // Default: 1
  limit?: number;       // Default: 20, Max: 100
  type?: string;        // Filter by notification type ('email', 'in_app', 'sms', 'push')
  status?: string;      // Filter by status ('pending', 'sent', 'delivered', 'read', 'failed')
  unreadOnly?: boolean; // Show only unread notifications
}
```

**Request Example**:
```javascript
GET /api/notifications?page=1&limit=50&unreadOnly=true
```

**Response Structure**:
```json
{
  "notifications": [
    {
      "id": "notif_123",
      "companyId": "comp_456",
      "userId": "user_789",
      "type": "email",
      "title": "Expense Approved",
      "message": "Your expense for $150.00 has been approved",
      "data": {
        "expenseId": "exp_123",
        "amount": 150.00
      },
      "priority": "normal",
      "status": "sent",
      "recipient": "user@example.com",
      "templateId": null,
      "sentAt": "2024-10-01T10:30:00Z",
      "readAt": null,
      "createdAt": "2024-10-01T10:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 125,
    "pages": 3
  }
}
```

**Frontend Usage**:
- **Inbox Tab**: Main notification list display
- **Pagination**: Page navigation controls
- **Filtering**: Status and type-based filtering
- **Unread Indicator**: Badge counts and visual indicators

### 2. GET /api/notifications/stats - Get Notification Statistics
**Purpose**: Fetch comprehensive notification statistics for dashboard display
**Method**: GET
**Auth**: Required
**Company Scoped**: Yes

**Response Structure**:
```json
{
  "stats": {
    "total": 125,
    "unread": 23,
    "sentToday": 8,
    "failed": 2,
    "typeBreakdown": [
      {
        "type": "email",
        "count": 85
      },
      {
        "type": "in_app",
        "count": 32
      },
      {
        "type": "sms",
        "count": 6
      },
      {
        "type": "push",
        "count": 2
      }
    ]
  }
}
```

**Frontend Usage**:
- **Statistics Cards**: Dashboard metrics display
- **Analytics Tab**: Type breakdown visualization
- **Unread Badge**: Global notification indicator
- **Performance Monitoring**: Success/failure rates

### 3. PUT /api/notifications/:id/read - Mark Notification as Read
**Purpose**: Mark a specific notification as read
**Method**: PUT
**Auth**: Required
**Company Scoped**: Yes (user must own notification)

**URL Parameters**:
- `id`: Notification ID (string, required)

**Response Structure**:
```json
{
  "id": "notif_123",
  "status": "read",
  "readAt": "2024-10-02T14:30:00Z",
  "updatedAt": "2024-10-02T14:30:00Z"
}
```

**Frontend Usage**:
- **Mark as Read Button**: Individual notification actions
- **Bulk Read Operations**: Future enhancement for multiple notifications
- **Real-time Updates**: Optimistic UI updates

### 4. DELETE /api/notifications/:id - Delete Notification
**Purpose**: Permanently remove a notification
**Method**: DELETE
**Auth**: Required
**Company Scoped**: Yes (user must own notification)

**Response Structure**:
```json
{
  "message": "Notification deleted successfully"
}
```

**Frontend Usage**:
- **Delete Button**: Individual notification removal
- **Bulk Delete**: Future enhancement for multiple notifications
- **Inbox Management**: Clean up old notifications

## Template Management Endpoints

### 5. GET /api/notifications/templates - Get Notification Templates
**Purpose**: Fetch all active notification templates for the company
**Method**: GET
**Auth**: Required
**Company Scoped**: Yes

**Response Structure**:
```json
{
  "templates": [
    {
      "id": "tmpl_123",
      "companyId": "comp_456",
      "name": "Expense Approved",
      "type": "email",
      "subject": "Your expense has been approved",
      "content": "Dear {{userName}},\n\nYour expense for {{amount}} has been approved.\n\nBest regards,\nRenBooks Team",
      "variables": {
        "userName": "string",
        "amount": "number",
        "expenseId": "string"
      },
      "isActive": true,
      "createdAt": "2024-09-01T10:00:00Z",
      "updatedAt": "2024-09-01T10:00:00Z"
    }
  ]
}
```

**Frontend Usage**:
- **Templates Tab**: Template selection dropdown
- **Template Management**: Display active templates
- **Send Dialog**: Template selection for notifications

### 6. POST /api/notifications/templates - Create Notification Template
**Purpose**: Create a new notification template
**Method**: POST
**Auth**: Required
**Company Scoped**: Yes (auto-assigned to user's company)

**Request Body**:
```json
{
  "name": "Expense Rejected",
  "type": "email",
  "subject": "Expense submission update",
  "content": "Dear {{userName}},\n\nUnfortunately, your expense for {{amount}} could not be approved.\nReason: {{reason}}\n\nPlease contact your manager for more details.",
  "variables": {
    "userName": "string",
    "amount": "number",
    "reason": "string"
  }
}
```

**Response Structure**: Created template object with generated ID and timestamps

**Frontend Usage**:
- **Create Template Dialog**: Template creation form
- **Templates Tab**: Add new templates to list
- **Validation**: Template name uniqueness within company

### 7. POST /api/notifications/send-template - Send Template Notification
**Purpose**: Send notifications using a template with variable substitution
**Method**: POST
**Auth**: Required
**Company Scoped**: Yes

**Request Body**:
```json
{
  "templateId": "tmpl_123",
  "variables": {
    "userName": "John Doe",
    "amount": "150.00",
    "expenseId": "exp_456"
  },
  "recipients": ["john@example.com", "manager@example.com"]
}
```

**Response Structure**:
```json
{
  "sent": 2,
  "notifications": [
    {
      "id": "notif_789",
      "status": "sent",
      "recipient": "john@example.com"
    },
    {
      "id": "notif_790",
      "status": "sent",
      "recipient": "manager@example.com"
    }
  ]
}
```

**Frontend Usage**:
- **Send Template Dialog**: Template-based notification sending
- **Bulk Notifications**: Send to multiple recipients
- **Variable Substitution**: Dynamic content replacement

## Preference Management Endpoints

### 8. GET /api/notifications/preferences - Get User Preferences
**Purpose**: Fetch user's notification preferences for all notification types
**Method**: GET
**Auth**: Required
**Company Scoped**: Yes

**Response Structure**:
```json
{
  "preferences": [
    {
      "type": "expense_submitted",
      "emailEnabled": true,
      "inAppEnabled": true,
      "smsEnabled": false,
      "pushEnabled": false,
      "frequency": "immediate"
    },
    {
      "type": "expense_approved",
      "emailEnabled": true,
      "inAppEnabled": true,
      "smsEnabled": false,
      "pushEnabled": false,
      "frequency": "immediate"
    },
    {
      "type": "invoice_created",
      "emailEnabled": true,
      "inAppEnabled": true,
      "smsEnabled": false,
      "pushEnabled": false,
      "frequency": "daily"
    }
  ]
}
```

**Frontend Usage**:
- **Preferences Tab**: Display current preference settings
- **Default Values**: Show defaults when no user preference exists
- **Settings Management**: Edit preference controls

### 9. PUT /api/notifications/preferences - Update User Preferences
**Purpose**: Update multiple notification preferences in batch
**Method**: PUT
**Auth**: Required
**Company Scoped**: Yes

**Request Body**:
```json
{
  "preferences": [
    {
      "type": "expense_submitted",
      "emailEnabled": true,
      "inAppEnabled": false,
      "smsEnabled": true,
      "pushEnabled": false,
      "frequency": "daily"
    },
    {
      "type": "invoice_created",
      "emailEnabled": true,
      "inAppEnabled": true,
      "smsEnabled": false,
      "pushEnabled": false,
      "frequency": "weekly"
    }
  ]
}
```

**Response Structure**: Array of updated preference objects

**Frontend Usage**:
- **Preferences Tab**: Batch preference updates
- **Settings Persistence**: Save user preference changes
- **Validation**: Ensure preference combinations are valid

## Bulk Operations Endpoints

### 10. POST /api/notifications/bulk - Create Bulk Notifications
**Purpose**: Create multiple notifications in a single request
**Method**: POST
**Auth**: Required
**Company Scoped**: Yes

**Request Body**:
```json
{
  "notifications": [
    {
      "userId": "user_123",
      "type": "email",
      "title": "Monthly Report",
      "message": "Your monthly expense report is ready",
      "priority": "normal",
      "recipient": "user@example.com"
    },
    {
      "userId": "user_456",
      "type": "in_app",
      "title": "Task Reminder",
      "message": "Don't forget to submit your timesheet",
      "priority": "high",
      "recipient": "user2@example.com"
    }
  ]
}
```

**Response Structure**:
```json
{
  "created": 2,
  "notifications": [
    {
      "id": "notif_123",
      "status": "sent"
    },
    {
      "id": "notif_456",
      "status": "sent"
    }
  ]
}
```

**Frontend Usage**:
- **Future Enhancement**: Bulk notification sending
- **Automated Systems**: Batch notification creation
- **Performance**: Reduce multiple API calls

## Notification Service Architecture

### Notification Types
```typescript
type NotificationType = 'email' | 'in_app' | 'sms' | 'push';
type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';
type NotificationStatus = 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
```

### Service Methods
- **sendNotification()**: Core notification sending with preference checking
- **getUserPreferences()**: Fetch user notification preferences
- **createFromTemplate()**: Template-based notification creation
- **createBulkNotifications()**: Multiple notification creation
- **sendEmail()**: Email transport using nodemailer
- **sendSMS()**: SMS sending (placeholder for integration)
- **sendPush()**: Push notification sending (placeholder)

### Email Configuration
```typescript
// SMTP Configuration from environment
const emailConfig = {
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
};
```

### Template Processing
```typescript
// Variable substitution logic
const processTemplate = (template: string, variables: Record<string, any>) => {
  let processed = template;
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    processed = processed.replace(regex, String(value));
  });
  return processed;
};
```

## Security & Access Control

### Authentication Requirements
- **All Endpoints**: Require valid authentication token
- **User Context**: All operations scoped to authenticated user
- **Company Isolation**: Data access limited to user's company

### Authorization Checks
- **Notification Ownership**: Users can only access their own notifications
- **Template Access**: Users can only use templates from their company
- **Preference Management**: Users can only modify their own preferences
- **Company Scoping**: All operations respect company boundaries

### Data Validation
- **Input Sanitization**: All user inputs validated and sanitized
- **Template Variables**: Variable substitution prevents injection attacks
- **Recipient Validation**: Email/phone number format validation
- **Rate Limiting**: Future enhancement for spam prevention

## Performance & Scalability

### Database Optimization
- **Indexes**: Optimized for common query patterns
  - `companyId` for company-scoped queries
  - `userId` for user-specific notifications
  - `type`, `status`, `createdAt` for filtering and sorting
- **Pagination**: Server-side pagination prevents large result sets
- **Query Batching**: Multiple preference updates in single transaction

### Caching Strategy
- **Template Caching**: Frequently used templates cached in memory
- **Preference Caching**: User preferences cached with invalidation on updates
- **Statistics Caching**: Notification stats cached with time-based expiration

### Async Processing
- **Email Sending**: Asynchronous email delivery doesn't block API responses
- **Bulk Operations**: Background processing for large notification batches
- **Status Updates**: Webhook/callback support for delivery confirmations

## Error Handling & Monitoring

### Error Response Format
```json
{
  "error": "Failed to send notification",
  "details": "SMTP connection failed",
  "code": "SMTP_ERROR"
}
```

### Logging & Monitoring
- **Delivery Tracking**: Notification send/delivery/failure logging
- **Performance Metrics**: Response times and success rates
- **Error Analysis**: Failed notification categorization and alerting
- **Usage Analytics**: Notification type and frequency tracking

### Retry Logic
- **Failed Deliveries**: Automatic retry for transient failures
- **Exponential Backoff**: Progressive delay for repeated failures
- **Circuit Breaker**: Stop retries after multiple failures
- **Manual Intervention**: Admin tools for failed notification recovery

## Future Enhancements

### Advanced Features
- **Real-time Updates**: WebSocket integration for instant notifications
- **Rich Templates**: HTML email templates with media attachments
- **Scheduled Notifications**: Time-based notification delivery
- **Notification Rules**: Conditional notification triggering
- **Analytics Dashboard**: Advanced delivery and engagement metrics

### Integration Points
- **External Services**: Integration with SendGrid, Twilio, Firebase
- **Webhook Support**: Delivery status callbacks
- **Template Engine**: Advanced template processing with conditions
- **Notification Channels**: Slack, Teams, custom webhook integrations

The Notification API architecture provides a comprehensive foundation for multi-channel notification management with strong security controls, performance optimizations, and scalability considerations. The service supports template-based notifications, preference management, and bulk operations while maintaining company-scoped data isolation and user-specific access controls.
