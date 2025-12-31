# Database Map - RegisterForm Page

## Overview
The RegisterForm component creates new user accounts and company records in the RenBooks database, establishing the foundation for multi-tenant user management and role-based access control. The registration process involves user account creation, company setup, password security, and initial role assignment for new RenBooks users.

## User Management Tables

### users
**Purpose**: Store new user account information and authentication credentials
**Key Fields**:
- `id` (Primary Key, UUID)
- `email` (Unique, indexed) - User's email address for login and communication
- `password_hash` (Encrypted) - Bcrypt hashed password for secure authentication
- `name` (Full display name combining first and last name)
- `role` (User role: Employee, Manager, Admin, SuperAdmin - default: Employee)
- `is_active` (Account status: active/inactive - default: true)
- `is_super_admin` (Super administrator privileges - default: false)
- `company_id` (Foreign Key to companies table - auto-assigned)
- `email_verified` (Email verification status - default: false)
- `email_verified_at` (Email verification timestamp, nullable)
- `password_changed_at` (Last password change timestamp)
- `last_login_at` (Last login timestamp, nullable)
- `failed_login_attempts` (Failed login counter - default: 0)
- `locked_until` (Account lock timestamp, nullable)
- `created_at`, `updated_at`

**Relationships**:
- Many-to-one: `company_id` → `companies.id`
- One-to-many: users → `user_sessions`
- One-to-many: users → `authentication_logs`
- One-to-many: users → `user_preferences`
- One-to-many: users → `password_reset_tokens`

**Usage in RegisterForm**:
- **Account Creation**: New user record insertion with registration data
- **Email Uniqueness**: Email address uniqueness validation
- **Password Security**: Secure password hashing and storage
- **Company Association**: Automatic company assignment and linking
- **Role Assignment**: Default role assignment for new users

### companies
**Purpose**: Store company/organization information for multi-tenant architecture
**Key Fields**:
- `id` (Primary Key, UUID)
- `name` (Company name from registration form)
- `domain` (Extracted from user email domain)
- `subscription_plan` (Default plan: 'free' or from URL parameters)
- `is_active` (Company account status - default: true)
- `max_users` (Maximum allowed users - default: 10 for free plan)
- `billing_email` (Billing contact email - initially user email)
- `created_by` (User ID who created the company - registration user)
- `verified` (Company verification status - default: false)
- `verified_at` (Company verification timestamp, nullable)
- `created_at`, `updated_at`

**Relationships**:
- One-to-many: companies → `users`
- One-to-many: companies → `company_settings`
- One-to-many: companies → `subscription_history`
- Many-to-one: `created_by` → `users.id`

**Usage in RegisterForm**:
- **Company Creation**: New company record for first user registration
- **Domain Extraction**: Email domain extraction for company identification
- **Plan Assignment**: Subscription plan assignment from URL or default
- **User Association**: Link first user as company creator and admin
- **Verification Queue**: Mark company for future verification process

### user_preferences
**Purpose**: Store user interface and authentication preferences
**Key Fields**:
- `id` (Primary Key, UUID)
- `user_id` (Foreign Key to users)
- `login_remember_me` (Remember login preference - default: false)
- `session_timeout` (Custom session timeout in minutes - default: 480)
- `two_factor_enabled` (2FA preference - default: false)
- `preferred_language` (UI language preference - default: 'en')
- `timezone` (User timezone - default: 'UTC')
- `email_notifications` (Email notification preferences - default: true)
- `created_at`, `updated_at`

**Relationships**:
- One-to-one: `user_id` → `users.id`

**Usage in RegisterForm**:
- **Preference Initialization**: Default user preferences for new accounts
- **Language Setup**: Default language based on registration context
- **Timezone Detection**: Automatic timezone detection if available
- **Notification Defaults**: Default email notification preferences

## Security and Audit Tables

### authentication_logs
**Purpose**: Comprehensive audit logging of registration and authentication events
**Key Fields**:
- `id` (Primary Key, UUID)
- `user_id` (Foreign Key to users, nullable for registration attempts)
- `event_type` ('user_registration', 'email_verification', 'login_attempt')
- `ip_address` (Client IP address for security tracking)
- `user_agent` (Browser/device information)
- `location` (Geographic location if available)
- `success` (Boolean success indicator)
- `failure_reason` (Reason for registration/authentication failure, nullable)
- `additional_data` (JSON field for registration details)
- `created_at` (Event timestamp)

**Relationships**:
- Many-to-one: `user_id` → `users.id` (nullable)

**Usage in RegisterForm**:
- **Registration Success Logging**: Successful account creation event recording
- **Registration Failure Logging**: Failed registration attempt tracking
- **Security Auditing**: Comprehensive registration event audit trail
- **Fraud Detection**: Registration pattern analysis for suspicious activity
- **Compliance Reporting**: Registration activity logging for regulatory compliance

### password_reset_tokens
**Purpose**: Secure password reset functionality for registered users
**Key Fields**:
- `id` (Primary Key, UUID)
- `user_id` (Foreign Key to users)
- `token_hash` (Secure token hash for reset verification)
- `expires_at` (Token expiration timestamp - default: 1 hour)
- `used_at` (Token usage timestamp, nullable)
- `ip_address` (IP address that requested reset)
- `user_agent` (Browser/device information)
- `created_at`

**Relationships**:
- Many-to-one: `user_id` → `users.id`

**Usage in RegisterForm**:
- **Password Setup**: Initial password reset capability for new users
- **Security Tracking**: Password-related security event monitoring
- **Token Management**: Secure token generation and validation
- **Audit Trail**: Password change and reset activity logging

### security_events
**Purpose**: Track security-related events and potential registration abuse
**Key Fields**:
- `id` (Primary Key, UUID)
- `user_id` (Foreign Key to users, nullable)
- `event_type` ('registration_attempt', 'suspicious_registration', 'bulk_registration')
- `severity` ('low', 'medium', 'high', 'critical')
- `ip_address` (Source IP address)
- `user_agent` (Browser/device string)
- `location` (Geographic location)
- `details` (JSON field with event-specific information)
- `resolved_at` (Resolution timestamp, nullable)
- `created_at`

**Relationships**:
- Many-to-one: `user_id` → `users.id` (nullable)

**Usage in RegisterForm**:
- **Registration Monitoring**: Track all registration attempts and patterns
- **Fraud Detection**: Identify suspicious registration activity
- **Abuse Prevention**: Monitor for registration abuse and spam
- **Security Alerts**: Automated alerts for security events
- **Compliance Logging**: Security event logging for regulatory requirements

## Subscription and Billing Tables

### subscription_history
**Purpose**: Track subscription plan assignments and changes for companies
**Key Fields**:
- `id` (Primary Key, UUID)
- `company_id` (Foreign Key to companies)
- `plan_name` (Subscription plan name: 'free', 'basic', 'pro', 'plus')
- `plan_price` (Plan price at time of assignment)
- `billing_cycle` (Billing frequency: 'monthly', 'yearly')
- `status` ('active', 'cancelled', 'expired')
- `started_at` (Plan start date)
- `ended_at` (Plan end date, nullable)
- `trial_ends_at` (Free trial end date, nullable)
- `created_at`, `updated_at`

**Relationships**:
- Many-to-one: `company_id` → `companies.id`

**Usage in RegisterForm**:
- **Plan Assignment**: Initial subscription plan assignment for new companies
- **Trial Setup**: Free trial period initialization
- **Billing Preparation**: Subscription data preparation for billing system
- **Plan Tracking**: Historical subscription plan changes and status

### company_settings
**Purpose**: Store company-specific configuration and preferences
**Key Fields**:
- `id` (Primary Key, UUID)
- `company_id` (Foreign Key to companies)
- `setting_key` (Setting identifier/name)
- `setting_value` (Setting value, can be JSON for complex settings)
- `setting_type` ('string', 'number', 'boolean', 'json')
- `is_public` (Whether setting is visible to users - default: false)
- `created_at`, `updated_at`

**Relationships**:
- Many-to-one: `company_id` → `companies.id`

**Usage in RegisterForm**:
- **Default Settings**: Initialize company-specific default settings
- **Configuration Setup**: Basic company configuration during registration
- **Customization Preparation**: Settings framework for future customization
- **Multi-tenant Configuration**: Company-level setting management

## Query Patterns for Registration

### User Registration Queries
```sql
-- Create new user account
INSERT INTO users (
  id, email, password_hash, name, role, company_id,
  is_active, email_verified, created_at, updated_at
) VALUES (
  $1, $2, $3, $4, 'Employee', $5,
  true, false, NOW(), NOW()
);

-- Check email uniqueness
SELECT id FROM users WHERE email = $1;

-- Create user preferences
INSERT INTO user_preferences (user_id, preferred_language, timezone, email_notifications)
VALUES ($1, 'en', 'UTC', true);
```

### Company Creation Queries
```sql
-- Create new company
INSERT INTO companies (
  id, name, domain, subscription_plan, is_active,
  max_users, billing_email, created_by, created_at, updated_at
) VALUES (
  $1, $2, $3, 'free', true,
  10, $4, $5, NOW(), NOW()
);

-- Extract domain from email
SELECT SUBSTRING($1 FROM '@(.*)$') as domain;

-- Check existing company by domain
SELECT id, name FROM companies WHERE domain = $1 AND is_active = true;
```

### Security and Audit Queries
```sql
-- Log registration success
INSERT INTO authentication_logs (
  user_id, event_type, ip_address, user_agent, success, additional_data
) VALUES (
  $1, 'user_registration', $2, $3, true,
  '{"company_id": "' || $4 || '", "plan": "' || $5 || '"}'
);

-- Log registration failure
INSERT INTO authentication_logs (
  event_type, ip_address, user_agent, success, failure_reason, additional_data
) VALUES (
  'user_registration', $1, $2, false, $3,
  '{"email": "' || $4 || '", "errors": ' || $5 || '}'
);

-- Check for suspicious registration patterns
SELECT COUNT(*) as recent_registrations
FROM authentication_logs
WHERE event_type = 'user_registration'
  AND ip_address = $1
  AND created_at > (NOW() - INTERVAL '1 hour');
```

## Performance Optimization

### Indexing Strategy
- **Email Uniqueness**: `users.email` unique index for fast lookup
- **Company Domain**: `companies.domain` index for domain-based queries
- **User Company**: `users.company_id` index for company-based user queries
- **Audit Logs**: `authentication_logs.created_at`, `authentication_logs.event_type` indexes
- **Security Events**: `security_events.created_at`, `security_events.ip_address` indexes

### Query Optimization
- **Connection Pooling**: Efficient database connection management for registration
- **Prepared Statements**: SQL injection prevention and query performance
- **Batch Operations**: Potential batch processing for bulk registrations
- **Read Replicas**: Authentication reads distributed across replicas

### Caching Strategy
- **Domain Validation**: Company domain availability caching
- **Plan Information**: Subscription plan data caching
- **Validation Rules**: Registration validation rules caching
- **Security Rules**: Rate limiting and security rule caching

## Security Implementation

### Data Encryption
- **Password Storage**: Bcrypt hashing with salt and work factor
- **Sensitive Data**: Email and personal data encrypted at rest
- **Token Storage**: Secure token generation and storage
- **Audit Data**: Security event data appropriately protected

### Access Control
- **Registration Security**: Public registration with rate limiting
- **Account Isolation**: New accounts created with appropriate access levels
- **Data Validation**: Comprehensive input validation and sanitization
- **Audit Trail**: Complete audit logging of all registration activities

### Threat Protection
- **Rate Limiting**: Registration attempt rate limiting and abuse prevention
- **Input Validation**: XSS and injection attack prevention
- **Duplicate Prevention**: Email uniqueness and account duplication prevention
- **Fraud Detection**: Suspicious registration pattern detection

## Compliance and Audit

### Regulatory Compliance
- **GDPR**: User data protection and consent management during registration
- **CCPA**: California privacy rights compliance for user data collection
- **SOX**: Financial system user registration logging and auditing
- **Industry Standards**: Appropriate security and privacy standards

### Audit Trail
- **Registration Events**: All registration attempts and outcomes logged
- **User Data Changes**: User account creation and modification tracking
- **Security Events**: Security-related registration activity monitoring
- **Compliance Reports**: Automated reporting for regulatory requirements

## Backup and Recovery

### Critical Registration Data
- **User Accounts**: New user account and authentication data
- **Company Records**: Company creation and configuration data
- **Registration Logs**: Registration attempt and success audit logs
- **Subscription Data**: Initial subscription and plan assignment data

### Recovery Scenarios
- **User Account Recovery**: User account restoration from backups
- **Company Recovery**: Company record restoration and user reassociation
- **Registration Recovery**: Registration log restoration and audit continuity
- **Subscription Recovery**: Plan and billing data recovery procedures

## Scaling Considerations

### Database Scaling
- **User Sharding**: User data distribution across multiple database instances
- **Company Isolation**: Company-based data partitioning for multi-tenancy
- **Audit Log Archiving**: Automated archiving of old audit log data
- **Read Replicas**: Authentication and registration reads distributed

### Performance Scaling
- **Load Balancing**: Registration requests distributed across multiple servers
- **Caching Layers**: Multi-level caching for registration validation data
- **Async Processing**: Background processing for email verification and audit logging
- **Queue Management**: Registration event queuing for high-volume periods

### Security Scaling
- **Distributed Security**: Multi-region security controls for registration
- **Advanced Monitoring**: AI-powered registration fraud detection at scale
- **Automated Response**: Automated security incident response for registration abuse
- **Compliance Automation**: Automated compliance checking for registration data

## Monitoring and Alerting

### Registration Monitoring
- **Success Rate**: Percentage of successful user registrations
- **Average Time**: Time from form submission to account creation
- **Failure Rate**: Registration failure rate and common failure reasons
- **Duplicate Attempts**: Duplicate email registration attempt monitoring

### Security Monitoring
- **Suspicious Activity**: Unusual registration patterns and potential fraud
- **Rate Limit Hits**: Registration rate limiting trigger monitoring
- **Geographic Anomalies**: Unusual registration location monitoring
- **Bulk Registration**: Potential bulk registration abuse detection

### Business Monitoring
- **User Growth**: Daily/weekly/monthly user registration tracking
- **Company Growth**: New company registration and growth metrics
- **Plan Distribution**: Subscription plan selection and conversion tracking
- **Onboarding Success**: User progression through initial onboarding

### Performance Monitoring
- **Database Performance**: Registration query performance and optimization
- **API Response Time**: Registration API endpoint performance monitoring
- **Concurrent Registrations**: Multi-user registration handling capacity
- **System Resource Usage**: CPU, memory, and database resource monitoring
