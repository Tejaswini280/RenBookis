# Database Map - AccountingSync Page

## Overview
The AccountingSync page enables synchronization between RenBooks and external accounting providers. While the component itself doesn't directly query the database, the API endpoints it calls interact with multiple database tables related to financial data, sync operations, and audit trails.

## Database Tables Involved

### Core Financial Tables

#### invoices
**Purpose**: Store invoice data for synchronization
**Key Fields**:
- `id` (Primary Key)
- `clientId` (Foreign Key to clients)
- `amount`, `status`, `dueDate`
- `externalId` (Accounting provider's reference ID)
- `lastSyncedAt` (Timestamp of last sync operation)
- `syncStatus` ('pending', 'synced', 'failed')

**Relationships**:
- Many-to-one: `clientId` → `clients.id`
- One-to-many: invoices → `sync_logs` (via entityId)

**Sync Relevance**:
- **Push Operations**: Invoices with `syncStatus = 'pending'` are pushed
- **Status Updates**: `lastSyncedAt` and `externalId` updated on successful push
- **Error Tracking**: `syncStatus` set to 'failed' on push errors

#### payments
**Purpose**: Store payment transaction data
**Key Fields**:
- `id` (Primary Key)
- `invoiceId` (Foreign Key to invoices, nullable)
- `amount`, `date`, `method`
- `externalId` (Accounting provider's reference ID)
- `lastSyncedAt` (Timestamp of last sync operation)
- `syncStatus` ('pending', 'synced', 'failed')

**Relationships**:
- Many-to-one: `invoiceId` → `invoices.id` (optional)
- One-to-many: payments → `sync_logs` (via entityId)

**Sync Relevance**:
- **Pull Operations**: New payments pulled from accounting provider
- **Matching**: Payments matched to invoices where possible
- **Deduplication**: Prevent duplicate payment imports

#### clients
**Purpose**: Store client information for invoice relationships
**Key Fields**:
- `id` (Primary Key)
- `name`, `email`, `externalId`
- `lastSyncedAt`, `syncStatus`

**Sync Relevance**:
- **Reference Data**: Client mappings maintained for invoice sync
- **External IDs**: Accounting provider client references stored

### Sync Management Tables

#### sync_logs
**Purpose**: Audit trail for all synchronization operations
**Key Fields**:
- `id` (Primary Key)
- `operation` ('push_invoices', 'pull_payments')
- `provider` ('xero', etc.)
- `entityType` ('invoice', 'payment')
- `entityId` (Foreign Key to relevant table)
- `status` ('success', 'failed', 'partial')
- `recordsProcessed`, `recordsFailed`
- `startedAt`, `completedAt`
- `errorMessage` (nullable)

**Relationships**:
- Polymorphic: `entityId` references different tables based on `entityType`

**Sync Relevance**:
- **Operation Tracking**: Every push/pull creates log entries
- **Success Metrics**: Track sync success rates and performance
- **Troubleshooting**: Error details stored for debugging
- **Audit Trail**: Complete history of sync operations

#### sync_providers
**Purpose**: Configuration for different accounting providers
**Key Fields**:
- `id` (Primary Key)
- `name` ('xero', 'quickbooks', etc.)
- `config` (JSON configuration data)
- `isActive` (boolean)
- `lastUsedAt` (timestamp)

**Relationships**:
- One-to-many: providers → `sync_logs`

**Sync Relevance**:
- **Provider Management**: Enable/disable providers
- **Configuration**: API keys, endpoints stored securely
- **Provider Switching**: Support multiple accounting providers

## Sync Operation Queries

### Push Invoices Process
```sql
-- Find pending invoices to push
SELECT * FROM invoices
WHERE syncStatus = 'pending'
ORDER BY createdAt ASC
LIMIT 100;

-- Update sync status during processing
UPDATE invoices
SET syncStatus = 'syncing', lastSyncedAt = NOW()
WHERE id IN (...);

-- Mark as synced on success
UPDATE invoices
SET syncStatus = 'synced', externalId = ?, lastSyncedAt = NOW()
WHERE id = ?;
```

### Pull Payments Process
```sql
-- Insert new payments from provider
INSERT INTO payments (amount, date, externalId, syncStatus, lastSyncedAt)
VALUES (?, ?, ?, 'synced', NOW());

-- Attempt to match payments to invoices
UPDATE payments p
JOIN invoices i ON p.amount = i.amount AND DATE(p.date) = DATE(i.dueDate)
SET p.invoiceId = i.id
WHERE p.invoiceId IS NULL AND i.status = 'sent';
```

### Sync Logging
```sql
-- Log sync operation start
INSERT INTO sync_logs (operation, provider, startedAt, status)
VALUES (?, ?, NOW(), 'in_progress');

-- Update with results
UPDATE sync_logs
SET status = ?, recordsProcessed = ?, recordsFailed = ?, completedAt = NOW(), errorMessage = ?
WHERE id = ?;
```

## Data Consistency & Integrity

### Transaction Management
- **Atomic Operations**: Sync operations should be transactional
- **Rollback Support**: Failed syncs should rollback partial changes
- **Locking Strategy**: Prevent concurrent syncs of same data

### Conflict Resolution
- **Duplicate Prevention**: Check for existing `externalId` before insert
- **Update vs Insert**: Determine if pulled data is new or update
- **Version Conflicts**: Handle concurrent modifications

### Data Validation
- **Business Rules**: Validate amounts, dates, and relationships
- **Provider Constraints**: Respect accounting provider data rules
- **Data Type Consistency**: Ensure proper data types and formats

## Performance Considerations

### Query Optimization
1. **Indexes Needed**:
   - `invoices(syncStatus, createdAt)`
   - `payments(externalId)` - unique index
   - `sync_logs(operation, startedAt)`
   - `sync_logs(provider, status)`

2. **Batch Processing**:
   - Process sync operations in batches
   - Limit batch sizes to prevent timeouts
   - Implement pagination for large datasets

3. **Caching Strategy**:
   - Cache provider configurations
   - Cache frequently accessed client mappings
   - Cache sync status summaries

### Scalability Challenges
1. **Large Invoice Volumes**: Handle thousands of invoices efficiently
2. **High-Frequency Syncs**: Support automated sync schedules
3. **Multi-tenant Data**: Ensure tenant isolation in shared databases

## Security & Compliance

### Data Protection
- **Encryption**: Financial data encrypted at rest and in transit
- **Access Control**: Row-level security for multi-tenant data
- **Audit Logging**: All sync operations logged with user context

### Financial Compliance
- **SOX Compliance**: Financial data handling procedures
- **Data Retention**: Financial records retention policies
- **Change Tracking**: Complete audit trail for financial modifications

### Provider Security
- **API Key Management**: Secure storage of provider credentials
- **Token Rotation**: Regular refresh of authentication tokens
- **Rate Limiting**: Respect provider API limits and handle throttling

## Backup & Recovery

### Critical Data
- **Financial Records**: Invoices and payments are critical business data
- **Sync State**: Track what has been synced to prevent data loss
- **Audit Logs**: Sync operation logs required for compliance

### Recovery Scenarios
- **Failed Sync Recovery**: Ability to retry failed operations
- **Data Reconciliation**: Compare local vs provider data
- **Rollback Procedures**: Undo incorrect sync operations

## Monitoring & Alerting

### Key Metrics
- **Sync Success Rate**: Percentage of successful operations
- **Data Discrepancies**: Differences between local and provider data
- **Performance**: Average sync duration and throughput
- **Error Rates**: Frequency of sync failures by type

### Alert Conditions
- **Sync Failures**: Alert on consecutive sync failures
- **Data Discrepancies**: Alert on significant data differences
- **Performance Degradation**: Alert on slow sync operations
- **Provider Issues**: Alert on provider API errors

## Testing Data Setup

### Test Data Requirements
- **Sample Invoices**: Various statuses and sync states
- **Sample Payments**: Matched and unmatched payments
- **Provider Configurations**: Test and production provider setups
- **Error Scenarios**: Simulate various failure conditions

### Test Scenarios
- **Clean Sync**: All data syncs successfully
- **Partial Failures**: Some records fail to sync
- **Network Issues**: Connection failures during sync
- **Data Conflicts**: Duplicate or conflicting data
- **Large Datasets**: Performance with thousands of records

## Future Enhancements

### Advanced Features
- **Real-time Sync**: WebSocket-based real-time synchronization
- **Bi-directional Sync**: Handle updates from both systems
- **Smart Matching**: AI-powered invoice-payment matching
- **Automated Reconciliation**: Automatic discrepancy resolution

### Scalability Improvements
- **Event-Driven Sync**: Event-based sync triggers
- **Microservices**: Separate sync service for better scalability
- **Queue-Based Processing**: Async processing for large syncs

### Integration Expansions
- **Multi-Provider Support**: Support additional accounting providers
- **Custom Mappings**: Configurable field mappings
- **Webhook Integration**: Real-time provider notifications
