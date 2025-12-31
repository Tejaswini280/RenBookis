# Bank Feeds - Database Map

## Overview
The Bank Feeds feature manages bank transactions, reconciliation data, and matching rules across multiple database tables with complex relationships.

## Core Data Models

### BankTransaction Table
**Primary Entity**: Stores imported bank transaction data

**Schema**:
```sql
CREATE TABLE bank_transactions (
  id VARCHAR(255) PRIMARY KEY,
  date DATE NOT NULL,
  description TEXT NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  merchant VARCHAR(255),
  account VARCHAR(255),
  status ENUM('Unreconciled', 'Matched', 'Ignored') DEFAULT 'Unreconciled',
  matched_expense_id VARCHAR(255),
  company_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (matched_expense_id) REFERENCES expenses(id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  INDEX idx_status (status),
  INDEX idx_company_date (company_id, date),
  INDEX idx_matched_expense (matched_expense_id)
);
```

**Key Fields**:
- `id`: Unique transaction identifier (from bank)
- `date`: Transaction date
- `description`: Transaction description/details
- `amount`: Transaction amount (positive for credits, negative for debits)
- `currency`: Currency code (ISO 4217)
- `merchant`: Merchant name (extracted or derived)
- `account`: Account identifier
- `status`: Reconciliation status
- `matched_expense_id`: Foreign key to expenses table
- `company_id`: Multi-tenant isolation

### BankRule Table
**Supporting Entity**: Defines automatic categorization rules

**Schema**:
```sql
CREATE TABLE bank_rules (
  id VARCHAR(255) PRIMARY KEY,
  priority INTEGER NOT NULL,
  match_text VARCHAR(500) NOT NULL,
  category VARCHAR(100),
  project_id VARCHAR(255),
  company_id VARCHAR(255) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (project_id) REFERENCES projects(id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  INDEX idx_company_priority (company_id, priority),
  INDEX idx_active (is_active)
);
```

**Key Fields**:
- `id`: Unique rule identifier
- `priority`: Rule processing order (lower numbers = higher priority)
- `match_text`: Pattern to match against transaction description
- `category`: Default category assignment
- `project_id`: Default project assignment
- `company_id`: Multi-tenant isolation
- `is_active`: Rule enable/disable flag

### ReconciliationMatch Table
**Junction Entity**: Tracks reconciliation history and relationships

**Schema**:
```sql
CREATE TABLE reconciliation_matches (
  id VARCHAR(255) PRIMARY KEY,
  transaction_id VARCHAR(255) NOT NULL,
  expense_id VARCHAR(255) NOT NULL,
  matched_by VARCHAR(255),
  matched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  confidence_score DECIMAL(3,2),
  match_reason TEXT,
  company_id VARCHAR(255) NOT NULL,

  FOREIGN KEY (transaction_id) REFERENCES bank_transactions(id),
  FOREIGN KEY (expense_id) REFERENCES expenses(id),
  FOREIGN KEY (matched_by) REFERENCES users(id),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  UNIQUE KEY unique_transaction_expense (transaction_id, expense_id),
  INDEX idx_company_matched_at (company_id, matched_at)
);
```

**Key Fields**:
- `transaction_id`: Bank transaction reference
- `expense_id`: Expense record reference
- `matched_by`: User who performed matching
- `matched_at`: Timestamp of matching
- `confidence_score`: AI/ML confidence score (0.00-1.00)
- `match_reason`: Explanation of match logic

## Related Tables (Referenced)

### Expenses Table
**Referenced Entity**: Target for transaction reconciliation

**Relevant Fields**:
- `id`: Primary key (referenced by `matched_expense_id`)
- `description`: Expense description
- `amount`: Expense amount
- `date`: Expense date
- `category_id`: Expense category
- `project_id`: Associated project
- `company_id`: Multi-tenant isolation

### Companies Table
**Multi-tenant Entity**: Organization isolation

**Relevant Fields**:
- `id`: Primary key (referenced by `company_id`)
- `name`: Company name
- `subscription_status`: Account status

### Projects Table
**Business Entity**: Project assignments

**Relevant Fields**:
- `id`: Primary key (referenced by `project_id`)
- `name`: Project name
- `company_id`: Owning company

### Users Table
**Authentication Entity**: User tracking

**Relevant Fields**:
- `id`: Primary key (referenced by `matched_by`)
- `email`: User email
- `company_id`: Associated company

## Database Relationships

### Entity Relationship Diagram
```
Companies (1) ──── (M) BankTransactions
    │                    │
    ├─── (M) BankRules    │
    │                     │
    └─── (M) Users        └── (1) ReconciliationMatches (M) ─── (1) Expenses
         │                                              │
         └── (M) Projects ──────────────────────────────┘
```

### Foreign Key Relationships
1. **BankTransaction → Expenses**: `matched_expense_id` (optional)
2. **BankTransaction → Companies**: `company_id` (required)
3. **BankRule → Projects**: `project_id` (optional)
4. **BankRule → Companies**: `company_id` (required)
5. **ReconciliationMatch → BankTransaction**: `transaction_id` (required)
6. **ReconciliationMatch → Expenses**: `expense_id` (required)
7. **ReconciliationMatch → Users**: `matched_by` (optional)
8. **ReconciliationMatch → Companies**: `company_id` (required)

## Data Access Patterns

### Transaction Queries

#### Fetch Paginated Transactions
```sql
SELECT
  bt.*,
  e.description as expense_description,
  e.amount as expense_amount
FROM bank_transactions bt
LEFT JOIN expenses e ON bt.matched_expense_id = e.id
WHERE bt.company_id = ?
  AND (bt.status = ? OR ? = '')
ORDER BY bt.date DESC, bt.created_at DESC
LIMIT ? OFFSET ?;
```

#### Count Total Transactions
```sql
SELECT COUNT(*) as total
FROM bank_transactions
WHERE company_id = ?
  AND (status = ? OR ? = '');
```

### Rule Management

#### Fetch Active Rules
```sql
SELECT * FROM bank_rules
WHERE company_id = ?
  AND is_active = true
ORDER BY priority ASC;
```

#### Insert New Rule
```sql
INSERT INTO bank_rules
  (id, priority, match_text, category, project_id, company_id)
VALUES (?, ?, ?, ?, ?, ?);
```

### Reconciliation Operations

#### Create Match Record
```sql
INSERT INTO reconciliation_matches
  (id, transaction_id, expense_id, matched_by, confidence_score, match_reason, company_id)
VALUES (?, ?, ?, ?, ?, ?, ?);
```

#### Update Transaction Status
```sql
UPDATE bank_transactions
SET status = 'Matched', matched_expense_id = ?, updated_at = NOW()
WHERE id = ? AND company_id = ?;
```

#### Remove Match
```sql
UPDATE bank_transactions
SET status = 'Unreconciled', matched_expense_id = NULL, updated_at = NOW()
WHERE id = ? AND company_id = ?;

DELETE FROM reconciliation_matches
WHERE transaction_id = ? AND company_id = ?;
```

## Performance Optimizations

### Indexes
- **Composite Indexes**: `(company_id, date)` for time-based queries
- **Status Indexes**: `(status)` for filtering
- **Foreign Key Indexes**: Automatic on FK columns
- **Unique Constraints**: Prevent duplicate matches

### Query Optimization
- **Pagination**: LIMIT/OFFSET for large datasets
- **Selective JOINs**: LEFT JOIN only when needed
- **Index Usage**: Queries designed for index utilization
- **Batch Operations**: Future bulk import optimization

### Data Partitioning
- **Company-based Partitioning**: Isolate tenant data
- **Time-based Partitioning**: Archive old transactions
- **Hot/Cold Data**: Separate active vs historical data

## Data Integrity Constraints

### Business Rules
1. **Single Match**: Transaction can only match one expense
2. **Company Isolation**: Data scoped to company boundaries
3. **Status Consistency**: Matched transactions must have expense reference
4. **Rule Priority**: Lower priority numbers = higher precedence

### Database Constraints
- **NOT NULL**: Required fields enforced
- **Foreign Keys**: Referential integrity maintained
- **Unique Keys**: Prevent duplicate relationships
- **Check Constraints**: Status enum validation

## Migration Strategy

### Schema Evolution
```sql
-- Add confidence scoring
ALTER TABLE reconciliation_matches
ADD COLUMN confidence_score DECIMAL(3,2) CHECK (confidence_score >= 0 AND confidence_score <= 1);

-- Add rule activation
ALTER TABLE bank_rules
ADD COLUMN is_active BOOLEAN DEFAULT TRUE;

-- Add audit timestamps
ALTER TABLE bank_transactions
ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
```

### Data Migration Scripts
- **Backfill Timestamps**: Set created_at for existing records
- **Normalize Status**: Convert legacy status values
- **Add Company Isolation**: Populate company_id for existing data

## Backup and Recovery

### Critical Data
- **Transaction Records**: Core financial data
- **Match History**: Audit trail for reconciliations
- **Rule Definitions**: Business logic preservation

### Backup Strategy
- **Daily Backups**: Full database snapshots
- **Transaction Logs**: Point-in-time recovery
- **Rule Exports**: Configuration backup

### Disaster Recovery
- **RTO**: 4 hours for critical data restoration
- **RPO**: 1 hour maximum data loss
- **Geographic Redundancy**: Multi-region replication

## Security Considerations

### Access Control
- **Row Level Security**: Company-based data isolation
- **Permission Checks**: API layer authorization
- **Audit Logging**: Track all data modifications

### Data Protection
- **Encryption**: Sensitive financial data encrypted at rest
- **PII Handling**: Merchant data anonymization
- **Compliance**: SOX, GDPR data handling requirements

## Monitoring and Alerting

### Key Metrics
- **Import Success Rate**: Track CSV processing success
- **Match Accuracy**: Monitor reconciliation quality
- **Query Performance**: Database response times
- **Data Growth**: Transaction volume trends

### Alert Conditions
- **Failed Imports**: Alert on CSV processing errors
- **Performance Degradation**: Slow query alerts
- **Data Anomalies**: Unexpected data patterns
- **Storage Limits**: Database size thresholds

## Future Enhancements

### Advanced Features
- **Machine Learning**: Improve matching algorithms
- **Bulk Operations**: Mass reconciliation capabilities
- **Duplicate Detection**: Identify duplicate transactions
- **Categorization Rules**: Automatic expense categorization

### Scalability Improvements
- **Read Replicas**: Separate read/write workloads
- **Sharding**: Horizontal scaling for large datasets
- **Caching Layer**: Redis for frequently accessed rules
- **Async Processing**: Background job processing for imports
