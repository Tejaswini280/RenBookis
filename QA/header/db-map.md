# Header Component Database Mapping

## Overview
The Header component interacts with multiple database entities to provide comprehensive user experience. It accesses user profiles, work sessions, company information, notifications, and search indexes. The component's database interactions are optimized for performance with proper indexing and relationship management.

## Core Database Entities

### 1. User Table
**Primary Table**: `User`
**Purpose**: User authentication, profile information, and role management
**Header Usage**: User dropdown, profile modal, avatar display, role-based feature visibility

**Key Fields**:
```sql
User {
  id: String (CUID, Primary Key)
  name: String
  email: String (Unique)
  password: String (Hashed)
  avatar: String? (File path/URL)
  role: String (Enum: 'Employee', 'Manager', 'Admin', 'SuperAdmin')
  isSuperAdmin: Boolean (Default: false)
  mfaEnabled: Boolean (Default: false)
  mfaSecret: String? (Encrypted)
  createdAt: DateTime
  updatedAt: DateTime
  companyId: String (Foreign Key to Company)
}
```

**Relationships**:
- **Company**: Many-to-one (each user belongs to one company)
- **WorkSession**: One-to-many (user can have multiple sessions)
- **Notification**: One-to-many (user can have multiple notifications)
- **NotificationPreference**: One-to-many (user notification settings)

**Indexes**:
- `email` (unique)
- `companyId`
- `role`
- `isSuperAdmin`
- `createdAt`

### 2. Company Table
**Primary Table**: `Company`
**Purpose**: Company context and multi-tenancy management
**Header Usage**: Company switcher dropdown, current company display, SuperAdmin company switching

**Key Fields**:
```sql
Company {
  id: String (CUID, Primary Key)
  name: String
  taxId: String?
  address: String?
  currency: String (Default: 'USD')
  timezone: String (Default: 'America/New_York')
  industry: String?
  createdAt: DateTime
  updatedAt: DateTime
}
```

**Relationships**:
- **User**: One-to-many (company can have multiple users)
- **WorkSession**: One-to-many (company-scoped sessions)
- **Notification**: One-to-many (company-scoped notifications)
- **NotificationTemplate**: One-to-many (company notification templates)

**Indexes**:
- `name`
- `taxId`
- `industry`
- `createdAt`

### 3. WorkSession Table
**Primary Table**: `WorkSession`
**Purpose**: Time tracking and work session management
**Header Usage**: Clock in/out functionality, session timer display, activity monitoring

**Key Fields**:
```sql
WorkSession {
  id: String (CUID, Primary Key)
  userId: String (Foreign Key to User)
  companyId: String (Foreign Key to Company)
  loginTime: DateTime
  logoutTime: DateTime?
  duration: Int? (Seconds)
  activeDuration: Int? (Seconds, calculated)
  ipAddress: String?
  geoLocation: Json? {
    country?: String
    city?: String
    region?: String
    timezone?: String
    latitude?: Float
    longitude?: Float
  }
  endGeoLocation: Json? (Same structure)
  distanceKm: Float?
  deviceInfo: Json? {
    browser?: String
    os?: String
    device?: String
    screenResolution?: String
    userAgent?: String
  }
  isActive: Boolean (Default: false)
  createdAt: DateTime
  updatedAt: DateTime
}
```

**Relationships**:
- **User**: Many-to-one (session belongs to user)
- **Company**: Many-to-one (session scoped to company)

**Indexes**:
- `userId`
- `companyId`
- `isActive`
- `loginTime`
- `logoutTime`
- `createdAt`

### 4. Notification Table
**Primary Table**: `Notification`
**Purpose**: User notifications and communication tracking
**Header Usage**: Notification bell indicator, notification modal display

**Key Fields**:
```sql
Notification {
  id: String (CUID, Primary Key)
  companyId: String (Foreign Key to Company)
  userId: String? (Foreign Key to User)
  type: String (Enum: 'email', 'in_app', 'sms', 'push')
  title: String
  message: String
  data: Json? (Additional notification data)
  priority: String (Enum: 'low', 'normal', 'high', 'urgent', Default: 'normal')
  status: String (Enum: 'pending', 'sent', 'delivered', 'read', 'failed', Default: 'pending')
  recipient: String (Email, user ID, or phone number)
  templateId: String? (Foreign Key to NotificationTemplate)
  sentAt: DateTime?
  readAt: DateTime?
  createdAt: DateTime
  updatedAt: DateTime
}
```

**Relationships**:
- **User**: Many-to-one (optional, for user-specific notifications)
- **Company**: Many-to-one (company-scoped notifications)
- **NotificationTemplate**: Many-to-one (template-based notifications)

**Indexes**:
- `companyId`
- `userId`
- `type`
- `status`
- `priority`
- `recipient`
- `createdAt`
- `readAt`

### 5. NotificationPreference Table
**Primary Table**: `NotificationPreference`
**Purpose**: User notification preferences and settings
**Header Usage**: Future notification preference management

**Key Fields**:
```sql
NotificationPreference {
  id: String (CUID, Primary Key)
  userId: String (Foreign Key to User)
  companyId: String (Foreign Key to Company)
  notificationType: String (Enum: expense_submitted, expense_approved, etc.)
  emailEnabled: Boolean (Default: true)
  inAppEnabled: Boolean (Default: true)
  smsEnabled: Boolean (Default: false)
  pushEnabled: Boolean (Default: false)
  frequency: String (Enum: 'immediate', 'daily', 'weekly', 'never', Default: 'immediate')
  createdAt: DateTime
  updatedAt: DateTime
}
```

**Relationships**:
- **User**: Many-to-one (preferences belong to user)
- **Company**: Many-to-one (company-scoped preferences)

**Indexes**:
- `userId` (unique with notificationType)
- `companyId`
- `notificationType`

### 6. NotificationTemplate Table
**Primary Table**: `NotificationTemplate`
**Purpose**: Reusable notification templates
**Header Usage**: Template-based notification sending

**Key Fields**:
```sql
NotificationTemplate {
  id: String (CUID, Primary Key)
  companyId: String (Foreign Key to Company)
  name: String
  type: String (Enum: 'email', 'in_app', 'sms')
  subject: String? (For email templates)
  content: String (Template content with placeholders)
  variables: Json? (Available template variables)
  isActive: Boolean (Default: true)
  createdAt: DateTime
  updatedAt: DateTime
}
```

**Relationships**:
- **Company**: Many-to-one (company-scoped templates)
- **Notification**: One-to-many (notifications using template)

**Indexes**:
- `companyId` (unique with name)
- `type`
- `isActive`

## Search-Related Tables

### 7. Search Indexes (Conceptual)
**Purpose**: Full-text search capabilities across multiple entities
**Header Usage**: Global search functionality with advanced filtering
**Implementation**: Database indexes and search engine integration

**Searchable Entities**:
- **Expenses**: Amount, description, category, merchant, date
- **Employees**: Name, email, position, department, skills
- **Documents**: Title, content, tags, metadata
- **Projects**: Name, description, status, team members
- **Invoices**: Number, amount, client, status, date

**Search Index Structure** (Conceptual):
```sql
SearchIndex {
  id: String (Primary Key)
  entityType: String (expense, employee, document, project, invoice)
  entityId: String (Reference to actual entity)
  searchableText: String (Concatenated searchable content)
  metadata: Json (Entity-specific search data)
  companyId: String (For tenant isolation)
  createdAt: DateTime
  updatedAt: DateTime
}
```

## API-to-Database Mapping

### User Profile Operations
```
GET /users/me
├── SELECT from User WHERE id = :userId
├── JOIN Company ON User.companyId = Company.id
└── JOIN NotificationPreference ON User.id = NotificationPreference.userId

PATCH /users/me
├── UPDATE User SET ... WHERE id = :userId
├── Local storage update (renbooks_user)
└── Cache invalidation (window.dispatchEvent)
```

### Company Operations
```
GET /companies/me
└── SELECT from Company WHERE id = :companyId

GET /superadmin/companies
└── SELECT from Company ORDER BY name
   └── (SuperAdmin access control)

POST /superadmin/switch-company
├── UPDATE user context (token-based)
├── Local storage clear (renbooks_user, renbooks_last_validation)
└── Page reload with new company context
```

### Work Session Operations
```
GET /sessions/me?page=1&limit=5
└── SELECT from WorkSession
   WHERE userId = :userId AND companyId = :companyId
   ORDER BY createdAt DESC LIMIT 5

POST /sessions/start
├── INSERT into WorkSession with geo/device data
├── Activity monitoring initialization
└── Heartbeat system activation

POST /sessions/end
├── UPDATE WorkSession SET logoutTime, duration
├── Activity calculation and storage
└── Session cleanup
```

### Notification Operations
```
GET /search/suggestions?q=query&limit=8
└── SELECT from SearchIndex WHERE searchableText ILIKE '%query%'
   AND companyId = :companyId LIMIT 8

GET /search/advanced (with filters)
├── Complex query with WHERE clauses
├── JOIN with entity tables for metadata
├── Sorting and pagination
└── Result aggregation
```

## Performance Optimization

### Database Indexes
```sql
-- User table indexes
CREATE INDEX idx_user_email ON "User"("email");
CREATE INDEX idx_user_company ON "User"("companyId");
CREATE INDEX idx_user_role ON "User"("role");
CREATE INDEX idx_user_superadmin ON "User"("isSuperAdmin");

-- WorkSession table indexes
CREATE INDEX idx_session_user ON "WorkSession"("userId");
CREATE INDEX idx_session_company ON "WorkSession"("companyId");
CREATE INDEX idx_session_active ON "WorkSession"("isActive");
CREATE INDEX idx_session_times ON "WorkSession"("loginTime", "logoutTime");

-- Notification table indexes
CREATE INDEX idx_notification_user ON "Notification"("userId");
CREATE INDEX idx_notification_company ON "Notification"("companyId");
CREATE INDEX idx_notification_status ON "Notification"("status");
CREATE INDEX idx_notification_type ON "Notification"("type");
CREATE INDEX idx_notification_priority ON "Notification"("priority");

-- Full-text search indexes
CREATE INDEX idx_search_text ON "SearchIndex" USING gin(to_tsvector('english', "searchableText"));
CREATE INDEX idx_search_entity ON "SearchIndex"("entityType", "entityId");
CREATE INDEX idx_search_company ON "SearchIndex"("companyId");
```

### Query Optimization Patterns

#### 1. User Profile Queries
```sql
-- Optimized user profile fetch
SELECT u.*, c.name as company_name,
       np.email_enabled, np.in_app_enabled
FROM "User" u
LEFT JOIN "Company" c ON u."companyId" = c.id
LEFT JOIN "NotificationPreference" np ON u.id = np."userId"
WHERE u.id = $1
LIMIT 1;
```

#### 2. Active Session Check
```sql
-- Efficient active session lookup
SELECT ws.*, u.name as user_name, c.name as company_name
FROM "WorkSession" ws
JOIN "User" u ON ws."userId" = u.id
JOIN "Company" c ON ws."companyId" = c.id
WHERE ws."userId" = $1
  AND ws."isActive" = true
  AND ws."companyId" = $2
ORDER BY ws."createdAt" DESC
LIMIT 1;
```

#### 3. Search Queries with Filtering
```sql
-- Advanced search with multiple filters
SELECT si.*, e.amount, e.description,
       emp.name as employee_name, p.name as project_name
FROM "SearchIndex" si
LEFT JOIN "Expense" e ON si."entityId" = e.id AND si."entityType" = 'expense'
LEFT JOIN "User" emp ON si."entityId" = emp.id AND si."entityType" = 'employee'
LEFT JOIN "Project" p ON si."entityId" = p.id AND si."entityType" = 'project'
WHERE si."companyId" = $1
  AND si."searchableText" ILIKE $2
  AND (si."entityType" = ANY($3) OR $3 IS NULL)
  AND (si.metadata->>'amount' >= $4 OR $4 IS NULL)
ORDER BY si.score DESC, si."createdAt" DESC
LIMIT $5 OFFSET $6;
```

## Data Integrity Constraints

### Foreign Key Relationships
```sql
-- User belongs to Company
ALTER TABLE "User" ADD CONSTRAINT "User_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE;

-- WorkSession belongs to User and Company
ALTER TABLE "WorkSession" ADD CONSTRAINT "WorkSession_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;

ALTER TABLE "WorkSession" ADD CONSTRAINT "WorkSession_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE;

-- Notification relationships
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;

ALTER TABLE "Notification" ADD CONSTRAINT "Notification_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE;

ALTER TABLE "Notification" ADD CONSTRAINT "Notification_templateId_fkey"
FOREIGN KEY ("templateId") REFERENCES "NotificationTemplate"("id");
```

### Business Logic Constraints
```sql
-- Only one active session per user per company
ALTER TABLE "WorkSession" ADD CONSTRAINT "unique_active_session"
EXCLUDE ("userId" WITH =, "companyId" WITH =)
WHERE ("isActive" = true);

-- Notification preferences unique per user and type
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "unique_user_notification_type"
UNIQUE ("userId", "notificationType");

-- Company names unique within system
ALTER TABLE "Company" ADD CONSTRAINT "unique_company_name"
UNIQUE ("name");
```

## Data Migration Considerations

### Header-Related Migrations
```sql
-- Add avatar support to User table
ALTER TABLE "User" ADD COLUMN "avatar" TEXT;

-- Add MFA support
ALTER TABLE "User" ADD COLUMN "mfaEnabled" BOOLEAN DEFAULT false;
ALTER TABLE "User" ADD COLUMN "mfaSecret" TEXT;

-- Add SuperAdmin flag
ALTER TABLE "User" ADD COLUMN "isSuperAdmin" BOOLEAN DEFAULT false;

-- Add geolocation support to WorkSession
ALTER TABLE "WorkSession" ADD COLUMN "geoLocation" JSONB;
ALTER TABLE "WorkSession" ADD COLUMN "endGeoLocation" JSONB;
ALTER TABLE "WorkSession" ADD COLUMN "distanceKm" DECIMAL;

-- Add device tracking
ALTER TABLE "WorkSession" ADD COLUMN "deviceInfo" JSONB;

-- Add notification templates
CREATE TABLE "NotificationTemplate" (...);
```

### Backfill Operations
```sql
-- Backfill existing users with default notification preferences
INSERT INTO "NotificationPreference" (
  "userId", "companyId", "notificationType",
  "emailEnabled", "inAppEnabled", "frequency"
)
SELECT u.id, u."companyId", unnest(ARRAY[
  'expense_submitted', 'expense_approved', 'expense_rejected',
  'invoice_created', 'invoice_paid', 'project_created'
]) as type,
true, true, 'immediate'
FROM "User" u;

-- Backfill session durations for existing sessions
UPDATE "WorkSession"
SET "duration" = EXTRACT(EPOCH FROM ("logoutTime" - "loginTime"))::int
WHERE "duration" IS NULL AND "logoutTime" IS NOT NULL;
```

## Security Considerations

### Data Access Control
- **Company Isolation**: All queries include `companyId` filtering
- **User Authorization**: SuperAdmin checks for company switching
- **Field-Level Security**: Sensitive data (passwords, MFA secrets) encrypted
- **Audit Logging**: All header operations logged for compliance

### Performance Security
- **Query Limits**: Maximum result limits to prevent DoS
- **Rate Limiting**: API endpoints protected against abuse
- **Input Validation**: All user inputs validated and sanitized
- **SQL Injection Prevention**: Parameterized queries throughout

### Privacy Compliance
- **Data Minimization**: Only necessary user data collected
- **Retention Policies**: Session data retained for compliance periods
- **Geolocation Consent**: Location data collected with user consent
- **Data Encryption**: Sensitive data encrypted at rest and in transit

The Header component's database architecture supports complex multi-tenant operations while maintaining security, performance, and data integrity across all user interactions and system features.
