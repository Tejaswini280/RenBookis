# Database Map - Security Page

## Overview
The Security page is currently a static dashboard displaying placeholder security information. When fully implemented, it will interact with multiple database tables related to security monitoring, user sessions, audit logs, and system configuration. This document outlines the planned database interactions and table structures.

## Database Tables Involved

### Security Monitoring Tables

#### security_alerts
**Purpose**: Store security alerts and notifications for display in the dashboard
**Key Fields**:
- `id` (Primary Key)
- `type` ('failed_login', 'suspicious_activity', 'policy_violation', 'audit_complete')
- `severity` ('low', 'medium', 'high', 'critical')
- `title` (string, alert headline)
- `description` (string, detailed alert information)
- `metadata` (JSON, additional alert-specific data)
- `status` ('active', 'acknowledged', 'resolved', 'dismissed')
- `created_at` (timestamp)
- `updated_at` (timestamp)
- `acknowledged_by` (Foreign Key to users, nullable)
- `acknowledged_at` (timestamp, nullable)

**Relationships**:
- Many-to-one: `acknowledged_by` → `users.id`

**Usage in Security Page**:
- **Display**: Recent alerts shown in Security Alerts card
- **Filtering**: Active alerts prioritized, severity-based sorting
- **Updates**: Real-time alert additions via triggers/WebSocket

#### security_metrics
**Purpose**: Store calculated security metrics for dashboard display
**Key Fields**:
- `id` (Primary Key)
- `metric_type` ('security_score', 'active_sessions', 'failed_logins_24h', 'api_keys_active')
- `value` (numeric or JSON, metric value)
- `calculated_at` (timestamp)
- `valid_until` (timestamp, cache expiration)

**Relationships**:
- None (aggregated data table)

**Usage in Security Page**:
- **Display**: Metrics shown in dashboard cards
- **Updates**: Periodic recalculation via scheduled jobs
- **Caching**: Short-term caching to reduce computation load

#### user_sessions
**Purpose**: Track active user sessions for security monitoring
**Key Fields**:
- `id` (Primary Key)
- `user_id` (Foreign Key to users)
- `session_token` (string, unique session identifier)
- `ip_address` (string)
- `user_agent` (string)
- `started_at` (timestamp)
- `last_activity` (timestamp)
- `expires_at` (timestamp)
- `is_active` (boolean)
- `device_info` (JSON, browser/OS/device details)

**Relationships**:
- Many-to-one: `user_id` → `users.id`

**Usage in Security Page**:
- **Active Sessions Count**: COUNT(*) WHERE is_active = true
- **Session Monitoring**: Real-time session status tracking
- **Security Analysis**: IP/user agent analysis for suspicious activity

#### audit_logs
**Purpose**: Comprehensive audit trail for security-related events
**Key Fields**:
- `id` (Primary Key)
- `user_id` (Foreign Key to users, nullable for system events)
- `action` (string, action performed)
- `resource_type` (string, type of resource affected)
- `resource_id` (string, identifier of affected resource)
- `old_values` (JSON, previous state)
- `new_values` (JSON, new state)
- `ip_address` (string)
- `user_agent` (string)
- `timestamp` (timestamp)
- `severity` ('low', 'medium', 'high', 'critical')

**Relationships**:
- Many-to-one: `user_id` → `users.id`

**Usage in Security Page**:
- **Security Events**: Failed login attempts and suspicious activities
- **Alert Generation**: Automated alerts based on audit patterns
- **Compliance**: Audit trail for regulatory requirements

### Authentication & Authorization Tables

#### users
**Purpose**: User account information for session and access tracking
**Key Fields**:
- `id` (Primary Key)
- `email` (unique)
- `password_hash`
- `role` (user role for authorization)
- `two_factor_enabled` (boolean)
- `last_login` (timestamp)
- `failed_login_attempts` (integer)
- `locked_until` (timestamp, nullable)
- `security_settings` (JSON)

**Usage in Security Page**:
- **Session Tracking**: Link sessions to user accounts
- **Failed Login Monitoring**: Track and alert on failed attempts
- **Account Security**: Monitor 2FA status and account lockouts

#### api_keys
**Purpose**: API key management for external integrations
**Key Fields**:
- `id` (Primary Key)
- `user_id` (Foreign Key to users)
- `name` (string, human-readable identifier)
- `key_hash` (string, hashed API key)
- `permissions` (JSON array of allowed actions)
- `created_at` (timestamp)
- `last_used_at` (timestamp)
- `expires_at` (timestamp, nullable)
- `is_active` (boolean)
- `rotation_required` (boolean)

**Relationships**:
- Many-to-one: `user_id` → `users.id`

**Usage in Security Page**:
- **API Keys Count**: COUNT(*) WHERE is_active = true
- **Key Rotation Monitoring**: Track keys requiring rotation
- **Security Monitoring**: Detect unusual API key usage patterns

### Security Configuration Tables

#### security_settings
**Purpose**: Global security configuration and policies
**Key Fields**:
- `id` (Primary Key)
- `setting_key` (string, unique setting identifier)
- `setting_value` (JSON, setting value)
- `description` (string)
- `category` ('authentication', 'authorization', 'monitoring', 'compliance')
- `updated_at` (timestamp)
- `updated_by` (Foreign Key to users)

**Relationships**:
- Many-to-one: `updated_by` → `users.id`

**Usage in Security Page**:
- **Policy Display**: Show current security policy settings
- **Configuration Status**: Display enabled/disabled security features
- **Change Tracking**: Audit trail of security setting changes

#### security_scans
**Purpose**: Results of automated security scans and assessments
**Key Fields**:
- `id` (Primary Key)
- `scan_type` ('vulnerability', 'configuration', 'compliance', 'access_review')
- `status` ('running', 'completed', 'failed')
- `started_at` (timestamp)
- `completed_at` (timestamp, nullable)
- `results` (JSON, scan findings)
- `severity_summary` (JSON, count by severity)
- `overall_score` (integer, 0-100)
- `initiated_by` (Foreign Key to users)

**Relationships**:
- Many-to-one: `initiated_by` → `users.id`

**Usage in Security Page**:
- **Security Score**: Latest scan results for overall security score
- **Scan History**: Display recent security assessment results
- **Alert Generation**: Create alerts based on scan findings

## Query Patterns for Security Dashboard

### Security Score Calculation
```sql
SELECT overall_score, completed_at
FROM security_scans
WHERE scan_type = 'vulnerability'
  AND status = 'completed'
ORDER BY completed_at DESC
LIMIT 1;
```

### Active Sessions Count
```sql
SELECT COUNT(*) as active_sessions
FROM user_sessions
WHERE is_active = true
  AND expires_at > NOW();
```

### Failed Logins (24h)
```sql
SELECT COUNT(*) as failed_logins
FROM audit_logs
WHERE action = 'login_failed'
  AND timestamp >= NOW() - INTERVAL '24 hours';
```

### Active API Keys
```sql
SELECT COUNT(*) as active_keys
FROM api_keys
WHERE is_active = true
  AND (expires_at IS NULL OR expires_at > NOW());
```

### Recent Security Alerts
```sql
SELECT id, type, severity, title, description, created_at
FROM security_alerts
WHERE status = 'active'
ORDER BY
  CASE severity
    WHEN 'critical' THEN 1
    WHEN 'high' THEN 2
    WHEN 'medium' THEN 3
    WHEN 'low' THEN 4
  END,
  created_at DESC
LIMIT 10;
```

### Security Settings Status
```sql
SELECT setting_key, setting_value
FROM security_settings
WHERE setting_key IN ('two_factor_auth', 'api_key_rotation', 'session_timeout');
```

## Performance Considerations

### Query Optimization
1. **Indexes Needed**:
   - `security_alerts(status, severity, created_at)`
   - `user_sessions(is_active, expires_at)`
   - `audit_logs(action, timestamp)`
   - `api_keys(is_active, expires_at)`
   - `security_scans(scan_type, status, completed_at)`

2. **Materialized Views**:
   - Security metrics summary view updated every 5 minutes
   - Alert summary view for quick dashboard loading

3. **Caching Strategy**:
   - Security metrics cached for 1-5 minutes
   - Alert data cached for 30 seconds
   - User session counts updated in real-time

### Scalability Challenges
1. **High Session Volume**: Handle thousands of concurrent sessions
2. **Audit Log Growth**: Manage rapidly growing audit logs
3. **Alert Frequency**: Process high-volume security alerts
4. **Real-time Updates**: Support WebSocket connections for live updates

## Security & Compliance

### Data Protection
- **Encryption**: Security data encrypted at rest and in transit
- **Access Control**: Row-level security for multi-tenant data
- **Audit Logging**: All security data access logged
- **Retention Policies**: Security data retention per compliance requirements

### Compliance Requirements
- **SOX**: Financial system access logging
- **GDPR**: Security incident logging and notification
- **PCI DSS**: Payment system security monitoring
- **ISO 27001**: Information security management

### Data Retention
- **Security Alerts**: 7 years (legal requirement)
- **Audit Logs**: 7 years (compliance requirement)
- **Session Data**: 90 days (performance optimization)
- **Security Scans**: 2 years (trend analysis)

## Real-time Data Updates

### Database Triggers
- **Session Changes**: Triggers on user_sessions insert/update/delete
- **Alert Creation**: Triggers on security_alerts insert
- **Audit Events**: Triggers on audit_logs insert for security events

### Change Data Capture
- **Debezium/Kafka**: Capture database changes for real-time processing
- **WebSocket Distribution**: Push updates to connected dashboard clients
- **Event Sourcing**: Maintain complete event history for security analysis

## Backup and Recovery

### Critical Data
- **Security Configuration**: Essential for system operation
- **Active Sessions**: Critical for user experience during outages
- **Security Alerts**: Important for incident response
- **Audit Logs**: Required for compliance and investigations

### Recovery Scenarios
- **Data Loss**: Point-in-time recovery for security data
- **Service Outage**: Read-only mode with cached data
- **Corruption**: Validate data integrity and rebuild from sources

## Integration with External Systems

### SIEM Integration
- **Splunk/ELK**: Forward security events to SIEM systems
- **Alert Correlation**: Cross-reference with external threat intelligence
- **Automated Response**: Trigger actions based on SIEM alerts

### Identity Providers
- **LDAP/Active Directory**: Sync user security settings
- **SSO Providers**: Monitor SSO authentication events
- **MFA Providers**: Track multi-factor authentication usage

## Monitoring and Alerting

### Database Monitoring
- **Query Performance**: Monitor slow security queries
- **Table Growth**: Alert on rapid growth of security tables
- **Index Usage**: Monitor index effectiveness for security queries

### Security Monitoring
- **Access Patterns**: Detect unusual database access patterns
- **Data Export**: Monitor security data extraction activities
- **Configuration Changes**: Alert on security setting modifications

### Alert Thresholds
- **Failed Logins**: Alert when > 5 failed attempts per IP per hour
- **Active Sessions**: Alert when session count > 80% of licensed users
- **Security Score**: Alert when score drops below 80
- **API Key Issues**: Alert when keys are close to expiration
