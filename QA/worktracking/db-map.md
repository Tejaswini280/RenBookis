# Work Tracking - Database Map

## Overview
The Work Tracking system implements comprehensive session monitoring with detailed user activity tracking, geolocation data, device information, and administrative correction capabilities across multiple interconnected tables.

## Core Data Models

### UserSessions Table
**Primary Entity**: Tracks individual user login sessions with detailed metadata

**Schema**:
```sql
CREATE TABLE user_sessions (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  company_id VARCHAR(255) NOT NULL,
  login_time TIMESTAMP NOT NULL,
  logout_time TIMESTAMP NULL,
  duration_minutes INTEGER NULL,
  active_duration_minutes INTEGER NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  geo_location_country VARCHAR(100),
  geo_location_city VARCHAR(100),
  geo_location_region VARCHAR(100),
  geo_location_timezone VARCHAR(50),
  geo_location_latitude DECIMAL(10,8),
  geo_location_longitude DECIMAL(11,8),
  end_geo_location_country VARCHAR(100),
  end_geo_location_city VARCHAR(100),
  end_geo_location_region VARCHAR(100),
  end_geo_location_timezone VARCHAR(50),
  end_geo_location_latitude DECIMAL(10,8),
  end_geo_location_longitude DECIMAL(11,8),
  distance_km DECIMAL(8,2),
  device_browser VARCHAR(50),
  device_os VARCHAR(50),
  device_type ENUM('Desktop', 'Mobile', 'Tablet'),
  device_screen_resolution VARCHAR(20),
  is_active BOOLEAN DEFAULT TRUE,
  corrected_by VARCHAR(255),
  correction_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (corrected_by) REFERENCES users(id),
  INDEX idx_user_login (user_id, login_time),
  INDEX idx_company_login (company_id, login_time),
  INDEX idx_active_user (is_active, user_id),
  INDEX idx_login_time (login_time),
  INDEX idx_logout_time (logout_time),
  INDEX idx_corrected (corrected_by, updated_at)
);
```

**Key Fields**:
- `id`: Unique session identifier
- `user_id`: Associated user
- `company_id`: Multi-tenant isolation
- `login_time`: Session start timestamp
- `logout_time`: Session end timestamp (null if active)
- `duration_minutes`: Total session duration
- `active_duration_minutes`: Active usage time (excludes idle)
- `ip_address`: Client IP address
- `user_agent`: Browser user agent string
- **Geolocation Fields**: Start and end location data
- **Device Fields**: Browser, OS, device type, screen resolution
- `is_active`: Current session status
- **Correction Fields**: Admin modification tracking

### SessionCorrections Table
**Audit Entity**: Detailed audit trail for all session modifications

**Schema**:
```sql
CREATE TABLE session_corrections (
  id VARCHAR(255) PRIMARY KEY,
  session_id VARCHAR(255) NOT NULL,
  corrected_by VARCHAR(255) NOT NULL,
  correction_type ENUM('logout_time', 'duration', 'both') NOT NULL,
  old_logout_time TIMESTAMP NULL,
  new_logout_time TIMESTAMP NULL,
  old_duration INTEGER NULL,
  new_duration INTEGER NULL,
  correction_reason TEXT NOT NULL,
  correction_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ip_address VARCHAR(45),
  user_agent TEXT,

  FOREIGN KEY (session_id) REFERENCES user_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (corrected_by) REFERENCES users(id),
  INDEX idx_session_corrections (session_id, correction_timestamp),
  INDEX idx_corrector_corrections (corrected_by, correction_timestamp)
);
```

**Key Fields**:
- `session_id`: Reference to corrected session
- `corrected_by`: Admin user who made the correction
- `correction_type`: Type of correction performed
- **Before/After Values**: Complete audit trail
- `correction_reason`: Required explanation
- **Audit Fields**: Who, when, from where

### SessionActivity Table
**Detailed Tracking Entity**: Granular activity logging within sessions

**Schema**:
```sql
CREATE TABLE session_activity (
  id VARCHAR(255) PRIMARY KEY,
  session_id VARCHAR(255) NOT NULL,
  activity_type ENUM('page_view', 'action', 'idle', 'active') NOT NULL,
  activity_data JSON,
  timestamp TIMESTAMP NOT NULL,
  duration_seconds INTEGER,
  url VARCHAR(500),
  user_agent TEXT,

  FOREIGN KEY (session_id) REFERENCES user_sessions(id) ON DELETE CASCADE,
  INDEX idx_session_activity (session_id, timestamp),
  INDEX idx_activity_type (activity_type, timestamp),
  INDEX idx_timestamp (timestamp)
);
```

**Key Fields**:
- `session_id`: Parent session reference
- `activity_type`: Type of user activity
- `activity_data`: Structured activity metadata
- `timestamp`: When activity occurred
- `duration_seconds`: How long the activity lasted
- `url`: Current page URL (for page views)

## Related Tables (Referenced)

### Users Table
**Authentication Entity**: Core user information

**Relevant Fields for Sessions**:
- `id`: Primary key (referenced by user_id)
- `name`: Display name
- `email`: User email
- `company_id`: Organization association
- `role`: User role/permissions
- `is_active`: Account status

### Companies Table
**Multi-tenant Entity**: Organization isolation

**Relevant Fields**:
- `id`: Primary key for tenant scoping
- `name`: Company name
- `subscription_status`: Account status
- `timezone`: Company default timezone

## Database Relationships

### Entity Relationship Diagram
```
Companies (1) ─── (M) Users
    │                    │
    ├── (M) UserSessions ─┼── (1) SessionCorrections
    │          │          │
    │          └── (M) SessionActivity
    │
    └── (M) AdminCorrections (via corrected_by)
```

### Foreign Key Relationships
1. **UserSessions → Users**: `user_id` (required)
2. **UserSessions → Companies**: `company_id` (required)
3. **UserSessions → Users**: `corrected_by` (optional, self-reference)
4. **SessionCorrections → UserSessions**: `session_id` (required, cascade delete)
5. **SessionCorrections → Users**: `corrected_by` (required)
6. **SessionActivity → UserSessions**: `session_id` (required, cascade delete)

## Data Access Patterns

### Session Retrieval Queries

#### Get User Sessions with Filtering
```sql
SELECT
  us.*,
  u.name as user_name,
  u.email as user_email,
  c.name as company_name
FROM user_sessions us
LEFT JOIN users u ON us.user_id = u.id
LEFT JOIN companies c ON us.company_id = c.id
WHERE us.user_id = ?
  AND us.company_id = ?
  AND (us.login_time >= ? OR ? IS NULL)
  AND (us.login_time <= ? OR ? IS NULL)
ORDER BY us.login_time DESC
LIMIT ? OFFSET ?;
```

#### Get Company Sessions (Admin)
```sql
SELECT
  us.*,
  u.name as user_name,
  u.email as user_email
FROM user_sessions us
LEFT JOIN users u ON us.user_id = u.id
WHERE us.company_id = ?
  AND (us.user_id = ? OR ? IS NULL)
  AND (us.login_time >= ? OR ? IS NULL)
  AND (us.login_time <= ? OR ? IS NULL)
ORDER BY us.login_time DESC
LIMIT ? OFFSET ?;
```

#### Get Active Sessions
```sql
SELECT
  us.id,
  us.login_time,
  us.ip_address,
  us.geo_location_country,
  us.geo_location_city,
  us.geo_location_region,
  us.device_browser,
  us.device_os,
  us.device_type,
  u.name as user_name,
  u.email as user_email,
  u.avatar,
  c.name as company_name
FROM user_sessions us
LEFT JOIN users u ON us.user_id = u.id
LEFT JOIN companies c ON us.company_id = c.id
WHERE us.company_id = ?
  AND us.is_active = true
ORDER BY us.login_time DESC;
```

### Session Management Queries

#### Update Session (Admin Correction)
```sql
-- Start transaction
BEGIN;

-- Update session
UPDATE user_sessions
SET logout_time = ?,
    duration_minutes = ?,
    corrected_by = ?,
    correction_reason = ?,
    updated_at = NOW()
WHERE id = ? AND company_id = ? AND is_active = false;

-- Insert audit record
INSERT INTO session_corrections
  (id, session_id, corrected_by, correction_type,
   old_logout_time, new_logout_time, old_duration, new_duration,
   correction_reason, ip_address, user_agent)
SELECT
  UUID(),
  id, ?, ?,
  logout_time, ?, duration_minutes, ?,
  ?, ?, ?
FROM user_sessions
WHERE id = ?;

COMMIT;
```

#### Calculate Session Summary
```sql
SELECT
  COUNT(*) as total_sessions,
  SUM(duration_minutes) as total_duration_minutes,
  AVG(duration_minutes) as average_session_minutes
FROM user_sessions
WHERE user_id = ?
  AND company_id = ?
  AND (login_time >= ? OR ? IS NULL)
  AND (login_time <= ? OR ? IS NULL)
  AND is_active = false;
```

### Activity Logging Queries

#### Insert Activity Record
```sql
INSERT INTO session_activity
  (id, session_id, activity_type, activity_data, timestamp, duration_seconds, url, user_agent)
VALUES (?, ?, ?, ?, ?, ?, ?, ?);
```

#### Get Session Activity
```sql
SELECT * FROM session_activity
WHERE session_id = ?
ORDER BY timestamp ASC;
```

### Analytics Queries

#### Geographic Distribution
```sql
SELECT
  geo_location_country,
  geo_location_city,
  COUNT(*) as session_count
FROM user_sessions
WHERE company_id = ?
  AND login_time >= ?
  AND login_time <= ?
GROUP BY geo_location_country, geo_location_city
ORDER BY session_count DESC;
```

#### Device Usage Analytics
```sql
SELECT
  device_type,
  device_os,
  device_browser,
  COUNT(*) as usage_count
FROM user_sessions
WHERE company_id = ?
  AND login_time >= ?
GROUP BY device_type, device_os, device_browser
ORDER BY usage_count DESC;
```

#### Work Pattern Analysis
```sql
SELECT
  HOUR(login_time) as login_hour,
  COUNT(*) as session_count,
  AVG(duration_minutes) as avg_duration
FROM user_sessions
WHERE company_id = ?
  AND login_time >= ?
  AND is_active = false
GROUP BY HOUR(login_time)
ORDER BY login_hour;
```

## Performance Optimizations

### Indexing Strategy
- **Composite Indexes**: `(user_id, login_time)` for user timeline queries
- **Company Indexes**: `(company_id, login_time)` for admin cross-user queries
- **Active Sessions**: `(is_active, user_id)` for active session monitoring
- **Geographic**: `(geo_location_country, geo_location_city)` for location analytics
- **Audit Indexes**: `(corrected_by, correction_timestamp)` for admin activity
- **Activity Indexes**: `(session_id, timestamp)` for session activity

### Query Optimization
- **Partitioning**: Monthly partitions on `login_time` for large datasets
- **Archiving**: Automatic archiving of old session data
- **Aggregation**: Pre-calculated summary tables for analytics
- **Caching**: Redis caching for active session queries

### Data Lifecycle
- **Active Sessions**: Kept in fast storage with frequent access
- **Recent Sessions**: Last 90 days in primary storage
- **Historical Data**: Older data moved to archive storage
- **Audit Data**: Permanent retention for compliance

## Data Integrity Constraints

### Business Rules
1. **Session Continuity**: Logout time must be after login time
2. **Duration Consistency**: Duration must match logout - login calculation
3. **Active Session Uniqueness**: Only one active session per user
4. **Correction Requirements**: All corrections require documented reasons
5. **Geographic Validation**: Location data must be consistent
6. **Device Tracking**: Device information must be captured accurately

### Database Constraints
- **NOT NULL**: Required fields enforced at database level
- **Foreign Keys**: Referential integrity maintained
- **Check Constraints**: Duration and time validations
- **Unique Constraints**: Prevent duplicate active sessions
- **Triggers**: Automatic calculations and validations

## Migration Strategy

### Schema Evolution
```sql
-- Add geolocation fields
ALTER TABLE user_sessions
ADD COLUMN geo_location_country VARCHAR(100),
ADD COLUMN geo_location_city VARCHAR(100),
ADD COLUMN geo_location_latitude DECIMAL(10,8);

-- Add device tracking
ALTER TABLE user_sessions
ADD COLUMN device_browser VARCHAR(50),
ADD COLUMN device_os VARCHAR(50),
ADD COLUMN device_type ENUM('Desktop', 'Mobile', 'Tablet');

-- Add correction tracking
ALTER TABLE user_sessions
ADD COLUMN corrected_by VARCHAR(255),
ADD COLUMN correction_reason TEXT,
ADD FOREIGN KEY (corrected_by) REFERENCES users(id);
```

### Data Migration Scripts
- **Geolocation Backfill**: Populate location data for existing sessions
- **Device Detection**: Extract device info from user agent strings
- **Duration Calculation**: Calculate missing duration values
- **Active Session Cleanup**: Resolve duplicate active sessions

## Security Considerations

### Data Protection
- **PII Data**: IP addresses, geolocation, user agents
- **Retention Policies**: Automatic data anonymization
- **Access Logging**: Comprehensive audit trails
- **Encryption**: Sensitive data encrypted at rest

### Privacy Compliance
- **GDPR**: Data minimization and consent management
- **Location Data**: Sensitive geolocation tracking
- **Device Fingerprinting**: Minimal device identification
- **Data Portability**: User data export capabilities

### Access Control
- **Row Level Security**: Company-based data isolation
- **Permission Checks**: Database-level access control
- **Audit Logging**: All data access tracked
- **Data Masking**: Sensitive data masked for non-admins

## Monitoring and Alerting

### Key Performance Metrics
- **Session Creation Rate**: New session frequency
- **Active Session Count**: Real-time active users
- **Correction Frequency**: Admin intervention rate
- **Geographic Anomalies**: Unusual location patterns

### Alert Conditions
- **Security Events**: Suspicious login locations
- **System Issues**: Session tracking failures
- **Performance Issues**: Slow query alerts
- **Data Anomalies**: Missing or inconsistent session data

### Business Metrics
- **User Engagement**: Session duration and frequency
- **Work Patterns**: Login/logout time analytics
- **Remote Work**: Geographic distribution insights
- **Device Adoption**: Platform usage trends

## Future Enhancements

### Advanced Features
- **Real-time Monitoring**: WebSocket-based live updates
- **Behavioral Analytics**: AI-powered activity analysis
- **Predictive Modeling**: Usage pattern predictions
- **Integration APIs**: Third-party system integration
- **Advanced Reporting**: Custom dashboard capabilities

### Scalability Improvements
- **Time-series Database**: Optimized for timestamp data
- **Distributed Caching**: Multi-region session data
- **Event Streaming**: Real-time session event processing
- **Auto-scaling**: Dynamic resource allocation

### Analytics Enhancements
- **Machine Learning**: Anomaly detection and pattern recognition
- **Advanced Visualizations**: Interactive dashboard components
- **Predictive Analytics**: Usage forecasting and capacity planning
- **Compliance Automation**: Automated regulatory reporting

### Security Enhancements
- **Advanced Threat Detection**: AI-powered security monitoring
- **Zero-trust Architecture**: Continuous authentication
- **Privacy-preserving Analytics**: Differential privacy techniques
- **Automated Compliance**: Self-service audit capabilities
