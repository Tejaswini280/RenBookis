# Bank Feeds - RBAC Matrix

## Overview
The Bank Feeds feature requires granular access control for financial data management, reconciliation operations, and rule configuration across different user roles.

## User Roles & Permissions

### 1. SuperAdmin
**Description**: Full system access with all permissions
**Scope**: All companies and data

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:transactions:read` | Bank Transactions | View all transactions | ✅ Full | All companies |
| `bank:transactions:import` | Bank Transactions | Upload CSV files | ✅ Full | Bulk import capability |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ✅ Full | All formats |
| `bank:reconcile:match` | Reconciliation | Match transactions to expenses | ✅ Full | All transaction types |
| `bank:reconcile:unmatch` | Reconciliation | Remove transaction matches | ✅ Full | All matches |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation operations | ✅ Full | Mass operations |
| `bank:rules:read` | Bank Rules | View matching rules | ✅ Full | All rules |
| `bank:rules:create` | Bank Rules | Create new rules | ✅ Full | Rule management |
| `bank:rules:update` | Bank Rules | Modify existing rules | ✅ Full | Rule editing |
| `bank:rules:delete` | Bank Rules | Delete rules | ✅ Full | Rule removal |
| `bank:rules:activate` | Bank Rules | Enable/disable rules | ✅ Full | Rule lifecycle |
| `bank:reports:read` | Bank Reports | Access reconciliation reports | ✅ Full | All analytics |
| `bank:settings:update` | Bank Settings | Configure bank feed settings | ✅ Full | System configuration |

### 2. CompanyAdmin
**Description**: Administrative access within their company
**Scope**: Own company data only

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:transactions:read` | Bank Transactions | View company transactions | ✅ Full | Own company only |
| `bank:transactions:import` | Bank Transactions | Upload CSV files | ✅ Full | Company data |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ✅ Full | Company scope |
| `bank:reconcile:match` | Reconciliation | Match transactions to expenses | ✅ Full | Own transactions |
| `bank:reconcile:unmatch` | Reconciliation | Remove transaction matches | ✅ Full | Own matches |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation operations | ✅ Full | Company scope |
| `bank:rules:read` | Bank Rules | View matching rules | ✅ Full | Company rules |
| `bank:rules:create` | Bank Rules | Create new rules | ✅ Full | Rule management |
| `bank:rules:update` | Bank Rules | Modify existing rules | ✅ Full | Rule editing |
| `bank:rules:delete` | Bank Rules | Delete rules | ✅ Full | Rule removal |
| `bank:rules:activate` | Bank Rules | Enable/disable rules | ✅ Full | Rule lifecycle |
| `bank:reports:read` | Bank Reports | Access reconciliation reports | ✅ Full | Company analytics |
| `bank:settings:update` | Bank Settings | Configure bank feed settings | ❌ Denied | No system config |

### 3. FinanceManager
**Description**: Financial operations management
**Scope**: Financial data within company

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:transactions:read` | Bank Transactions | View transactions | ✅ Full | All company transactions |
| `bank:transactions:import` | Bank Transactions | Upload CSV files | ✅ Full | Import capability |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ✅ Full | Export for analysis |
| `bank:reconcile:match` | Reconciliation | Match transactions to expenses | ✅ Full | Full reconciliation rights |
| `bank:reconcile:unmatch` | Reconciliation | Remove transaction matches | ✅ Full | Can correct mistakes |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation operations | ✅ Full | Efficiency operations |
| `bank:rules:read` | Bank Rules | View matching rules | ✅ Read-Only | Can see rules |
| `bank:rules:create` | Bank Rules | Create new rules | ❌ Denied | No rule creation |
| `bank:rules:update` | Bank Rules | Modify existing rules | ❌ Denied | No rule editing |
| `bank:rules:delete` | Bank Rules | Delete rules | ❌ Denied | No rule deletion |
| `bank:rules:activate` | Bank Rules | Enable/disable rules | ❌ Denied | No rule management |
| `bank:reports:read` | Bank Reports | Access reconciliation reports | ✅ Full | Financial reporting |
| `bank:settings:update` | Bank Settings | Configure bank feed settings | ❌ Denied | No settings access |

### 4. Accountant
**Description**: Day-to-day accounting operations
**Scope**: Transaction processing and basic reconciliation

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:transactions:read` | Bank Transactions | View transactions | ✅ Full | Can see all transactions |
| `bank:transactions:import` | Bank Transactions | Upload CSV files | ✅ Full | Can import statements |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ✅ Read-Only | Export for records |
| `bank:reconcile:match` | Reconciliation | Match transactions to expenses | ✅ Full | Core reconciliation task |
| `bank:reconcile:unmatch` | Reconciliation | Remove transaction matches | ✅ Limited | Can fix own matches |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation operations | ❌ Denied | No bulk operations |
| `bank:rules:read` | Bank Rules | View matching rules | ✅ Read-Only | Can see automation rules |
| `bank:rules:create` | Bank Rules | Create new rules | ❌ Denied | No rule creation |
| `bank:rules:update` | Bank Rules | Modify existing rules | ❌ Denied | No rule editing |
| `bank:rules:delete` | Bank Rules | Delete rules | ❌ Denied | No rule deletion |
| `bank:rules:activate` | Bank Rules | Enable/disable rules | ❌ Denied | No rule management |
| `bank:reports:read` | Bank Reports | Access reconciliation reports | ✅ Read-Only | View reports only |
| `bank:settings:update` | Bank Settings | Configure bank feed settings | ❌ Denied | No settings access |

### 5. Bookkeeper
**Description**: Basic transaction entry and matching
**Scope**: Limited reconciliation capabilities

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:transactions:read` | Bank Transactions | View transactions | ✅ Read-Only | View only access |
| `bank:transactions:import` | Bank Transactions | Upload CSV files | ❌ Denied | No import rights |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ❌ Denied | No export rights |
| `bank:reconcile:match` | Reconciliation | Match transactions to expenses | ✅ Limited | Can match assigned transactions |
| `bank:reconcile:unmatch` | Reconciliation | Remove transaction matches | ❌ Denied | Cannot unmatch |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation operations | ❌ Denied | No bulk operations |
| `bank:rules:read` | Bank Rules | View matching rules | ✅ Read-Only | Can see rules |
| `bank:rules:create` | Bank Rules | Create new rules | ❌ Denied | No rule creation |
| `bank:rules:update` | Bank Rules | Modify existing rules | ❌ Denied | No rule editing |
| `bank:rules:delete` | Bank Rules | Delete rules | ❌ Denied | No rule deletion |
| `bank:rules:activate` | Bank Rules | Enable/disable rules | ❌ Denied | No rule management |
| `bank:reports:read` | Bank Reports | Access reconciliation reports | ❌ Denied | No report access |
| `bank:settings:update` | Bank Settings | Configure bank feed settings | ❌ Denied | No settings access |

### 6. Employee (Basic)
**Description**: Limited access to personal financial data
**Scope**: Own expense-related transactions only

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:transactions:read` | Bank Transactions | View transactions | ❌ Denied | No bank data access |
| `bank:transactions:import` | Bank Transactions | Upload CSV files | ❌ Denied | No import rights |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ❌ Denied | No export rights |
| `bank:reconcile:match` | Reconciliation | Match transactions to expenses | ❌ Denied | No reconciliation rights |
| `bank:reconcile:unmatch` | Reconciliation | Remove transaction matches | ❌ Denied | No reconciliation rights |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation operations | ❌ Denied | No bulk operations |
| `bank:rules:read` | Bank Rules | View matching rules | ❌ Denied | No rule access |
| `bank:rules:create` | Bank Rules | Create new rules | ❌ Denied | No rule creation |
| `bank:rules:update` | Bank Rules | Modify existing rules | ❌ Denied | No rule editing |
| `bank:rules:delete` | Bank Rules | Delete rules | ❌ Denied | No rule deletion |
| `bank:rules:activate` | Bank Rules | Enable/disable rules | ❌ Denied | No rule management |
| `bank:reports:read` | Bank Reports | Access reconciliation reports | ❌ Denied | No report access |
| `bank:settings:update` | Bank Settings | Configure bank feed settings | ❌ Denied | No settings access |

## Permission Groups & Inheritance

### Permission Categories

#### Transaction Management (`bank:transactions:*`)
- **Read**: View transaction data
- **Import**: Upload CSV files
- **Export**: Download transaction data

#### Reconciliation Operations (`bank:reconcile:*`)
- **Match**: Link transactions to expenses
- **Unmatch**: Remove transaction links
- **Bulk**: Mass reconciliation operations

#### Rule Management (`bank:rules:*`)
- **Read**: View automation rules
- **Create**: Add new rules
- **Update**: Modify existing rules
- **Delete**: Remove rules
- **Activate**: Enable/disable rules

#### Reporting (`bank:reports:*`)
- **Read**: Access reconciliation analytics

#### Settings (`bank:settings:*`)
- **Update**: Modify system configuration

### Role Hierarchy
```
SuperAdmin (All Permissions)
├── CompanyAdmin (Company-scoped admin)
│   ├── FinanceManager (Financial operations)
│   │   ├── Accountant (Accounting operations)
│   │   │   └── Bookkeeper (Basic reconciliation)
│   │   └── Employee (Limited access)
```

## Access Control Implementation

### Frontend Guards
```typescript
// Permission checks in React components
const canImport = useRBAC('bank:transactions:import');
const canMatch = useRBAC('bank:reconcile:match');
const canManageRules = useRBAC('bank:rules:create');

// Conditional rendering
{canImport && <Button>Upload CSV</Button>}
{canMatch && <Button onClick={match}>Match</Button>}
{canManageRules && <RuleManagementComponent />}
```

### API Authorization
```typescript
// Backend permission validation
const permissions = {
  'GET /bank/transactions': 'bank:transactions:read',
  'POST /bank/import': 'bank:transactions:import',
  'POST /reconcile/match': 'bank:reconcile:match',
  'GET /bank/rules': 'bank:rules:read',
  'POST /bank/rules': 'bank:rules:create'
};

// Middleware checks
app.use('/bank/*', requirePermission);
```

### Data Scoping
- **SuperAdmin**: No restrictions (cross-company access)
- **Company Users**: Automatic `company_id` filtering
- **Row-Level Security**: Database-level tenant isolation

## Security Considerations

### Data Protection
- **Financial Data**: Sensitive information access control
- **Audit Logging**: All reconciliation actions logged
- **Data Encryption**: Bank data encrypted at rest/transit

### Access Monitoring
- **Permission Changes**: Log role/permission modifications
- **Suspicious Activity**: Alert on unusual access patterns
- **Compliance**: SOX, GDPR compliance for financial data

### Least Privilege Principle
- **Minimal Access**: Users get minimum required permissions
- **Role Separation**: Different roles for different functions
- **Regular Review**: Periodic permission audits

## UI Adaptation by Role

### SuperAdmin Interface
- Full feature access
- Cross-company data views
- System configuration options
- Advanced reporting tools

### CompanyAdmin Interface
- Company-scoped data only
- Rule management capabilities
- Team oversight features
- Administrative controls

### FinanceManager Interface
- Transaction reconciliation tools
- Bulk operation capabilities
- Financial reporting access
- Import/export functionality

### Accountant Interface
- Transaction matching interface
- Import capabilities
- Limited bulk operations
- Read-only rule visibility

### Bookkeeper Interface
- Basic matching interface
- Assigned transaction access
- No import/export rights
- Read-only permissions

### Employee Interface
- No bank feed access
- Personal expense interface only
- Limited financial visibility

## Audit & Compliance

### Audit Trail Requirements
- **Access Logging**: Who accessed what data when
- **Change Tracking**: All reconciliation modifications
- **Permission Changes**: Role and permission modifications
- **Data Exports**: Track data extraction activities

### Compliance Standards
- **SOX**: Financial control requirements
- **GDPR**: Data protection and privacy
- **PCI DSS**: Payment data security (if applicable)
- **Industry Regulations**: Financial service compliance

### Monitoring & Alerting
- **Permission Violations**: Alert on unauthorized access attempts
- **Data Anomalies**: Unusual transaction patterns
- **Compliance Breaches**: Automated compliance monitoring
- **Audit Failures**: Missing audit trail alerts
