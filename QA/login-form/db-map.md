# Database Map - LoginForm Page

## Overview
The LoginForm component interacts with the RenBooks authentication database to validate user credentials, manage user sessions, and track authentication events. The authentication system uses secure password hashing, session management, and comprehensive audit logging to ensure security and compliance.

## User Authentication Tables

### users
**Purpose**: Store user account information and authentication credentials
**Key Fields**:
- `id` (Primary Key, UUID)
- `email` (Unique, indexed) - User's email address for login
- `password_hash` (Encrypted) - Bcrypt hashed password
- `name` (Full name for display)
- `role` (User role: Employee, Manager, Admin, SuperAdmin)
- `is_active` (Account status: active/inactive)
- `is_super_admin` (Super administrator privileges)
- `company_id` (Foreign Key to companies table)
- `last_login_at` (Timestamp of last successful login)
- `failed_login_attempts` (Count of consecutive failed logins)
- `locked_until` (Timestamp when account is unlocked)
- `password_changed_at` (Last password change timestamp)
- `created_at`, `updated_at`

**Relationships**:
- Many-to-one: `company_id` → `companies.id`
- One-to-many: users → `user_sessions`
- One-to-many: users → `authentication_logs`
- One-to-many: users → `password_reset_tokens`

**Usage in LoginForm**:
- **Credential Verification**: Email lookup and password hash verification
- **Account Status Check**: Active status and lock status validation
- **Login Tracking**: Update last login timestamp and reset failed attempts
- **Security Monitoring**: Track failed login attempts and account locking

### user_sessions
**Purpose**: Manage active user sessions and authentication tokens
**Key Fields**:
- `id` (Primary Key, UUID)
- `user_id` (Foreign Key to users table)
- `session_token` (JWT token hash for validation)
- `ip_address` (Client IP address for security)
- `user_agent` (Browser/device information)
- `device_fingerprint` (Device identification hash)
- `is_active` (Session active status)
- `expires_at` (Session expiration timestamp)
- `created_at` (Session creation time)
- `last_activity_at` (Last user activity timestamp)

**Relationships**:
- Many-to-one: `user_id` → `users.id`
- One-to-many: sessions → `session_activities`

**Usage in LoginForm**:
- **Session Creation**: New session record on successful login
- **Token Storage**: JWT token hash for session validation
- **Security Tracking**: IP address and device fingerprinting
- **Session Management**: Active session monitoring and cleanup

### authentication_logs
**Purpose**: Comprehensive audit logging of all authentication events
**Key Fields**:
- `id` (Primary Key, UUID)
- `user_id` (Foreign Key to users, nullable for failed attempts)
- `event_type` ('login_success', 'login_failure', 'logout', 'password_change')
- `ip_address` (Client IP address)
- `user_agent` (Browser/device string)
- `location` (Geographic location if available)
- `device_info` (Parsed device and browser information)
- `success` (Boolean success indicator)
- `failure_reason` (Reason for authentication failure)
- `session_id` (Associated session ID if applicable)
- `created_at` (Event timestamp)

**Relationships**:
- Many-to-one: `user_id` → `users.id` (optional)
- Many-to-one: `session_id` → `user_sessions.id` (optional)

**Usage in LoginForm**:
- **Login Success Logging**: Successful authentication event recording
- **Login Failure Logging**: Failed attempt tracking with failure reasons
- **Security Auditing**: Comprehensive authentication event audit trail
- **Analytics**: Login pattern and security analysis data

### companies
**Purpose**: Organization information for multi-tenant architecture
**Key Fields**:
- `id` (Primary Key, UUID)
- `name` (Company/organization name)
- `domain` (Primary domain for email validation)
- `subscription_plan` (Current subscription tier)
- `is_active` (Company account status)
- `max_users` (Maximum allowed users)
- `created_at`, `updated_at`

**Relationships**:
- One-to-many: companies → `users`
- One-to-many: companies → `company_settings`

**Usage in LoginForm**:
- **User Validation**: Verify user belongs to active company
- **Plan Restrictions**: Check subscription limits and features
- **Domain Validation**: Optional email domain restrictions
- **Multi-tenant Security**: Company-level access controls

## Security and Compliance Tables

### password_reset_tokens
**Purpose**: Manage secure password reset functionality
**Key Fields**:
- `id` (Primary Key, UUID)
- `user_id` (Foreign Key to users)
- `token_hash` (Secure token hash)
- `expires_at` (Token expiration timestamp)
- `used_at` (Timestamp when token was used, nullable)
- `ip_address` (IP address that requested reset)
- `created_at`

**Relationships**:
- Many-to-one: `user_id` → `users.id`

**Usage in LoginForm**:
- **Password Recovery**: Secure password reset token management
- **Security Tracking**: Reset request auditing and abuse prevention
- **Token Validation**: Secure token verification and expiration

### security_events
**Purpose**: Track security-related events and potential threats
**Key Fields**:
- `id` (Primary Key, UUID)
- `user_id` (Foreign Key to users, nullable)
- `event_type` ('brute_force_attempt', 'suspicious_login', 'account_lockout')
- `severity` ('low', 'medium', 'high', 'critical')
- `ip_address` (Source IP address)
- `user_agent` (Browser/device information)
- `location` (Geographic location)
- `details` (Additional event information JSON)
- `resolved_at` (Resolution timestamp, nullable)
- `created_at`

**Relationships**:
- Many-to-one: `user_id` → `users.id` (optional)

**Usage in LoginForm**:
- **Threat Detection**: Brute force attempt monitoring
- **Security Alerts**: Suspicious login pattern detection
- **Compliance Reporting**: Security event logging for audits
- **Automated Response**: Trigger security measures based on events

### user_preferences
**Purpose**: Store user authentication and interface preferences
**Key Fields**:
- `id` (Primary Key, UUID)
- `user_id` (Foreign Key to users)
- `login_remember_me` (Remember login preference)
- `session_timeout` (Custom session timeout preference)
- `two_factor_enabled` (2FA preference)
- `preferred_language` (Interface language preference)
- `timezone` (User timezone for timestamps)
- `created_at`, `updated_at`

**Relationships**:
- One-to-one: `user_id` → `users.id`

**Usage in LoginForm**:
- **Login Preferences**: Remember me functionality
- **Session Management**: Custom timeout settings
- **Security Settings**: 2FA and additional security preferences
- **User Experience**: Language and timezone personalization

## Query Patterns for Authentication

### Login Process Queries
```sql
-- User credential verification
SELECT id, email, password_hash, role, is_active, company_id,
       failed_login_attempts, locked_until, last_login_at
FROM users
WHERE email = $1 AND is_active = true;

-- Session creation
INSERT INTO user_sessions (user_id, session_token, ip_address, user_agent, expires_at)
VALUES ($1, $2, $3, $4, $5);

-- Authentication logging
INSERT INTO authentication_logs (user_id, event_type, ip_address, user_agent, success, session_id)
VALUES ($1, 'login_success', $2, $3, true, $4);
```

### Security Monitoring Queries
```sql
-- Failed login tracking
UPDATE users
SET failed_login_attempts = failed_login_attempts + 1,
    locked_until = CASE
        WHEN failed_login_attempts >= 5 THEN NOW() + INTERVAL '30 minutes'
        ELSE NULL
    END
WHERE id = $1;

-- Security event logging
INSERT INTO security_events (user_id, event_type, severity, ip_address, details)
VALUES ($1, 'brute_force_attempt', 'medium', $2, $3);

-- Account lockout check
SELECT id, locked_until > NOW() as is_locked
FROM users
WHERE id = $1;
```

### Session Management Queries
```sql
-- Active session validation
SELECT us.*, u.email, u.name, u.role, u.is_super_admin, u.company_id
FROM user_sessions us
JOIN users u ON us.user_id = u.id
WHERE us.session_token = $1
  AND us.is_active = true
  AND us.expires_at > NOW();

-- Session cleanup (inactive sessions)
UPDATE user_sessions
SET is_active = false
WHERE expires_at < NOW() OR last_activity_at < (NOW() - INTERVAL '24 hours');
```

## Performance Optimization

### Indexing Strategy
- **Primary Keys**: All tables have optimized primary key indexes
- **Foreign Keys**: Foreign key relationships properly indexed
- **Email Lookup**: `users.email` unique index for fast login
- **Session Validation**: `user_sessions.session_token` index for token lookup
- **Time-based**: `created_at`, `updated_at` indexes for time-based queries
- **Security**: `ip_address`, `user_agent` indexes for security analysis

### Query Optimization
- **Connection Pooling**: Efficient database connection management
- **Query Caching**: Frequently accessed user data caching
- **Read Replicas**: Authentication reads distributed across replicas
- **Prepared Statements**: SQL injection prevention and performance

### Caching Strategy
- **User Data**: Frequently accessed user information cached
- **Session Data**: Active session information in Redis cache
- **Security Rules**: Rate limiting and security rules cached
- **Configuration**: Authentication configuration cached

## Security Implementation

### Data Encryption
- **Password Storage**: Bcrypt hashing with salt and work factor
- **Token Storage**: JWT tokens with proper signing
- **Sensitive Data**: PII and sensitive data encrypted at rest
- **Transmission**: All authentication data transmitted over HTTPS

### Access Control
- **Row Level Security**: Database-level access controls
- **Audit Logging**: All authentication actions logged
- **Data Minimization**: Only necessary data stored and accessed
- **Retention Policies**: Appropriate data retention and deletion

### Threat Protection
- **Rate Limiting**: Brute force attack prevention
- **Account Lockout**: Temporary account locking after failed attempts
- **IP Blocking**: Suspicious IP address blocking
- **Device Fingerprinting**: Unusual device detection

## Backup and Recovery

### Critical Authentication Data
- **User Credentials**: Encrypted user account and password data
- **Session Information**: Active session and token data
- **Audit Logs**: Authentication event and security logs
- **Security Configuration**: Authentication security settings

### Recovery Scenarios
- **Credential Recovery**: Secure password reset procedures
- **Session Recovery**: Session restoration after database failures
- **Audit Recovery**: Authentication log restoration from backups
- **Security Recovery**: Security configuration and threat data recovery

## Compliance and Audit

### Regulatory Compliance
- **GDPR**: User data protection and consent management
- **CCPA**: California privacy rights compliance
- **SOX**: Financial system access logging
- **Industry Standards**: Security and privacy standards compliance

### Audit Trail
- **Authentication Events**: All login/logout activities logged
- **Security Events**: Suspicious activities and security incidents
- **Data Access**: User data access and modification tracking
- **Compliance Reports**: Automated compliance reporting generation

## Scaling Considerations

### Database Scaling
- **Read Replicas**: Authentication reads distributed across replicas
- **Sharding**: User data sharding by company or geographic region
- **Connection Pooling**: Efficient database connection management
- **Caching Layers**: Multi-level caching for authentication data

### Performance Scaling
- **Load Balancing**: Authentication requests distributed across servers
- **CDN Integration**: Global authentication performance optimization
- **Async Processing**: Background processing for audit logging
- **Queue Management**: Authentication event queuing for high load

### Security Scaling
- **Distributed Security**: Multi-region security controls
- **AI Threat Detection**: Machine learning security monitoring
- **Automated Response**: Automated incident response systems
- **Compliance Automation**: Automated compliance monitoring

## Monitoring and Alerting

### Authentication Monitoring
- **Login Success Rate**: Percentage of successful authentications
- **Average Login Time**: Authentication response time monitoring
- **Failed Login Rate**: Failed authentication attempt tracking
- **Account Lockouts**: Temporary account lockout monitoring

### Security Monitoring
- **Brute Force Attempts**: Suspicious login pattern detection
- **Geographic Anomalies**: Unusual login location monitoring
- **Device Changes**: New device login notifications
- **Session Anomalies**: Unusual session activity detection

### Performance Monitoring
- **Database Query Time**: Authentication query performance tracking
- **Session Creation Time**: New session establishment monitoring
- **API Response Time**: Authentication API performance metrics
- **Error Rates**: Authentication error rate monitoring

### Business Monitoring
- **User Engagement**: Daily/monthly active user tracking
- **Authentication Trends**: Login pattern and usage analysis
- **Security Incidents**: Security event and incident tracking
- **Compliance Metrics**: Regulatory compliance monitoring
