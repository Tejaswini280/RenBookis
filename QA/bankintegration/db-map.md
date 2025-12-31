# Bank Integration - Database Map

## Overview
The Bank Integration system manages complex financial data relationships including bank accounts, transactions, reconciliation matches, and automated processing rules across multiple interconnected tables.

## Core Data Models

### BankAccount Table
**Primary Entity**: Represents connected bank accounts

**Schema**:
```sql
CREATE TABLE bank_accounts (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  account_type ENUM('checking', 'savings', 'credit_card', 'investment') NOT NULL,
  institution_name VARCHAR(100) NOT NULL,
  account_number VARCHAR(50),
  balance DECIMAL(15,2),
  currency VARCHAR(3) DEFAULT 'USD',
  last_sync_at TIMESTAMP NULL,
  is_active BOOLEAN DEFAULT TRUE,
  company_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (company_id) REFERENCES companies(id),
  INDEX idx_company_active (company_id, is_active),
  INDEX idx_institution (institution_name),
  INDEX idx_last_sync (last_sync_at)
);
```

**Key Fields**:
- `id`: Unique account identifier
- `name`: User-friendly account name
- `account_type`: Account classification
- `institution_name`: Bank/financial institution name
- `account_number`: Masked account number (last 4 digits)
- `balance`: Current account balance
- `currency`: Account currency (ISO code)
- `last_sync_at`: Last synchronization timestamp
- `is_active`: Account active status
- `company_id`: Multi-tenant isolation

### BankTransaction Table
**Core Entity**: Individual bank transactions

**Schema**:
```sql
CREATE TABLE bank_transactions (
  id VARCHAR(255) PRIMARY KEY,
  date DATE NOT NULL,
  description TEXT NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  merchant VARCHAR(255),
  category VARCHAR(100),
  status ENUM('Unreconciled', 'Matched', 'PartiallyMatched', 'Discrepancy', 'Cleared', 'Voided') DEFAULT 'Unreconciled',
  confidence DECIMAL(3,2),
  bank_account_id VARCHAR(255),
  matched_expense_id VARCHAR(255),
  company_id VARCHAR(255) NOT NULL,
  imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(id),
  FOREIGN KEY (matched_expense_id) REFERENCES expenses(id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  INDEX idx_account_date (bank_account_id, date),
  INDEX idx_company_status_date (company_id, status, date),
  INDEX idx_matched_expense (matched_expense_id),
  INDEX idx_description (description(50)),
  INDEX idx_amount (amount),
  INDEX idx_status (status)
);
```

**Key Fields**:
- `id`: Unique transaction identifier
- `date`: Transaction date
- `description`: Transaction description/details
- `amount`: Transaction amount (positive/negative)
- `currency`: Transaction currency
- `merchant`: Merchant/vendor name
- `category`: Transaction category
- `status`: Reconciliation status
- `confidence`: Auto-match confidence score
- `bank_account_id`: Associated bank account
- `matched_expense_id`: Linked expense record
- `company_id`: Multi-tenant isolation

### ReconciliationMatch Table
**Junction Entity**: Tracks reconciliation relationships and history

**Schema**:
```sql
CREATE TABLE reconciliation_matches (
  id VARCHAR(255) PRIMARY KEY,
  bank_transaction_id VARCHAR(255) NOT NULL,
  expense_id VARCHAR(255) NOT NULL,
  matched_by VARCHAR(255),
  matched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  confidence DECIMAL(3,2),
  match_reason TEXT,
  match_type ENUM('manual', 'auto', 'suggested') DEFAULT 'manual',
  notes TEXT,
  company_id VARCHAR(255) NOT NULL,

  FOREIGN KEY (bank_transaction_id) REFERENCES bank_transactions(id),
  FOREIGN KEY (expense_id) REFERENCES expenses(id),
  FOREIGN KEY (matched_by) REFERENCES users(id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  UNIQUE KEY unique_transaction_expense (bank_transaction_id, expense_id),
  INDEX idx_company_matched_at (company_id, matched_at),
  INDEX idx_match_type (match_type),
  INDEX idx_confidence (confidence)
);
```

**Key Fields**:
- `bank_transaction_id`: Bank transaction reference
- `expense_id`: Expense record reference
- `matched_by`: User who performed matching
- `matched_at`: Timestamp of reconciliation
- `confidence`: Confidence score (0.00-1.00)
- `match_reason`: Explanation of match logic
- `match_type`: How the match was created
- `notes`: Additional reconciliation notes

### AutoMatchRule Table
**Configuration Entity**: Rules for automated matching

**Schema**:
```sql
CREATE TABLE auto_match_rules (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  priority INTEGER NOT NULL DEFAULT 1,
  conditions JSON NOT NULL,
  actions JSON NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  company_id VARCHAR(255) NOT NULL,
  created_by VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_company_priority (company_id, priority),
  INDEX idx_active (is_active)
);
```

**Key Fields**:
- `id`: Unique rule identifier
- `name`: Human-readable rule name
- `priority`: Processing order (lower = higher priority)
- `conditions`: JSON conditions for rule matching
- `actions`: JSON actions to take when matched
- `is_active`: Rule enabled status
- `company_id`: Multi-tenant isolation

## Related Tables (Referenced)

### Expenses Table
**Referenced Entity**: Target for transaction reconciliation

**Relevant Fields for Reconciliation**:
- `id`: Primary key (referenced by `matched_expense_id`)
- `description`: Expense description
- `amount`: Expense amount (with tolerance matching)
- `date`: Expense date
- `category_id`: Expense category
- `status`: Expense approval status
- `company_id`: Multi-tenant isolation

### Companies Table
**Multi-tenant Entity**: Organization isolation

**Relevant Fields**:
- `id`: Primary key for tenant scoping
- `name`: Company name
- `subscription_status`: Account status

### Users Table
**Authentication Entity**: User tracking for audit trails

**Relevant Fields**:
- `id`: Primary key for user identification
- `email`: User email
- `company_id`: Associated company

## Database Relationships

### Entity Relationship Diagram
```
Companies (1) ─── (M) BankAccounts
    │                    │
    ├─── (M) Users       │
    │          │         │
    │          └── (M) ReconciliationMatches
    │                    │
    └─── (M) Expenses ───┘
         │
         └── (M) BankTransactions ─── (1) BankAccounts
                    │
                    ├── (M) ReconciliationMatches
                    │
                    └── (1) Expenses
```

### Foreign Key Relationships
1. **BankAccount → Companies**: `company_id` (required)
2. **BankTransaction → BankAccount**: `bank_account_id` (optional)
3. **BankTransaction → Expenses**: `matched_expense_id` (optional)
4. **BankTransaction → Companies**: `company_id` (required)
5. **ReconciliationMatch → BankTransaction**: `bank_transaction_id` (required)
6. **ReconciliationMatch → Expenses**: `expense_id` (required)
7. **ReconciliationMatch → Users**: `matched_by` (optional)
8. **ReconciliationMatch → Companies**: `company_id` (required)
9. **AutoMatchRule → Companies**: `company_id` (required)
10. **AutoMatchRule → Users**: `created_by` (optional)

## Data Access Patterns

### Account Management Queries

#### Fetch Company Accounts
```sql
SELECT
  ba.*,
  COUNT(bt.id) as transaction_count
FROM bank_accounts ba
LEFT JOIN bank_transactions bt ON ba.id = bt.bank_account_id
WHERE ba.company_id = ? AND ba.is_active = true
GROUP BY ba.id
ORDER BY ba.name;
```

#### Insert New Account
```sql
INSERT INTO bank_accounts
  (id, name, account_type, institution_name, account_number, company_id)
VALUES (?, ?, ?, ?, ?, ?);
```

### Transaction Management Queries

#### Fetch Transactions with Filtering
```sql
SELECT
  bt.*,
  ba.name as account_name,
  ba.institution_name,
  ba.account_type,
  e.description as expense_description,
  e.amount as expense_amount,
  e.status as expense_status
FROM bank_transactions bt
LEFT JOIN bank_accounts ba ON bt.bank_account_id = ba.id
LEFT JOIN expenses e ON bt.matched_expense_id = e.id
WHERE bt.company_id = ?
  AND (bt.status = ? OR ? IS NULL)
  AND (bt.bank_account_id = ? OR ? IS NULL)
  AND (bt.date >= ? OR ? IS NULL)
  AND (bt.date <= ? OR ? IS NULL)
ORDER BY bt.date DESC, bt.imported_at DESC
LIMIT ? OFFSET ?;
```

#### Import Transactions (Bulk Insert)
```sql
INSERT INTO bank_transactions
  (id, date, description, amount, currency, merchant, category, bank_account_id, company_id)
VALUES
  (?, ?, ?, ?, ?, ?, ?, ?, ?),
  (?, ?, ?, ?, ?, ?, ?, ?, ?),
  -- ... bulk values
ON DUPLICATE KEY UPDATE
  description = VALUES(description),
  amount = VALUES(amount),
  updated_at = NOW();
```

#### Update Transaction Status
```sql
UPDATE bank_transactions
SET status = ?, matched_expense_id = ?, confidence = ?, updated_at = NOW()
WHERE id = ? AND company_id = ?;
```

### Reconciliation Queries

#### Create Reconciliation Match
```sql
INSERT INTO reconciliation_matches
  (id, bank_transaction_id, expense_id, matched_by, confidence, match_reason, match_type, company_id)
VALUES (?, ?, ?, ?, ?, ?, ?, ?);
```

#### Calculate Reconciliation Summary
```sql
SELECT
  COUNT(*) as total_transactions,
  SUM(CASE WHEN status = 'Matched' THEN 1 ELSE 0 END) as matched_transactions,
  SUM(CASE WHEN status IN ('Unreconciled', 'Discrepancy') THEN 1 ELSE 0 END) as unmatched_transactions,
  SUM(CASE WHEN status = 'PartiallyMatched' THEN 1 ELSE 0 END) as partially_matched_transactions,
  SUM(amount) as total_amount,
  SUM(CASE WHEN status = 'Matched' THEN amount ELSE 0 END) as matched_amount,
  MAX(updated_at) as last_sync_date
FROM bank_transactions
WHERE company_id = ?;
```

#### Auto-Match Processing
```sql
-- Find potential matches based on amount and date proximity
SELECT
  bt.id as transaction_id,
  e.id as expense_id,
  ABS(bt.amount - e.amount) as amount_diff,
  DATEDIFF(bt.date, e.date) as date_diff,
  -- Calculate confidence score
  CASE
    WHEN ABS(bt.amount - e.amount) <= 0.01 AND ABS(DATEDIFF(bt.date, e.date)) <= 3 THEN 0.95
    WHEN ABS(bt.amount - e.amount) <= 1.00 AND ABS(DATEDIFF(bt.date, e.date)) <= 7 THEN 0.80
    ELSE 0.60
  END as confidence
FROM bank_transactions bt
CROSS JOIN expenses e
WHERE bt.company_id = ?
  AND e.company_id = ?
  AND bt.status = 'Unreconciled'
  AND e.status IN ('Pending', 'Approved')
  AND bt.matched_expense_id IS NULL
  AND ABS(bt.amount - e.amount) <= 5.00  -- $5 tolerance
  AND ABS(DATEDIFF(bt.date, e.date)) <= 30  -- 30 day window
  AND confidence >= ?
ORDER BY confidence DESC, amount_diff ASC, date_diff ASC
LIMIT ?;
```

### Rule Management Queries

#### Fetch Active Rules
```sql
SELECT * FROM auto_match_rules
WHERE company_id = ? AND is_active = true
ORDER BY priority ASC;
```

#### Evaluate Rule Conditions
```sql
-- Dynamic rule evaluation (pseudo-code)
SELECT * FROM bank_transactions bt
WHERE bt.company_id = ?
  AND bt.status = 'Unreconciled'
  AND JSON_EXTRACT(rule_conditions, '$.amount_min') <= bt.amount
  AND JSON_EXTRACT(rule_conditions, '$.amount_max') >= bt.amount
  -- Additional dynamic conditions based on rule JSON
```

## Performance Optimizations

### Indexing Strategy
- **Composite Indexes**: `(company_id, status, date)` for filtered queries
- **Foreign Key Indexes**: Automatic on all FK columns
- **Functional Indexes**: On frequently computed values
- **Partial Indexes**: For active records only

### Query Optimization
- **Pagination**: Efficient LIMIT/OFFSET with ordered results
- **Batch Operations**: Bulk inserts for CSV import
- **Pre-calculated Views**: Materialized views for summaries
- **Query Caching**: Application-level caching for expensive queries

### Data Partitioning
- **Company-based Partitioning**: Isolate tenant data
- **Date-based Partitioning**: Partition transactions by month/year
- **Hot/Warm/Cold**: Different storage tiers for data age

## Data Integrity Constraints

### Business Rules
1. **Single Match**: Transaction can match only one expense
2. **Company Isolation**: All data strictly scoped to company
3. **Status Consistency**: Matched transactions must have expense reference
4. **Account Consistency**: Transactions linked to valid accounts
5. **Amount Validation**: Positive/negative amounts based on transaction type

### Database Constraints
- **NOT NULL**: Required fields enforced
- **Foreign Keys**: Referential integrity maintained
- **Unique Keys**: Prevent duplicate matches
- **Check Constraints**: Status enum and confidence score validation
- **Triggers**: Automatic timestamp updates

## Migration Strategy

### Schema Evolution
```sql
-- Add confidence scoring
ALTER TABLE bank_transactions
ADD COLUMN confidence DECIMAL(3,2) CHECK (confidence >= 0 AND confidence <= 1);

-- Add match history
ALTER TABLE reconciliation_matches
ADD COLUMN match_type ENUM('manual', 'auto', 'suggested') DEFAULT 'manual',
ADD COLUMN notes TEXT;

-- Add rule engine
CREATE TABLE auto_match_rules (
  -- ... schema as defined above
);
```

### Data Migration Scripts
- **Backfill Companies**: Populate company_id for existing data
- **Normalize Status**: Convert legacy status values
- **Add Timestamps**: Set created_at/updated_at for existing records
- **Create Match History**: Migrate existing matches to history table

## Backup and Recovery

### Critical Data Elements
- **Transaction Records**: Core financial transaction data
- **Account Information**: Bank account configurations
- **Match History**: Reconciliation audit trail
- **Rule Definitions**: Automated processing configurations

### Backup Strategy
- **Real-time Replication**: Continuous data replication
- **Daily Snapshots**: Full database backups
- **Transaction Logs**: Point-in-time recovery capability
- **Cross-region Replication**: Geographic redundancy

### Recovery Procedures
- **RTO**: 1 hour for critical financial data
- **RPO**: 5 minutes maximum data loss
- **Failover**: Automatic failover to backup systems
- **Testing**: Regular disaster recovery testing

## Security Considerations

### Access Control
- **Row Level Security**: Company-based data isolation
- **Permission Checks**: Database-level access control
- **Audit Logging**: All financial operations tracked
- **Encryption**: Sensitive data encrypted at rest

### Data Protection
- **Account Numbers**: Masked storage (last 4 digits only)
- **Transaction Data**: Encrypted storage and transmission
- **PII Handling**: Minimal PII storage, GDPR compliance
- **Access Logging**: Comprehensive audit trails

### Compliance Requirements
- **SOX**: Financial transaction audit trails
- **GDPR**: Data protection and user rights
- **PCI DSS**: Payment information handling
- **Industry Standards**: Banking and financial regulations

## Monitoring and Alerting

### Key Performance Metrics
- **Import Success Rate**: CSV processing success percentage
- **Match Accuracy**: Auto-match precision metrics
- **Query Performance**: Database response time monitoring
- **Data Growth**: Transaction volume and storage trends

### Alert Conditions
- **Import Failures**: CSV processing error alerts
- **Match Quality Degradation**: Declining auto-match accuracy
- **Performance Issues**: Slow query alerts
- **Storage Limits**: Database size threshold alerts

### Business Metrics
- **Reconciliation Rate**: Percentage of matched transactions
- **Processing Time**: Average time to reconcile transactions
- **User Adoption**: Feature usage and engagement metrics
- **Error Rates**: System reliability and error frequency

## Future Enhancements

### Advanced Features
- **Machine Learning**: Improved matching algorithms
- **Real-time Sync**: Live bank API integration
- **Advanced Rules Engine**: Complex conditional matching
- **Multi-currency Support**: Enhanced currency handling
- **Bulk Operations**: Mass reconciliation capabilities
- **Reporting Dashboard**: Advanced analytics and reporting

### Scalability Improvements
- **Read Replicas**: Separate read/write workloads
- **Sharding**: Horizontal scaling for large datasets
- **Caching Layer**: Redis for frequently accessed data
- **Async Processing**: Background job processing for imports

### Data Quality Improvements
- **Duplicate Detection**: Automatic duplicate transaction detection
- **Data Validation**: Enhanced data quality checks
- **Audit Improvements**: More comprehensive audit trails
- **Compliance Automation**: Automated compliance reporting
