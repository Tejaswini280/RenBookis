# Integrations - Database Map

## Overview
The Integrations system manages complex third-party connections with detailed logging, health monitoring, OAuth credential storage, and comprehensive audit trails for all integration activities and data synchronization operations.

## Core Data Models

### Integrations Table
**Primary Entity**: Stores connected third-party integrations with configuration and status

**Schema**:
```sql
CREATE TABLE integrations (
  id VARCHAR(255) PRIMARY KEY,
  company_id VARCHAR(255) NOT NULL,
  provider_id VARCHAR(100) NOT NULL,
  provider_name VARCHAR(100) NOT NULL,
  status ENUM('Disconnected', 'Connecting', 'Connected', 'Error', 'Syncing') DEFAULT 'Disconnected',
  connection_config JSON,
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  token_expires_at TIMESTAMP NULL,
  last_sync_at TIMESTAMP NULL,
  sync_frequency_ms INTEGER DEFAULT 3600000,
  error_count INTEGER DEFAULT 0,
  last_error_message TEXT,
  created_by VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  UNIQUE KEY unique_company_provider (company_id, provider_id),
  INDEX idx_company_status (company_id, status),
  INDEX idx_provider (provider_id),
  INDEX idx_last_sync (last_sync_at),
  INDEX idx_status (status)
);
```

**Key Fields**:
- `id`: Unique integration identifier
- `company_id`: Multi-tenant isolation
- `provider_id`: Reference to provider catalog
- `status`: Current connection status
- `connection_config`: Provider-specific configuration (JSON)
- **Token Fields**: Encrypted OAuth credentials
- `last_sync_at`: Last successful synchronization
- `sync_frequency_ms`: Automatic sync interval
- **Error Tracking**: Failure monitoring and alerting

### IntegrationSyncLogs Table
**Activity Entity**: Detailed logging of all synchronization operations

**Schema**:
```sql
CREATE TABLE integration_sync_logs (
  id VARCHAR(255) PRIMARY KEY,
  integration_id VARCHAR(255) NOT NULL,
  operation VARCHAR(100) NOT NULL,
  status ENUM('Started', 'InProgress', 'Completed', 'Failed', 'Cancelled') DEFAULT 'Started',
  records_processed INTEGER DEFAULT 0,
  records_failed INTEGER DEFAULT 0,
  records_created INTEGER DEFAULT 0,
  records_updated INTEGER DEFAULT 0,
  records_deleted INTEGER DEFAULT 0,
  error_details TEXT,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  duration_seconds INTEGER NULL,
  triggered_by VARCHAR(255),
  ip_address VARCHAR(45),
  user_agent TEXT,

  FOREIGN KEY (integration_id) REFERENCES integrations(id) ON DELETE CASCADE,
  FOREIGN KEY (triggered_by) REFERENCES users(id),
  INDEX idx_integration_started (integration_id, started_at),
  INDEX idx_status_started (status, started_at),
  INDEX idx_triggered_by (triggered_by, started_at),
  INDEX idx_operation (operation)
);
```

**Key Fields**:
- `integration_id`: Parent integration reference
- `operation`: Specific sync operation (e.g., "sync_invoices")
- `status`: Operation execution status
- **Record Counts**: Detailed processing statistics
- **Timing**: Start, completion, and duration tracking
- **Audit Fields**: Who triggered and from where

### IntegrationProviders Table
**Reference Entity**: Catalog of available third-party providers

**Schema**:
```sql
CREATE TABLE integration_providers (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL,
  features JSON,
  oauth_supported BOOLEAN DEFAULT FALSE,
  webhook_supported BOOLEAN DEFAULT FALSE,
  api_version VARCHAR(20),
  documentation_url VARCHAR(500),
  icon_url VARCHAR(500),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_category_active (category, is_active),
  INDEX idx_active (is_active)
);
```

**Key Fields**:
- `id`: Provider identifier (e.g., "quickbooks")
- `name`: Human-readable provider name
- `category`: Provider category (Accounting, Payments, etc.)
- `features`: Array of supported features (JSON)
- **Capability Flags**: OAuth, webhooks support
- **Documentation**: Help and setup resources

### IntegrationHealth Table
**Monitoring Entity**: Health metrics and performance tracking

**Schema**:
```sql
CREATE TABLE integration_health (
  id VARCHAR(255) PRIMARY KEY,
  integration_id VARCHAR(255) NOT NULL,
  check_date DATE NOT NULL,
  sync_success_count INTEGER DEFAULT 0,
  sync_failure_count INTEGER DEFAULT 0,
  sync_success_rate DECIMAL(5,2) DEFAULT 0.00,
  average_sync_duration INTEGER DEFAULT 0,
  last_sync_status ENUM('Success', 'Failed', 'Partial'),
  error_categories JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (integration_id) REFERENCES integrations(id) ON DELETE CASCADE,
  UNIQUE KEY unique_integration_date (integration_id, check_date),
  INDEX idx_integration_date (integration_id, check_date),
  INDEX idx_success_rate (sync_success_rate)
);
```

**Key Fields**:
- `integration_id`: Integration health monitoring
- `check_date`: Daily health snapshot date
- **Success Metrics**: Sync performance statistics
- **Error Analysis**: Categorized failure tracking
- **Performance**: Duration and reliability metrics

### IntegrationWebhooks Table
**Configuration Entity**: Webhook endpoint management

**Schema**:
```sql
CREATE TABLE integration_webhooks (
  id VARCHAR(255) PRIMARY KEY,
  integration_id VARCHAR(255) NOT NULL,
  webhook_url VARCHAR(500) NOT NULL,
  secret_encrypted VARCHAR(255) NOT NULL,
  events JSON,
  is_active BOOLEAN DEFAULT TRUE,
  last_delivery_at TIMESTAMP NULL,
  delivery_success_count INTEGER DEFAULT 0,
  delivery_failure_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (integration_id) REFERENCES integrations(id) ON DELETE CASCADE,
  INDEX idx_integration_active (integration_id, is_active),
  INDEX idx_last_delivery (last_delivery_at)
);
```

**Key Fields**:
- `integration_id`: Associated integration
- `webhook_url`: Endpoint for real-time updates
- `secret_encrypted`: HMAC verification secret
- `events`: Subscribed event types (JSON array)
- **Delivery Tracking**: Success/failure statistics

## Related Tables (Referenced)

### Companies Table
**Multi-tenant Entity**: Organization isolation

**Relevant Fields**:
- `id`: Primary key for tenant scoping
- `name`: Company name for display
- `subscription_tier`: Feature access control
- `timezone`: Default timezone for scheduling

### Users Table
**Authentication Entity**: User tracking for audit trails

**Relevant Fields**:
- `id`: Primary key for user identification
- `name`: Display name for audit logs
- `email`: Contact information
- `company_id`: Associated organization

## Database Relationships

### Entity Relationship Diagram
```
Companies (1) ─── (M) Integrations
    │                    │
    ├── (M) Users       ├── (M) IntegrationSyncLogs
    │          │        │
    │          └── (M) IntegrationHealth
    │                   │
    └── (M) IntegrationProviders
                    │
                    └── (M) IntegrationWebhooks
```

### Foreign Key Relationships
1. **Integrations → Companies**: `company_id` (required)
2. **Integrations → Users**: `created_by` (optional)
3. **IntegrationSyncLogs → Integrations**: `integration_id` (required, cascade delete)
4. **IntegrationSyncLogs → Users**: `triggered_by` (optional)
5. **IntegrationHealth → Integrations**: `integration_id` (required, cascade delete)
6. **IntegrationWebhooks → Integrations**: `integration_id` (required, cascade delete)

## Data Access Patterns

### Integration Management Queries

#### Get Company Integrations
```sql
SELECT
  i.*,
  ih.sync_success_rate,
  ih.last_sync_status,
  COUNT(isl.id) as recent_syncs
FROM integrations i
LEFT JOIN integration_health ih ON i.id = ih.integration_id
  AND ih.check_date = CURDATE()
LEFT JOIN integration_sync_logs isl ON i.id = isl.integration_id
  AND isl.started_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
WHERE i.company_id = ?
  AND i.status != 'Deleted'
GROUP BY i.id, ih.sync_success_rate, ih.last_sync_status
ORDER BY i.created_at DESC;
```

#### Insert New Integration
```sql
INSERT INTO integrations
  (id, company_id, provider_id, provider_name, status, connection_config, created_by)
VALUES (?, ?, ?, ?, 'Connecting', ?, ?);
```

#### Update Integration Status
```sql
UPDATE integrations
SET status = ?, last_sync_at = ?, updated_at = NOW()
WHERE id = ? AND company_id = ?;
```

### Synchronization Logging Queries

#### Log Sync Operation Start
```sql
INSERT INTO integration_sync_logs
  (id, integration_id, operation, status, triggered_by, ip_address, user_agent)
VALUES (?, ?, ?, 'Started', ?, ?, ?);
```

#### Update Sync Operation Progress
```sql
UPDATE integration_sync_logs
SET status = ?, records_processed = ?, records_failed = ?,
    records_created = ?, records_updated = ?, records_deleted = ?,
    completed_at = ?, duration_seconds = TIMESTAMPDIFF(SECOND, started_at, NOW())
WHERE id = ?;
```

#### Get Recent Sync Logs
```sql
SELECT * FROM integration_sync_logs
WHERE integration_id = ?
ORDER BY started_at DESC
LIMIT 50;
```

### Provider Catalog Queries

#### Get Active Providers
```sql
SELECT * FROM integration_providers
WHERE is_active = TRUE
ORDER BY category, name;
```

#### Get Providers by Category
```sql
SELECT * FROM integration_providers
WHERE category = ? AND is_active = TRUE
ORDER BY name;
```

### Health Monitoring Queries

#### Calculate Daily Health Metrics
```sql
INSERT INTO integration_health
  (id, integration_id, check_date, sync_success_count, sync_failure_count,
   sync_success_rate, average_sync_duration, last_sync_status)
SELECT
  UUID(),
  i.id,
  CURDATE(),
  COALESCE(SUM(CASE WHEN isl.status = 'Completed' THEN 1 ELSE 0 END), 0),
  COALESCE(SUM(CASE WHEN isl.status = 'Failed' THEN 1 ELSE 0 END), 0),
  CASE
    WHEN COUNT(isl.id) > 0
    THEN (SUM(CASE WHEN isl.status = 'Completed' THEN 1 ELSE 0 END) / COUNT(isl.id)) * 100
    ELSE 0
  END,
  COALESCE(AVG(isl.duration_seconds), 0),
  (
    SELECT status
    FROM integration_sync_logs
    WHERE integration_id = i.id
    ORDER BY started_at DESC
    LIMIT 1
  )
FROM integrations i
LEFT JOIN integration_sync_logs isl ON i.id = isl.integration_id
  AND DATE(isl.started_at) = CURDATE()
WHERE i.company_id = ?
GROUP BY i.id;
```

#### Get Integration Health Summary
```sql
SELECT
  i.id,
  i.name,
  ih.sync_success_rate,
  ih.last_sync_status,
  ih.average_sync_duration,
  COUNT(isl.id) as today_syncs
FROM integrations i
LEFT JOIN integration_health ih ON i.id = ih.integration_id
  AND ih.check_date = CURDATE()
LEFT JOIN integration_sync_logs isl ON i.id = isl.integration_id
  AND DATE(isl.started_at) = CURDATE()
WHERE i.company_id = ?
GROUP BY i.id, i.name, ih.sync_success_rate, ih.last_sync_status, ih.average_sync_duration;
```

### Webhook Management Queries

#### Register Webhook
```sql
INSERT INTO integration_webhooks
  (id, integration_id, webhook_url, secret_encrypted, events)
VALUES (?, ?, ?, ?, ?);
```

#### Update Webhook Delivery Status
```sql
UPDATE integration_webhooks
SET last_delivery_at = NOW(),
    delivery_success_count = delivery_success_count + 1
WHERE id = ?;
```

## Performance Optimizations

### Indexing Strategy
- **Composite Indexes**: `(company_id, status)` for filtered queries
- **Date Indexes**: `(last_sync_at)`, `(started_at)` for time-based queries
- **Foreign Key Indexes**: Automatic on all FK columns
- **Unique Constraints**: Prevent duplicate integrations per company/provider
- **Partial Indexes**: `(is_active = TRUE)` for active records only

### Query Optimization
- **Materialized Views**: Pre-calculated health metrics
- **Partitioning**: Monthly partitions on sync logs by date
- **Archiving**: Automatic archiving of old sync logs
- **Caching**: Redis caching for provider catalog

### Data Lifecycle
- **Active Data**: Current integrations and recent logs
- **Archive Data**: Old sync logs moved to archive tables
- **Cleanup**: Automatic deletion of old health records
- **Retention**: Configurable retention policies per data type

## Data Integrity Constraints

### Business Rules
1. **Single Provider per Company**: One integration per provider per company
2. **Status Consistency**: Valid status transitions only
3. **Token Security**: Encrypted storage of OAuth tokens
4. **Audit Completeness**: All operations must be logged
5. **Health Accuracy**: Daily health metrics must be calculated

### Database Constraints
- **NOT NULL**: Required fields enforced at database level
- **Foreign Keys**: Referential integrity maintained
- **Check Constraints**: Status enum and percentage validations
- **Unique Keys**: Prevent duplicate relationships
- **Triggers**: Automatic calculations and validations

## Migration Strategy

### Schema Evolution
```sql
-- Add health monitoring
CREATE TABLE integration_health (
  -- ... health table schema
);

-- Add webhook support
CREATE TABLE integration_webhooks (
  -- ... webhook table schema
);

-- Extend sync logging
ALTER TABLE integration_sync_logs
ADD COLUMN records_created INTEGER DEFAULT 0,
ADD COLUMN records_updated INTEGER DEFAULT 0,
ADD COLUMN records_deleted INTEGER DEFAULT 0;
```

### Data Migration Scripts
- **Health Backfill**: Calculate historical health metrics
- **Webhook Migration**: Migrate existing webhook configurations
- **Log Enhancement**: Populate new sync log fields from existing data
- **Token Encryption**: Encrypt existing plaintext tokens

## Security Considerations

### Data Protection
- **Token Encryption**: AES-256 encryption for OAuth tokens
- **Secret Management**: Secure storage of webhook secrets
- **Access Logging**: Comprehensive audit trails
- **Data Masking**: Sensitive data masking in logs

### Privacy Compliance
- **Data Minimization**: Only necessary integration data stored
- **Consent Tracking**: User consent for data sharing
- **Deletion Rights**: Complete data deletion capabilities
- **Audit Trails**: GDPR-compliant access logging

### Access Control
- **Row Level Security**: Company-based data isolation
- **Permission Checks**: Database-level access control
- **API Key Security**: Secure credential management
- **Webhook Verification**: HMAC signature validation

## Monitoring and Alerting

### Key Performance Metrics
- **Sync Success Rate**: Integration reliability tracking
- **Connection Uptime**: Integration availability monitoring
- **API Response Times**: Endpoint performance monitoring
- **Error Rates**: Failure rate analysis by provider

### Alert Conditions
- **Sync Failures**: High failure rate alerts
- **Connection Issues**: Integration disconnection alerts
- **Performance Degradation**: Slow sync operation alerts
- **Security Events**: Unauthorized access attempts

### Business Metrics
- **Integration Usage**: Popular provider analytics
- **Data Volume**: Synchronized record volume tracking
- **User Adoption**: Integration adoption rates
- **ROI Tracking**: Integration value measurement

## Future Enhancements

### Advanced Features
- **Machine Learning**: Predictive failure detection
- **Real-time Sync**: WebSocket-based live updates
- **Advanced Mapping**: Custom field mapping capabilities
- **Multi-tenant Sync**: Cross-company data synchronization
- **Integration Marketplace**: Third-party integration ecosystem

### Scalability Improvements
- **Event Streaming**: Real-time event processing
- **Distributed Processing**: Multi-region sync operations
- **Auto-scaling**: Dynamic resource allocation
- **Queue Management**: Advanced job queue systems

### Analytics Enhancements
- **Usage Analytics**: Detailed integration usage patterns
- **Performance Dashboards**: Real-time monitoring interfaces
- **Predictive Maintenance**: ML-based failure prediction
- **Cost Optimization**: Resource usage optimization
