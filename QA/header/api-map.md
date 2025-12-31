# Header Component API Map

## Overview
The Header component integrates with multiple API endpoints across different functional areas to provide comprehensive application-wide functionality. It serves as the central hub for user interactions, managing authentication, search, notifications, work sessions, profile management, and company switching. The component's API integration is complex due to its role as a global navigation interface.

## Core User Management APIs

### 1. GET /users/me - User Profile Data
**Purpose**: Fetch current user's profile information for display and editing
**Header Usage**: Profile modal initialization and user dropdown display
**Method**: GET
**Auth**: Required (`authMiddleware()`)
**Response Structure**:
```json
{
  "user": {
    "id": "user_123",
    "name": "John Doe",
    "email": "john@example.com",
    "avatar": "/uploads/avatars/avatar_123.jpg",
    "role": "Employee"
  },
  "employee": {
    "phone": "+1234567890",
    "designation": "Software Engineer",
    "dateOfBirth": "1990-01-01",
    "nationality": "US",
    "maritalStatus": "Single",
    "address": "123 Main St, City, State",
    "country": "United States"
  }
}
```

**Header Integration Points**:
- User dropdown avatar and name display
- Profile modal pre-population
- User role display in dropdown

### 2. PATCH /users/me - Profile Updates
**Purpose**: Update user profile information and avatar
**Header Usage**: Profile editing and avatar upload functionality
**Method**: PATCH
**Auth**: Required
**Request Body**:
```json
{
  "name": "John Smith",
  "phone": "+1987654321",
  "designation": "Senior Engineer",
  "dateOfBirth": "1990-01-01",
  "nationality": "US",
  "maritalStatus": "Married",
  "address": "456 Oak Ave, City, State",
  "country": "United States"
}
```

**Response Structure**: Updated user object with new information

**Header Integration Points**:
- Profile modal save functionality
- Immediate UI updates after successful save
- Local storage cache updates for auth context

### 3. POST /auth/change-password - Password Change
**Purpose**: Secure password update functionality
**Header Usage**: Password change in profile modal
**Method**: POST
**Auth**: Required
**Request Body**:
```json
{
  "currentPassword": "oldpassword123",
  "newPassword": "newsecurepassword123"
}
```

**Response Structure**:
```json
{
  "message": "Password changed successfully"
}
```

**Header Integration Points**:
- Profile modal password tab
- Password strength validation
- Success/error feedback display

## Company Management APIs

### 4. GET /companies/me - Current Company Information
**Purpose**: Get current user's company details
**Header Usage**: Company switcher initialization and current company display
**Method**: GET
**Auth**: Required
**Response Structure**:
```json
{
  "id": "comp_123",
  "name": "TechCorp Inc",
  "taxId": "12-3456789",
  "address": "123 Business St, City, State",
  "currency": "USD",
  "timezone": "America/New_York",
  "industry": "Technology"
}
```

**Header Integration Points**:
- Company switcher current selection display
- Company name in header branding area
- Multi-company access validation

### 5. GET /superadmin/companies - Company List (SuperAdmin Only)
**Purpose**: Fetch all accessible companies for SuperAdmin switching
**Header Usage**: Company switcher dropdown population
**Method**: GET
**Auth**: Required (SuperAdmin only)
**Response Structure**:
```json
{
  "companies": [
    {
      "id": "comp_123",
      "name": "TechCorp Inc"
    },
    {
      "id": "comp_456",
      "name": "Global Solutions Ltd"
    }
  ]
}
```

**Header Integration Points**:
- Company switcher dropdown options
- SuperAdmin-only feature visibility
- Company switching validation

### 6. POST /superadmin/switch-company - Company Switching
**Purpose**: Switch active company context for SuperAdmin users
**Header Usage**: Company switching functionality
**Method**: POST
**Auth**: Required (SuperAdmin only)
**Request Body**:
```json
{
  "companyId": "comp_456"
}
```

**Response Structure**:
```json
{
  "company": {
    "id": "comp_456",
    "name": "Global Solutions Ltd"
  },
  "token": "new_jwt_token_with_company_context"
}
```

**Header Integration Points**:
- Company switcher button action
- Page reload with new company context
- Loading states and success feedback

## Search Functionality APIs

### 7. GET /search/suggestions - Search Suggestions
**Purpose**: Provide real-time search suggestions as user types
**Header Usage**: Global search suggestions dropdown
**Method**: GET
**Query Parameters**:
- `q`: Search query string
- `limit`: Maximum suggestions to return (default: 8)
**Response Structure**:
```json
{
  "suggestions": [
    {
      "text": "John Doe",
      "type": "employee",
      "category": "Employees",
      "count": 1
    },
    {
      "text": "Office Supplies Expense",
      "type": "expense",
      "category": "Expenses",
      "count": 5
    }
  ]
}
```

**Header Integration Points**:
- GlobalSearch component suggestions
- Real-time dropdown as user types
- Debounced API calls (150ms delay)

### 8. GET /search/advanced - Advanced Search Results
**Purpose**: Execute comprehensive search across multiple entity types
**Header Usage**: Global search results display
**Method**: GET
**Query Parameters**:
- `q`: Search query
- `types`: Comma-separated entity types
- `sortBy`: Sort field (relevance/date/amount)
- `limit`: Results per page
- `page`: Page number
- `dateStart/dateEnd`: Date range filtering
- `amountMin/amountMax`: Amount range filtering

**Response Structure**:
```json
{
  "results": [
    {
      "id": "exp_123",
      "type": "expense",
      "title": "Office Supplies",
      "description": "Monthly office supplies purchase",
      "metadata": {
        "amount": 150.00,
        "date": "2024-01-15",
        "status": "Approved"
      },
      "score": 0.95
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 20
}
```

**Header Integration Points**:
- GlobalSearch results display
- Advanced filtering and sorting
- Search result navigation

### 9. GET /search/analytics - Search Analytics
**Purpose**: Provide search usage statistics and insights
**Header Usage**: Search analytics display in GlobalSearch
**Method**: GET
**Response Structure**:
```json
{
  "searchableItems": {
    "expenses": 1250,
    "employees": 85,
    "projects": 45,
    "invoices": 320,
    "documents": 180
  },
  "recentActivity": {
    "newExpenses": 12,
    "newProjects": 3
  },
  "searchTrends": {
    "popularTerms": ["office supplies", "john doe", "project alpha"],
    "popularCategories": ["expenses", "employees", "projects"]
  }
}
```

**Header Integration Points**:
- Search analytics panel display
- Usage statistics in GlobalSearch
- Search trend insights

## Work Session Management APIs

### 10. GET /sessions/me - Session Status Check
**Purpose**: Check current user's active work sessions
**Header Usage**: Work session initialization and status display
**Method**: GET
**Query Parameters**:
- `page`: Pagination page (default: 1)
- `limit`: Results limit (default: 5)
**Response Structure**:
```json
{
  "sessions": [
    {
      "id": "session_123",
      "loginTime": "2024-01-15T09:00:00Z",
      "logoutTime": null,
      "duration": null,
      "activeDuration": 28800000, // 8 hours in ms
      "ipAddress": "192.168.1.100",
      "geoLocation": {
        "city": "San Francisco",
        "country": "US",
        "timezone": "America/Los_Angeles"
      },
      "isActive": true
    }
  ]
}
```

**Header Integration Points**:
- Work session status display
- Clock in/out button states
- Session timer calculations

### 11. POST /sessions/start - Clock In
**Purpose**: Start a new work session
**Header Usage**: Clock in button functionality
**Method**: POST
**Request Body**:
```json
{
  "client": {
    "geo": {
      "latitude": 37.7749,
      "longitude": -122.4194,
      "accuracy": 100
    },
    "screen": {
      "width": 1920,
      "height": 1080,
      "pixelRatio": 1
    },
    "timezone": "America/Los_Angeles",
    "locale": "en-US"
  }
}
```

**Response Structure**:
```json
{
  "session": {
    "id": "session_456",
    "loginTime": "2024-01-15T14:30:00Z",
    "isActive": true
  }
}
```

**Header Integration Points**:
- Clock in button action
- Session timer initialization
- Geolocation and device tracking

### 12. POST /sessions/end - Clock Out
**Purpose**: End the current active work session
**Header Usage**: Clock out button functionality
**Method**: POST
**Response Structure**:
```json
{
  "message": "Session ended successfully",
  "session": {
    "id": "session_456",
    "logoutTime": "2024-01-15T18:30:00Z",
    "duration": 14400000 // 4 hours in ms
  }
}
```

**Header Integration Points**:
- Clock out button action
- Session timer reset
- Work duration calculation

### 13. POST /sessions/heartbeat - Session Activity Heartbeat
**Purpose**: Maintain active session with periodic heartbeats
**Header Usage**: Background session activity monitoring
**Method**: POST
**Request Body**:
```json
{
  "sessionId": "session_456",
  "timestamp": "2024-01-15T15:00:00Z"
}
```

**Response Structure**:
```json
{
  "status": "active",
  "lastActivity": "2024-01-15T15:00:00Z"
}
```

**Header Integration Points**:
- Automatic heartbeat every 5-10 minutes
- Session activity validation
- Idle detection prevention

## File Upload APIs

### 14. POST /files/upload/avatar - Avatar Upload
**Purpose**: Upload and process user avatar images
**Header Usage**: Profile avatar upload functionality
**Method**: POST (multipart/form-data)
**File Constraints**:
- **Max Size**: 5MB
- **Allowed Types**: image/jpeg, image/png, image/gif, image/webp
- **Processing**: Automatic resizing and optimization

**Request Body**: FormData with 'avatar' file field

**Response Structure**:
```json
{
  "url": "/uploads/avatars/avatar_123_1705123456789.jpg",
  "filename": "avatar_123_1705123456789.jpg",
  "size": 245760,
  "mimeType": "image/jpeg"
}
```

**Header Integration Points**:
- Profile modal avatar upload
- Immediate preview after upload
- Fallback to default avatar on errors

## Health Monitoring APIs

### 15. GET /health - API Health Check
**Purpose**: Monitor API availability and responsiveness
**Header Usage**: API status indicator in header
**Method**: GET
**Response**: HTTP 200 OK for healthy, other codes for issues

**Response Structure**:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T15:00:00Z",
  "version": "1.0.0",
  "uptime": 86400
}
```

**Header Integration Points**:
- API health indicator (Online/Offline)
- Automatic health checking every 10 seconds
- Visual status feedback

## WebSocket Integration (Future Enhancement)

### Real-time Updates (Planned)
```javascript
// WebSocket connections for real-time features
const wsConnections = {
  notifications: new WebSocket('/ws/notifications'),
  sessions: new WebSocket('/ws/sessions'),
  search: new WebSocket('/ws/search')
};

// Real-time notification updates
wsConnections.notifications.onmessage = (event) => {
  const notification = JSON.parse(event.data);
  updateNotificationBadge(notification);
};

// Live session status updates
wsConnections.sessions.onmessage = (event) => {
  const sessionUpdate = JSON.parse(event.data);
  updateSessionStatus(sessionUpdate);
};
```

## API Integration Patterns

### Authentication & Security
- **Token Management**: JWT tokens in Authorization header
- **Request Signing**: API key validation for sensitive operations
- **Rate Limiting**: Per-user and per-endpoint rate limiting
- **CORS Handling**: Proper cross-origin request handling

### Error Handling
```typescript
// Standardized error responses
const handleApiError = (error: any) => {
  if (error.response?.status === 401) {
    // Token expired - redirect to login
    logout();
  } else if (error.response?.status === 403) {
    // Permission denied
    showPermissionError();
  } else if (error.response?.status === 429) {
    // Rate limited
    showRateLimitError(error.response.data);
  } else {
    // Generic error
    showGenericError(error.message);
  }
};
```

### Offline Support
```typescript
// Offline queue for critical operations
const offlineQueue = {
  add: (operation: OfflineOperation) => {
    const queue = getOfflineQueue();
    queue.push(operation);
    saveOfflineQueue(queue);
  },

  process: async () => {
    const queue = getOfflineQueue();
    for (const operation of queue) {
      try {
        await executeOperation(operation);
        removeFromQueue(operation);
      } catch (error) {
        // Keep in queue for retry
      }
    }
  }
};
```

### Performance Optimization
- **Request Batching**: Multiple related requests batched together
- **Response Caching**: Appropriate caching headers for static data
- **Lazy Loading**: API calls triggered only when features are accessed
- **Request Deduplication**: Prevent duplicate simultaneous requests

## Monitoring & Analytics

### API Usage Tracking
- **Request Logging**: All API calls logged with user context
- **Performance Metrics**: Response times and error rates tracked
- **Usage Analytics**: Feature usage patterns and popular endpoints
- **Error Analysis**: API failure patterns and root cause analysis

### User Activity Monitoring
- **Search Analytics**: Popular search terms and result interactions
- **Session Tracking**: Work session patterns and duration analytics
- **Feature Usage**: Which header features are most frequently used
- **Performance Insights**: Load times and user interaction patterns

## Future API Enhancements

### Advanced Search Features
- **Semantic Search**: AI-powered query understanding
- **Voice Search**: Speech-to-text API integration
- **Collaborative Search**: Team search and result sharing
- **Search Personalization**: User-specific search preferences

### Enhanced Session Management
- **Biometric Clock**: Fingerprint/face recognition for clock in/out
- **GPS Tracking**: Detailed location tracking and route analysis
- **Break Management**: Automatic break time calculation and compliance
- **Productivity Analytics**: Session-based productivity metrics

### Real-time Features
- **Live Notifications**: WebSocket-based instant notification delivery
- **Active Session Sync**: Real-time session status across devices
- **Live Search**: Streaming search results as user types
- **Collaborative Features**: Real-time user status and availability

The Header component's API integration is comprehensive and well-architected, supporting all major application features through a clean separation of concerns and robust error handling. The modular API design allows for easy extension and enhancement of header functionality while maintaining performance and security standards.
