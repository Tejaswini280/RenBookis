# Admin Page API Map

## Overview
The Admin page provides comprehensive platform-wide administrative functionality through the SuperAdmin console. It manages companies, users, analytics, and pricing across the entire RenBooks platform, requiring SuperAdmin privileges and extensive API interactions for multi-tenant management and platform oversight.

## Primary API Endpoints

### 1. GET /superadmin/dashboard
**Purpose**: Fetch comprehensive platform overview statistics and recent activity for the SuperAdmin dashboard
**File**: `server/src/routes/superadmin.ts`
**Method**: GET
**Auth**: Required (`authMiddleware()` + `superAdminMiddleware()`)
**SuperAdmin Only**: Requires `isSuperAdmin: true`

**Request**:
```typescript
// From SuperAdmin component
await api.get('/superadmin/dashboard');
```

**Response Structure**:
```json
{
  "totalCompanies": 45,
  "activeCompanies": 42,
  "totalUsers": 1250,
  "activeUsers": 1180,
  "totalSuperAdmins": 3,
  "totalRevenue": 125000.50,
  "recentCompanies": [
    {
      "id": "comp_123",
      "name": "TechCorp Inc",
      "createdAt": "2024-10-01T10:00:00Z",
      "userCount": 25
    }
  ],
  "recentUsers": [
    {
      "id": "user_456",
      "name": "John Doe",
      "email": "john@techcorp.com",
      "companyName": "TechCorp Inc",
      "createdAt": "2024-10-01T11:30:00Z"
    }
  ],
  "companyGrowth": [
    { "month": "2024-08", "count": 35 },
    { "month": "2024-09", "count": 42 },
    { "month": "2024-10", "count": 45 }
  ],
  "userGrowth": [
    { "month": "2024-08", "count": 980 },
    { "month": "2024-09", "count": 1120 },
    { "month": "2024-10", "count": 1250 }
  ],
  "revenueByMonth": [
    { "month": "2024-08", "revenue": 95000.00 },
    { "month": "2024-09", "revenue": 110000.00 },
    { "month": "2024-10", "revenue": 125000.50 }
  ]
}
```

**Admin Page Usage**:
- **Dashboard Tab**: All platform statistics and growth metrics
- **Charts**: Company/user growth visualization data
- **Recent Activity**: Latest companies and users for monitoring
- **Revenue Tracking**: Platform financial overview

### 2. GET /superadmin/companies
**Purpose**: Fetch all companies across the platform for management and oversight
**Method**: GET
**Auth**: Required (SuperAdmin only)
**Query Params**:
- `page`: Pagination page (default: 1)
- `limit`: Items per page (default: 20)
- `search`: Company name search term

**Response Structure**:
```json
{
  "companies": [
    {
      "id": "comp_123",
      "name": "TechCorp Inc",
      "taxId": "12-3456789",
      "address": "123 Main St, City, ST 12345",
      "currency": "USD",
      "timezone": "America/New_York",
      "industry": "Technology",
      "requireApproval": true,
      "requireReceipts": false,
      "autoApproveUnder": 100.00,
      "createdAt": "2024-01-15T09:00:00Z",
      "updatedAt": "2024-10-01T14:30:00Z",
      "userCount": 25,
      "totalRevenue": 15000.00
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

**Admin Page Usage**:
- **Companies Tab**: Complete company listing with management controls
- **Search Results**: Filtered company display
- **Company Management**: Edit/delete operations on individual companies

### 3. POST /superadmin/companies
**Purpose**: Create new companies in the platform
**Method**: POST
**Auth**: Required (SuperAdmin only)
**Request Body**:
```json
{
  "name": "New Company Inc",
  "taxId": "98-7654321",
  "address": "456 Business Ave, City, ST 67890",
  "currency": "USD",
  "timezone": "America/Los_Angeles",
  "industry": "Manufacturing",
  "requireApproval": true,
  "requireReceipts": true,
  "autoApproveUnder": 50.00
}
```

**Response**: Created company object with generated ID and timestamps

### 4. PATCH /superadmin/companies/:id
**Purpose**: Update existing company information and settings
**Method**: PATCH
**Auth**: Required (SuperAdmin only)
**Request Body**: Partial company object with fields to update
**Response**: Updated company object

### 5. DELETE /superadmin/companies/:id
**Purpose**: Permanently remove companies from the platform
**Method**: DELETE
**Auth**: Required (SuperAdmin only)
**Response**: Success confirmation
**Side Effects**: Cascading deletion of all company data (users, expenses, projects, etc.)

## User Management Endpoints

### 6. GET /superadmin/users
**Purpose**: Fetch all users across all companies for platform-wide user management
**Method**: GET
**Auth**: Required (SuperAdmin only)
**Query Params**:
- `page`: Pagination page
- `limit`: Items per page
- `search`: User name/email search
- `companyId`: Filter by specific company
- `role`: Filter by user role

**Response Structure**:
```json
{
  "users": [
    {
      "id": "user_123",
      "name": "John Doe",
      "email": "john@techcorp.com",
      "isSuperAdmin": false,
      "roleId": "role_456",
      "companyId": "comp_789",
      "companyName": "TechCorp Inc",
      "createdAt": "2024-01-15T10:00:00Z",
      "lastLogin": "2024-10-01T09:30:00Z",
      "status": "Active"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 1250,
    "pages": 25
  }
}
```

**Admin Page Usage**:
- **Users Tab**: Complete user listing with management controls
- **User Search**: Cross-company user filtering and search
- **Role Management**: Promotion/demotion operations

### 7. POST /superadmin/users/:id/promote
**Purpose**: Promote user to SuperAdmin role
**Method**: POST
**Auth**: Required (SuperAdmin only)
**Response**: Updated user object with `isSuperAdmin: true`

### 8. POST /superadmin/users/:id/demote
**Purpose**: Remove SuperAdmin role from user
**Method**: POST
**Auth**: Required (SuperAdmin only)
**Response**: Updated user object with `isSuperAdmin: false`

## Analytics Endpoints

### 9. GET /superadmin/analytics
**Purpose**: Fetch comprehensive platform analytics and usage metrics
**Method**: GET
**Auth**: Required (SuperAdmin only)

**Response Structure**:
```json
{
  "userEngagement": {
    "dailyActiveUsers": 450,
    "monthlyActiveUsers": 1180,
    "averageSessionDuration": 28.5,
    "featureUsage": {
      "expenses": 85,
      "timeTracking": 72,
      "projects": 65,
      "reports": 45
    }
  },
  "companyMetrics": {
    "averageUsersPerCompany": 28,
    "companyRetentionRate": 94.2,
    "newCompaniesThisMonth": 3,
    "churnedCompaniesThisMonth": 1
  },
  "financialMetrics": {
    "monthlyRecurringRevenue": 125000.50,
    "averageRevenuePerCompany": 2777.79,
    "growthRate": 12.5,
    "paymentSuccessRate": 98.7
  },
  "systemHealth": {
    "apiResponseTime": 245,
    "errorRate": 0.02,
    "uptimePercentage": 99.8,
    "databaseConnections": 23
  }
}
```

**Admin Page Usage**:
- **Analytics Tab**: Comprehensive platform performance metrics
- **System Monitoring**: Health and performance indicators
- **Business Intelligence**: Usage patterns and growth metrics

## Pricing Management Endpoints

### 10. GET /superadmin/pricing
**Purpose**: Fetch all pricing plans and configurations
**File**: `server/src/routes/superadmin/pricing.ts`
**Method**: GET
**Auth**: Required (SuperAdmin only)

### 11. POST /superadmin/pricing/plans
**Purpose**: Create new pricing plans
**Method**: POST
**Auth**: Required (SuperAdmin only)
**Request Body**: Complete pricing plan configuration

### 12. PATCH /superadmin/pricing/plans/:id
**Purpose**: Update existing pricing plans
**Method**: PATCH
**Auth**: Required (SuperAdmin only)
**Request Body**: Partial pricing plan updates

### 13. DELETE /superadmin/pricing/plans/:id
**Purpose**: Remove pricing plans
**Method**: DELETE
**Auth**: Required (SuperAdmin only)

**Admin Page Usage**:
- **Pricing Tab**: Complete pricing plan management
- **Plan Configuration**: Feature toggles and pricing tiers
- **Plan Lifecycle**: Activation, deactivation, and modification

## Data Processing Logic

### Dashboard Analytics Processing
```typescript
// Process platform statistics for dashboard display
const processDashboardData = (rawData: any) => ({
  // Format metrics for display
  totalCompanies: rawData.totalCompanies,
  totalUsers: rawData.totalUsers,
  totalRevenue: formatCurrency(rawData.totalRevenue),

  // Process growth data for charts
  companyGrowth: rawData.companyGrowth.map(item => ({
    month: formatMonth(item.month),
    count: item.count,
    growth: calculateGrowth(item.count, previousMonthCount)
  })),

  // Recent activity formatting
  recentCompanies: rawData.recentCompanies.map(company => ({
    ...company,
    formattedDate: formatDate(company.createdAt),
    userCount: `${company.userCount} users`
  }))
});
```

### User Management Processing
```typescript
// Process user data for cross-company management
const processUserData = (rawUsers: User[]) => {
  return rawUsers.map(user => ({
    ...user,
    displayRole: user.isSuperAdmin ? 'SuperAdmin' :
                 user.roleId ? getRoleName(user.roleId) : 'No Role',
    companyDisplay: user.companyName || 'No Company',
    statusDisplay: user.status || 'Active',
    lastLoginDisplay: user.lastLogin ? formatDate(user.lastLogin) : 'Never'
  }));
};
```

### Company Management Processing
```typescript
// Process company data for platform oversight
const processCompanyData = (rawCompanies: Company[]) => {
  return rawCompanies.map(company => ({
    ...company,
    revenueDisplay: formatCurrency(company.totalRevenue || 0),
    userCountDisplay: `${company.userCount} users`,
    createdDisplay: formatDate(company.createdAt),
    settingsSummary: buildSettingsSummary(company)
  }));
};
```

## Database Relationships

### Admin Data Flow (Platform-Wide)
```
SuperAdmin Console (Platform Management)
├── Company Table (Platform-wide)
│   ├── User Table (Company users) - One-to-many
│   ├── Expense Table (Company expenses) - Aggregations
│   ├── Project Table (Company projects) - Aggregations
│   └── Invoice Table (Company billing) - Revenue calculations
│
├── User Table (All users across platform)
│   ├── Company (User's company) - Many-to-one
│   └── Role (User's permissions) - Many-to-one
│
└── Platform Analytics (Computed from all tables)
    ├── Usage metrics (from all activity logs)
    ├── Financial metrics (from invoices/payments)
    └── System health (from monitoring data)
```

### Key Foreign Key Dependencies
- **Company.id** → Referenced by all company-scoped tables
- **User.companyId** → **Company.id** (User belongs to company)
- **User.roleId** → **Role.id** (User has role permissions)
- **All activity tables** → **Company.id** (Company-scoped data)

## Real-time Updates

### WebSocket Integration (Not Currently Implemented)
**Future Enhancement**: Real-time platform monitoring
```typescript
// Potential real-time dashboard updates
const subscribeToPlatformUpdates = () => {
  // Subscribe to platform-wide events
  subscribePlatform('company:created', handleCompanyCreated);
  subscribePlatform('user:promoted', handleUserPromoted);
  subscribePlatform('revenue:updated', handleRevenueUpdate);
};
```

### Current Implementation
- **Manual Refresh**: Dashboard data refreshes on tab changes
- **Optimistic Updates**: Immediate UI updates for user/company operations
- **Background Loading**: Data loads in background for performance

## Performance Considerations

### Data Fetching Strategy
- **Tab-based Loading**: Data loads only when tabs are accessed
- **Pagination**: Large datasets (companies, users) use pagination
- **Search Optimization**: Server-side search with debouncing
- **Caching Strategy**: Minimal caching due to sensitive admin data

### Optimization Opportunities
- **Background Refresh**: Periodic dashboard data updates
- **Incremental Loading**: Load analytics data progressively
- **Virtual Scrolling**: For very large user/company lists
- **API Batching**: Combine related admin API calls

## Security Considerations

### Access Control
- **SuperAdmin Only**: All endpoints require `isSuperAdmin: true`
- **Platform Scope**: Access to all companies and users in the platform
- **Audit Logging**: All administrative actions are logged
- **Rate Limiting**: Administrative operations may have rate limits

### Data Protection
- **PII Handling**: User and company data requires careful handling
- **Encryption**: Sensitive data encrypted at rest and in transit
- **Access Logging**: All data access is logged for compliance
- **GDPR Compliance**: Data subject rights and deletion capabilities

## Monitoring & Analytics

### Usage Tracking
- **Admin Actions**: Track SuperAdmin console usage patterns
- **Tab Usage**: Monitor which admin tabs are accessed most
- **Operation Frequency**: Track frequency of CRUD operations
- **Search Patterns**: Analyze admin search and filtering behavior

### Performance Metrics
- **Page Load Times**: Admin console loading performance
- **API Response Times**: Administrative operation latency
- **Search Performance**: Admin search query response times
- **Concurrent Usage**: Multiple SuperAdmin usage monitoring

## Future Enhancements

### Advanced Analytics
- **Real-time Dashboards**: Live platform health monitoring
- **Predictive Analytics**: Growth forecasting and churn prediction
- **Custom Reports**: Configurable admin reporting
- **API Usage Tracking**: Platform API consumption analytics

### Enhanced Management
- **Bulk Operations**: Multi-company/user operations
- **Advanced Filtering**: Complex search and filter capabilities
- **Automation**: Scheduled admin tasks and workflows
- **Integration APIs**: Third-party admin tool integrations

The Admin page API architecture supports comprehensive platform administration with strict security controls, extensive audit capabilities, and scalable multi-tenant management across the entire RenBooks application.
