# Work Tracking - API Map

## Overview
The Work Tracking feature provides comprehensive session monitoring and time tracking capabilities through multiple API endpoints supporting user session data, real-time monitoring, and administrative corrections.

## API Endpoints

### 1. Session Data Retrieval

#### GET `/sessions/me`
**Purpose**: Retrieve current user's session history with optional filtering

**Method**: GET
**Authentication**: Required (current user context)
**Parameters**:
- `page` (query): Page number for pagination (default: 1)
- `limit` (query): Number of sessions per page (default: 20, max: 100)
- `startDate` (query): Filter sessions from this date (ISO format)
- `endDate` (query): Filter sessions until this date (ISO format)

**Request Example**:
```
GET /sessions/me?page=1&limit=20&startDate=2024-01-01&endDate=2024-01-31
Authorization: Bearer <token>
```

**Response Structure**:
```json
{
  "sessions": [
    {
      "id": "string",
      "loginTime": "2024-01-15T09:00:00Z",
      "logoutTime": "2024-01-15T17:30:00Z",
      "duration": 510,
      "activeDuration": 480,
      "ipAddress": "192.168.1.100",
      "userAgent": "Mozilla/5.0...",
      "geoLocation": {
        "country": "United States",
        "city": "New York",
        "region": "NY",
        "timezone": "America/New_York",
        "latitude": 40.7128,
        "longitude": -74.0060
      },
      "endGeoLocation": {
        "country": "United States",
        "city": "New York",
        "region": "NY",
        "latitude": 40.7128,
        "longitude": -74.0060
      },
      "distanceKm": 0,
      "deviceInfo": {
        "browser": "Chrome",
        "os": "macOS",
        "device": "Desktop",
        "screenResolution": "1920x1080",
        "userAgent": "Mozilla/5.0..."
      },
      "isActive": false,
      "correctedBy": null,
      "correctionReason": null,
      "user": {
        "name": "John Doe",
        "email": "john@company.com"
      }
    }
  ],
  "summary": {
    "totalSessions": 45,
    "totalDurationMinutes": 21600,
    "averageSessionMinutes": 480
  },
  "pagination": {
    "page": 1,
    "limit": 20,
    "pages": 3,
    "total": 45
  }
}
```

**Error Responses**:
- `401`: Unauthorized
- `403`: Insufficient permissions
- `422`: Invalid date format or range
- `500`: Database error

#### GET `/sessions/admin/{userId}`
**Purpose**: Retrieve specific user's session history (admin only)

**Method**: GET
**Authentication**: Required (admin permissions required)
**Parameters**: Same as `/sessions/me` plus userId in path

**Request Example**:
```
GET /sessions/admin/user-123?page=1&limit=20
Authorization: Bearer <admin-token>
```

**Response Structure**: Same as `/sessions/me`

**Authorization**: Requires `session:admin` permission

**Error Responses**:
- `401`: Unauthorized
- `403`: Admin permission required
- `404`: User not found
- `422`: Invalid parameters

### 2. Active Session Monitoring

#### GET `/sessions/active`
**Purpose**: Retrieve currently active user sessions (admin only)

**Method**: GET
**Authentication**: Required (admin permissions required)
**Parameters**: None

**Request Example**:
```
GET /sessions/active
Authorization: Bearer <admin-token>
```

**Response Structure**:
```json
{
  "activeSessions": [
    {
      "id": "session-456",
      "loginTime": "2024-01-15T09:00:00Z",
      "ipAddress": "192.168.1.100",
      "geoLocation": {
        "country": "United States",
        "city": "New York",
        "region": "NY",
        "timezone": "America/New_York"
      },
      "deviceInfo": {
        "browser": "Chrome",
        "os": "macOS",
        "device": "Desktop"
      },
      "user": {
        "name": "John Doe",
        "email": "john@company.com",
        "avatar": "https://example.com/avatar.jpg"
      },
      "company": {
        "name": "Acme Corp"
      }
    }
  ]
}
```

**Real-time Considerations**:
- Data freshness: Should be near real-time (< 30 seconds old)
- Performance: Optimized for frequent polling
- Caching: Short-term caching acceptable

**Error Responses**:
- `401`: Unauthorized
- `403`: Admin permission required
- `500`: Monitoring service error

### 3. Session Management

#### PATCH `/sessions/{sessionId}`
**Purpose**: Update session details (admin correction capability)

**Method**: PATCH
**Authentication**: Required (admin permissions required)
**Content-Type**: application/json

**Request Body**:
```json
{
  "logoutTime": "2024-01-15T17:45:00Z",
  "duration": 525,
  "correctionReason": "User reported early logout due to system crash"
}
```

**Parameters**:
- `logoutTime`: New logout timestamp (ISO format)
- `duration`: Manual duration override in minutes
- `correctionReason`: Required explanation for changes

**Business Rules**:
- Only inactive sessions can be edited
- `correctionReason` is always required
- Either `logoutTime` or `duration` must be provided
- If `logoutTime` is provided, `duration` is auto-calculated
- All changes are audited with admin user ID

**Response Structure**:
```json
{
  "id": "session-123",
  "loginTime": "2024-01-15T09:00:00Z",
  "logoutTime": "2024-01-15T17:45:00Z",
  "duration": 525,
  "activeDuration": 495,
  "correctedBy": "admin-user-456",
  "correctionReason": "User reported early logout due to system crash",
  "updatedAt": "2024-01-15T18:00:00Z"
}
```

**Error Responses**:
- `400`: Invalid request data or business rule violation
- `401`: Unauthorized
- `403`: Admin permission required
- `404`: Session not found
- `409`: Session is currently active
- `422`: Validation errors

### 4. User Data (Reference)

#### GET `/employees`
**Purpose**: Retrieve employee list for admin user filtering

**Method**: GET
**Authentication**: Required (admin permissions required)
**Parameters**: None (returns all company employees)

**Request Example**:
```
GET /employees
Authorization: Bearer <admin-token>
```

**Response Structure**:
```json
{
  "employees": [
    {
      "id": "user-123",
      "userId": "user-123",
      "name": "John Doe",
      "email": "john@company.com",
      "department": "Engineering",
      "role": "Senior Developer"
    }
  ]
}
```

**Error Responses**:
- `401`: Unauthorized
- `403`: Admin permission required
- `500`: Database error

## API Integration Patterns

### Authentication & Security
- **JWT Tokens**: Bearer token authentication
- **Permission Checks**: `session:admin` for administrative endpoints
- **User Scoping**: Automatic filtering by company and user context
- **Audit Logging**: All session modifications logged with user context

### Error Handling
- **Structured Errors**: Consistent error response format
- **HTTP Status Codes**: Appropriate status codes for different scenarios
- **Validation Messages**: Detailed field-level validation errors
- **User-Friendly Messages**: Client-appropriate error descriptions

### Data Consistency
- **Transaction Safety**: Database transactions for data integrity
- **Concurrent Access**: Proper handling of simultaneous session updates
- **Audit Trail**: Immutable audit records for all changes
- **Data Validation**: Server-side validation of all inputs

## Performance Considerations

### Query Optimization
- **Indexing Strategy**: 
  - `(user_id, login_time)` for user-specific queries
  - `(company_id, login_time)` for admin cross-user queries
  - `(is_active, login_time)` for active session queries
  - `(corrected_by, updated_at)` for audit queries
- **Pagination**: Efficient offset-based pagination with total counts
- **Filtering**: Optimized date range and status filtering
- **Aggregation**: Pre-calculated summary statistics

### Caching Strategy
- **Active Sessions**: Short-term caching (30-second TTL)
- **User Lists**: Medium-term caching (5-minute TTL)
- **Summary Data**: Real-time calculation (no caching)
- **Session Details**: No caching (fresh data required)

### Rate Limiting
- **Active Sessions**: Limited to 2 requests per minute per admin
- **Session Queries**: Standard API rate limits
- **Session Updates**: Restricted to prevent abuse
- **User Lists**: Cached to reduce database load

## Security Considerations

### Data Protection
- **Personal Data**: IP addresses, geolocation, device fingerprints
- **Audit Trail**: Immutable records of all session changes
- **Access Logging**: Comprehensive logging of data access
- **Data Retention**: Configurable retention policies

### Privacy Compliance
- **GDPR**: Data minimization and user consent
- **Location Data**: Sensitive geolocation information
- **Device Tracking**: Minimal device fingerprinting
- **Data Anonymization**: Automatic anonymization after retention period

### Access Control
- **Role-Based Access**: Strict permission enforcement
- **Data Scoping**: Company-level data isolation
- **Admin Auditing**: All admin actions logged
- **Session Security**: Secure session management

## Monitoring & Analytics

### Key Metrics
- **Session Activity**: Login/logout patterns and frequencies
- **User Engagement**: Session duration and activity metrics
- **Geographic Distribution**: User location analytics
- **Device Usage**: Platform and device preferences

### Alert Conditions
- **Unusual Activity**: Anomalous login patterns
- **Security Events**: Suspicious location or device changes
- **System Issues**: Session tracking failures
- **Compliance Violations**: Policy breaches

### Business Intelligence
- **Work Patterns**: Peak usage times and locations
- **Productivity Metrics**: Session duration analytics
- **Remote Work**: Geographic distribution insights
- **Device Analytics**: Platform adoption trends

## Future API Enhancements

### Advanced Features
- **Real-time WebSocket**: Live session updates
- **Bulk Operations**: Mass session corrections
- **Advanced Filtering**: Complex query capabilities
- **Export APIs**: Data export functionality
- **Integration APIs**: Third-party system integration
- **Analytics APIs**: Advanced reporting endpoints

### API Improvements
- **GraphQL**: More flexible data querying
- **Webhook Support**: Real-time event notifications
- **Bulk APIs**: Efficient batch operations
- **API Versioning**: Backward-compatible versioning
- **Rate Limiting**: Advanced rate limiting with bursting

### Monitoring Enhancements
- **Real-time Dashboards**: Live session monitoring
- **Anomaly Detection**: AI-powered unusual activity detection
- **Predictive Analytics**: Usage pattern predictions
- **Compliance Automation**: Automated compliance monitoring

## Testing API Contracts

### Unit Testing
- **Endpoint Logic**: Individual API endpoint functionality
- **Permission Checks**: Authorization logic validation
- **Data Validation**: Input validation and sanitization
- **Error Handling**: Error response generation

### Integration Testing
- **Workflow Testing**: Complete session management workflows
- **Cross-Endpoint**: Data consistency across endpoints
- **Real-time Features**: Active session monitoring
- **Admin Features**: Administrative correction workflows

### Performance Testing
- **Load Testing**: High-volume session data handling
- **Concurrency Testing**: Simultaneous session updates
- **Scalability Testing**: Database performance under load
- **Monitoring Testing**: Alert and notification systems

### Security Testing
- **Authorization Testing**: Permission enforcement validation
- **Data Privacy**: Sensitive data handling verification
- **Audit Logging**: Comprehensive audit trail validation
- **Rate Limiting**: Abuse prevention testing
