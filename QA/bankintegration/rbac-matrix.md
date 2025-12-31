# Bank Integration - RBAC Matrix

## Overview
The Bank Integration feature handles sensitive financial data requiring comprehensive access controls across multiple user roles with granular permissions for different aspects of bank account management and transaction reconciliation.

## User Roles & Permissions

### 1. SuperAdmin
**Description**: Complete system access with all financial operations permissions
**Scope**: All companies and financial data

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:accounts:read` | Bank Accounts | View all accounts | ✅ Full | Cross-company access |
| `bank:accounts:create` | Bank Accounts | Create new accounts | ✅ Full | Any company |
| `bank:accounts:update` | Bank Accounts | Modify account details | ✅ Full | Any account |
| `bank:accounts:delete` | Bank Accounts | Delete accounts | ✅ Full | Any account |
| `bank:transactions:read` | Bank Transactions | View all transactions | ✅ Full | All transaction data |
| `bank:transactions:import` | Bank Transactions | Import CSV files | ✅ Full | Bulk import capability |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ✅ Full | All formats |
| `bank:transactions:delete` | Bank Transactions | Delete transactions | ✅ Full | Data cleanup |
| `bank:reconcile:match` | Reconciliation | Manual matching | ✅ Full | All transactions |
| `bank:reconcile:unmatch` | Reconciliation | Remove matches | ✅ Full | All matches |
| `bank:reconcile:auto` | Reconciliation | Auto-matching operations | ✅ Full | Full automation |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation | ✅ Full | Mass operations |
| `bank:rules:read` | Auto-match Rules | View rules | ✅ Full | All rules |
| `bank:rules:create` | Auto-match Rules | Create rules | ✅ Full | Rule management |
| `bank:rules:update` | Auto-match Rules | Modify rules | ✅ Full | Rule editing |
| `bank:rules:delete` | Auto-match Rules | Delete rules | ✅ Full | Rule removal |
| `bank:rules:activate` | Auto-match Rules | Enable/disable rules | ✅ Full | Rule lifecycle |
| `bank:reports:read` | Bank Reports | Access reports | ✅ Full | All analytics |
| `bank:settings:update` | Bank Settings | Configure settings | ✅ Full | System configuration |
| `bank:sync:manual` | Bank Sync | Manual synchronization | ✅ Full | Force sync operations |

### 2. CompanyAdmin
**Description**: Administrative access within their company for financial operations
**Scope**: Own company financial data only

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:accounts:read` | Bank Accounts | View company accounts | ✅ Full | Own company only |
| `bank:accounts:create` | Bank Accounts | Create new accounts | ✅ Full | Company accounts |
| `bank:accounts:update` | Bank Accounts | Modify account details | ✅ Full | Own accounts |
| `bank:accounts:delete` | Bank Accounts | Delete accounts | ❌ Denied | No deletion rights |
| `bank:transactions:read` | Bank Transactions | View transactions | ✅ Full | Company transactions |
| `bank:transactions:import` | Bank Transactions | Import CSV files | ✅ Full | Bulk import |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ✅ Full | Company data |
| `bank:transactions:delete` | Bank Transactions | Delete transactions | ❌ Denied | No deletion rights |
| `bank:reconcile:match` | Reconciliation | Manual matching | ✅ Full | Company transactions |
| `bank:reconcile:unmatch` | Reconciliation | Remove matches | ✅ Full | Own matches |
| `bank:reconcile:auto` | Reconciliation | Auto-matching operations | ✅ Full | Full automation |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation | ✅ Full | Mass operations |
| `bank:rules:read` | Auto-match Rules | View rules | ✅ Full | Company rules |
| `bank:rules:create` | Auto-match Rules | Create rules | ✅ Full | Rule management |
| `bank:rules:update` | Auto-match Rules | Modify rules | ✅ Full | Rule editing |
| `bank:rules:delete` | Auto-match Rules | Delete rules | ❌ Denied | No deletion |
| `bank:rules:activate` | Auto-match Rules | Enable/disable rules | ✅ Full | Rule lifecycle |
| `bank:reports:read` | Bank Reports | Access reports | ✅ Full | Company analytics |
| `bank:settings:update` | Bank Settings | Configure settings | ✅ Limited | Company settings only |
| `bank:sync:manual` | Bank Sync | Manual synchronization | ✅ Full | Company accounts |

### 3. FinanceManager
**Description**: Senior financial operations management
**Scope**: Financial data management and oversight

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:accounts:read` | Bank Accounts | View accounts | ✅ Full | All company accounts |
| `bank:accounts:create` | Bank Accounts | Create new accounts | ✅ Limited | With approval required |
| `bank:accounts:update` | Bank Accounts | Modify account details | ✅ Limited | Basic details only |
| `bank:accounts:delete` | Bank Accounts | Delete accounts | ❌ Denied | No deletion rights |
| `bank:transactions:read` | Bank Transactions | View transactions | ✅ Full | All transactions |
| `bank:transactions:import` | Bank Transactions | Import CSV files | ✅ Full | Import capability |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ✅ Full | Export for analysis |
| `bank:transactions:delete` | Bank Transactions | Delete transactions | ❌ Denied | No deletion rights |
| `bank:reconcile:match` | Reconciliation | Manual matching | ✅ Full | Full reconciliation rights |
| `bank:reconcile:unmatch` | Reconciliation | Remove matches | ✅ Full | Can correct mistakes |
| `bank:reconcile:auto` | Reconciliation | Auto-matching operations | ✅ Full | Full automation access |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation | ✅ Full | Efficiency operations |
| `bank:rules:read` | Auto-match Rules | View rules | ✅ Full | Can see all rules |
| `bank:rules:create` | Auto-match Rules | Create rules | ✅ Limited | With approval |
| `bank:rules:update` | Auto-match Rules | Modify rules | ✅ Limited | Own rules only |
| `bank:rules:delete` | Auto-match Rules | Delete rules | ❌ Denied | No deletion |
| `bank:rules:activate` | Auto-match Rules | Enable/disable rules | ✅ Limited | Own rules |
| `bank:reports:read` | Bank Reports | Access reports | ✅ Full | Financial reporting |
| `bank:settings:update` | Bank Settings | Configure settings | ❌ Denied | No settings access |
| `bank:sync:manual` | Bank Sync | Manual synchronization | ✅ Limited | Read-only sync status |

### 4. Accountant
**Description**: Professional accounting operations and reconciliation
**Scope**: Transaction processing and reconciliation work

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:accounts:read` | Bank Accounts | View accounts | ✅ Full | Can see all accounts |
| `bank:accounts:create` | Bank Accounts | Create new accounts | ❌ Denied | No account creation |
| `bank:accounts:update` | Bank Accounts | Modify account details | ❌ Denied | Read-only access |
| `bank:accounts:delete` | Bank Accounts | Delete accounts | ❌ Denied | No deletion rights |
| `bank:transactions:read` | Bank Transactions | View transactions | ✅ Full | All transaction access |
| `bank:transactions:import` | Bank Transactions | Import CSV files | ✅ Full | Import statements |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ✅ Full | Export for records |
| `bank:transactions:delete` | Bank Transactions | Delete transactions | ❌ Denied | No deletion rights |
| `bank:reconcile:match` | Reconciliation | Manual matching | ✅ Full | Core accounting task |
| `bank:reconcile:unmatch` | Reconciliation | Remove matches | ✅ Limited | Can fix own matches |
| `bank:reconcile:auto` | Reconciliation | Auto-matching operations | ✅ Limited | Preview only |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation | ❌ Denied | No bulk operations |
| `bank:rules:read` | Auto-match Rules | View rules | ✅ Read-Only | Can see automation rules |
| `bank:rules:create` | Auto-match Rules | Create rules | ❌ Denied | No rule creation |
| `bank:rules:update` | Auto-match Rules | Modify rules | ❌ Denied | No rule editing |
| `bank:rules:delete` | Auto-match Rules | Delete rules | ❌ Denied | No deletion |
| `bank:rules:activate` | Auto-match Rules | Enable/disable rules | ❌ Denied | No rule management |
| `bank:reports:read` | Bank Reports | Access reports | ✅ Read-Only | View reports only |
| `bank:settings:update` | Bank Settings | Configure settings | ❌ Denied | No settings access |
| `bank:sync:manual` | Bank Sync | Manual synchronization | ❌ Denied | No sync controls |

### 5. Bookkeeper
**Description**: Basic transaction entry and reconciliation assistance
**Scope**: Limited reconciliation capabilities and data entry

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:accounts:read` | Bank Accounts | View accounts | ✅ Read-Only | View account list only |
| `bank:accounts:create` | Bank Accounts | Create new accounts | ❌ Denied | No account creation |
| `bank:accounts:update` | Bank Accounts | Modify account details | ❌ Denied | Read-only access |
| `bank:accounts:delete` | Bank Accounts | Delete accounts | ❌ Denied | No deletion rights |
| `bank:transactions:read` | Bank Transactions | View transactions | ✅ Read-Only | View assigned transactions |
| `bank:transactions:import` | Bank Transactions | Import CSV files | ❌ Denied | No import rights |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ❌ Denied | No export rights |
| `bank:transactions:delete` | Bank Transactions | Delete transactions | ❌ Denied | No deletion rights |
| `bank:reconcile:match` | Reconciliation | Manual matching | ✅ Limited | Assigned transactions only |
| `bank:reconcile:unmatch` | Reconciliation | Remove matches | ❌ Denied | Cannot unmatch |
| `bank:reconcile:auto` | Reconciliation | Auto-matching operations | ❌ Denied | No auto-match access |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation | ❌ Denied | No bulk operations |
| `bank:rules:read` | Auto-match Rules | View rules | ✅ Read-Only | Can see rules |
| `bank:rules:create` | Auto-match Rules | Create rules | ❌ Denied | No rule creation |
| `bank:rules:update` | Auto-match Rules | Modify rules | ❌ Denied | No rule editing |
| `bank:rules:delete` | Auto-match Rules | Delete rules | ❌ Denied | No deletion |
| `bank:rules:activate` | Auto-match Rules | Enable/disable rules | ❌ Denied | No rule management |
| `bank:reports:read` | Bank Reports | Access reports | ❌ Denied | No report access |
| `bank:settings:update` | Bank Settings | Configure settings | ❌ Denied | No settings access |
| `bank:sync:manual` | Bank Sync | Manual synchronization | ❌ Denied | No sync controls |

### 6. Employee (Basic)
**Description**: Limited access to personal expense-related financial data
**Scope**: Own expense data only, no bank integration access

| Permission | Resource | Operation | Access | Notes |
|------------|----------|-----------|--------|-------|
| `bank:accounts:read` | Bank Accounts | View accounts | ❌ Denied | No bank data access |
| `bank:accounts:create` | Bank Accounts | Create new accounts | ❌ Denied | No account creation |
| `bank:accounts:update` | Bank Accounts | Modify account details | ❌ Denied | No access |
| `bank:accounts:delete` | Bank Accounts | Delete accounts | ❌ Denied | No deletion rights |
| `bank:transactions:read` | Bank Transactions | View transactions | ❌ Denied | No transaction access |
| `bank:transactions:import` | Bank Transactions | Import CSV files | ❌ Denied | No import rights |
| `bank:transactions:export` | Bank Transactions | Export transaction data | ❌ Denied | No export rights |
| `bank:transactions:delete` | Bank Transactions | Delete transactions | ❌ Denied | No deletion rights |
| `bank:reconcile:match` | Reconciliation | Manual matching | ❌ Denied | No reconciliation rights |
| `bank:reconcile:unmatch` | Reconciliation | Remove matches | ❌ Denied | No access |
| `bank:reconcile:auto` | Reconciliation | Auto-matching operations | ❌ Denied | No access |
| `bank:reconcile:bulk` | Reconciliation | Bulk reconciliation | ❌ Denied | No access |
| `bank:rules:read` | Auto-match Rules | View rules | ❌ Denied | No rule access |
| `bank:rules:create` | Auto-match Rules | Create rules | ❌ Denied | No rule creation |
| `bank:rules:update` | Auto-match Rules | Modify rules | ❌ Denied | No rule editing |
| `bank:rules:delete` | Auto-match Rules | Delete rules | ❌ Denied | No deletion |
| `bank:rules:activate` | Auto-match Rules | Enable/disable rules | ❌ Denied | No rule management |
| `bank:reports:read` | Bank Reports | Access reports | ❌ Denied | No report access |
| `bank:settings:update` | Bank Settings | Configure settings | ❌ Denied | No settings access |
| `bank:sync:manual` | Bank Sync | Manual synchronization | ❌ Denied | No sync controls |

## Permission Groups & Inheritance

### Permission Categories

#### Account Management (`bank:accounts:*`)
- **Read**: View account information and balances
- **Create**: Set up new bank account connections
- **Update**: Modify account details and settings
- **Delete**: Remove account connections (admin only)

#### Transaction Management (`bank:transactions:*`)
- **Read**: View bank transaction data
- **Import**: Upload transaction data via CSV
- **Export**: Download transaction data
- **Delete**: Remove transaction records (admin only)

#### Reconciliation Operations (`bank:reconcile:*`)
- **Match**: Manually link transactions to expenses
- **Unmatch**: Remove transaction-expense links
- **Auto**: Run automated matching algorithms
- **Bulk**: Perform bulk reconciliation operations

#### Rule Management (`bank:rules:*`)
- **Read**: View automated matching rules
- **Create**: Define new matching rules
- **Update**: Modify existing rules
- **Delete**: Remove rules (admin only)
- **Activate**: Enable/disable rules

#### Reporting (`bank:reports:*`)
- **Read**: Access reconciliation reports and analytics

#### Settings (`bank:settings:*`)
- **Update**: Configure bank integration settings

#### Synchronization (`bank:sync:*`)
- **Manual**: Trigger manual account synchronization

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
// Permission checks in Bank Integration components
const canImport = useRBAC('bank:transactions:import');
const canMatch = useRBAC('bank:reconcile:match');
const canManageAccounts = useRBAC('bank:accounts:create');
const canRunAutoMatch = useRBAC('bank:reconcile:auto');

// Conditional rendering based on permissions
{canImport && <Button>Import CSV</Button>}
{canMatch && transactions.map(t => 
  t.status === 'Unreconciled' && <Button>Find Match</Button>
)}
{canManageAccounts && <Button>Connect Account</Button>}
{canRunAutoMatch && (
  <div>
    <Button>Preview Auto-Match</Button>
    <Button>Run Auto-Match</Button>
  </div>
)}
```

### API Authorization
```typescript
// Backend permission validation for bank endpoints
const bankPermissions = {
  'GET /bank/accounts': 'bank:accounts:read',
  'POST /bank/accounts': 'bank:accounts:create',
  'GET /bank/transactions': 'bank:transactions:read',
  'POST /bank/import-enhanced': 'bank:transactions:import',
  'POST /bank/transactions/match': 'bank:reconcile:match',
  'POST /bank/auto-match': 'bank:reconcile:auto',
  'GET /bank/rules': 'bank:rules:read',
  'POST /bank/rules': 'bank:rules:create'
};

// Middleware checks with company scoping
app.use('/bank/*', requirePermission, requireCompanyScope);
```

### Data Scoping
- **SuperAdmin**: No restrictions (cross-company access)
- **Company Users**: Automatic `company_id` filtering on all queries
- **Row-Level Security**: Database-level tenant isolation
- **Field-Level Security**: Sensitive data (balances, account numbers) masked based on permissions

## Security Considerations

### Data Protection
- **Financial Data**: Bank transactions are highly sensitive
- **Account Numbers**: Masked display (last 4 digits only)
- **Audit Logging**: All reconciliation actions tracked
- **Encryption**: Data encrypted at rest and in transit

### Access Monitoring
- **Permission Violations**: Alert on unauthorized access attempts
- **Data Access**: Log all financial data views and modifications
- **Suspicious Activity**: Monitor for unusual reconciliation patterns
- **Compliance**: SOX, GDPR compliance for financial operations

### Least Privilege Principle
- **Minimal Access**: Users get minimum required permissions for their role
- **Role Separation**: Clear separation between account management and transaction processing
- **Regular Review**: Quarterly permission audits
- **Just-in-Time Access**: Temporary elevated permissions for specific tasks

## UI Adaptation by Role

### SuperAdmin Interface
- Full feature access across all companies
- System-wide reconciliation dashboard
- Advanced rule management
- Cross-company reporting
- Administrative controls

### CompanyAdmin Interface
- Company-scoped account and transaction management
- Full reconciliation capabilities
- Rule creation and management
- Company-level reporting
- Administrative oversight

### FinanceManager Interface
- Account overview and transaction analysis
- Full reconciliation workflow
- Rule management with oversight
- Financial reporting and analytics
- Approval-based account creation

### Accountant Interface
- Transaction import and processing
- Manual reconciliation tools
- Auto-match preview capabilities
- Read-only rule visibility
- Transaction export functionality

### Bookkeeper Interface
- Limited transaction view (assigned only)
- Basic manual matching for specific transactions
- Read-only access to rules and accounts
- No import/export capabilities
- Minimal reconciliation permissions

### Employee Interface
- No bank integration access
- Personal expense interface only
- No financial data visibility
- Basic expense submission only

## Audit & Compliance

### Audit Trail Requirements
- **Account Creation/Modification**: Track all account changes
- **Transaction Imports**: Log all data imports with user and timestamp
- **Reconciliation Actions**: Record all matches, unmatches, and auto-match operations
- **Rule Changes**: Track rule creation, modification, and activation
- **Data Access**: Log all views of sensitive financial data
- **Export Activities**: Track data extraction for compliance

### Compliance Standards
- **SOX**: Financial control and audit trail requirements
- **GDPR**: Financial data protection and user rights
- **PCI DSS**: Payment data security (if applicable)
- **Industry Regulations**: Banking and accounting standards

### Monitoring & Alerting
- **Unauthorized Access**: Alert on permission violations
- **Data Anomalies**: Flag unusual transaction patterns
- **Reconciliation Issues**: Monitor matching accuracy and failures
- **Compliance Breaches**: Automated compliance monitoring
- **Audit Failures**: Alert on missing audit trail entries

### Data Retention
- **Transaction Data**: 7 years minimum retention
- **Audit Logs**: 7 years minimum retention
- **Reconciliation History**: Permanent retention
- **Archived Data**: Secure long-term storage for compliance

## Business Process Integration

### Approval Workflows
- **Account Creation**: Multi-level approval for new bank connections
- **Rule Changes**: Review process for auto-match rule modifications
- **Bulk Operations**: Approval required for large-scale reconciliations
- **Settings Changes**: Administrative approval for configuration changes

### Financial Controls
- **Dual Authorization**: High-value transactions require secondary approval
- **Reconciliation Limits**: Daily/weekly reconciliation volume limits
- **Exception Handling**: Automated alerts for reconciliation exceptions
- **Period-end Controls**: Enhanced controls during financial close periods

### Integration Points
- **Expense Management**: Seamless integration with expense reconciliation
- **Reporting Systems**: Data feeds to financial reporting platforms
- **Audit Systems**: Automated feeds to external audit systems
- **Compliance Platforms**: Integration with regulatory compliance tools

## Future Permission Enhancements

### Advanced Access Controls
- **Attribute-Based Access Control**: Permission based on transaction amount, account type, etc.
- **Time-Based Permissions**: Temporary elevated access for specific periods
- **Location-Based Access**: Geographic restrictions on financial operations
- **Device-Based Controls**: Approved device requirements for sensitive operations

### Enhanced Monitoring
- **Behavioral Analytics**: AI-powered detection of unusual access patterns
- **Risk Scoring**: Dynamic risk assessment for financial operations
- **Automated Responses**: Automated actions based on risk levels
- **Advanced Reporting**: Detailed access and activity reports

### Regulatory Compliance
- **Automated Compliance**: Self-service compliance reporting
- **Audit Automation**: AI-assisted audit trail analysis
- **Regulatory Alerts**: Automated notifications of regulatory changes
- **Documentation**: Automated generation of compliance documentation
