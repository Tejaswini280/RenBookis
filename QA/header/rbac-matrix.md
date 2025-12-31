# Header Component RBAC Matrix

## Overview
The Header component implements comprehensive role-based access control (RBAC) across all its features. Access to functionality varies based on user roles (Employee, Manager, Admin, SuperAdmin) and authentication status. The component dynamically shows/hides features based on permissions while maintaining a clean, uncluttered interface for all users.

## User Roles Definition

### 1. Employee
**Description**: Basic user role with access to personal productivity features
**Permissions**: Limited to personal account management and basic functionality
**Company Access**: Single company (their assigned company)

### 2. Manager
**Description**: Supervisory role with team management capabilities
**Permissions**: Enhanced access to team-related features and reporting
**Company Access**: Single company with expanded team visibility

### 3. Admin
**Description**: Company administrator with configuration and user management rights
**Permissions**: Full company administration including user management
**Company Access**: Single company administration

### 4. SuperAdmin
**Description**: Platform administrator with cross-company access
**Permissions**: Platform-wide administration and company switching
**Company Access**: Multi-company access with switching capabilities

## Feature Access Matrix

### Core Navigation Features

| Feature | Employee | Manager | Admin | SuperAdmin | Notes |
|---------|----------|---------|-------|------------|-------|
| **Mobile Menu Toggle** | ✅ | ✅ | ✅ | ✅ | All authenticated users |
| **Mobile Search** | ✅ | ✅ | ✅ | ✅ | All authenticated users |
| **Desktop Search** | ✅ | ✅ | ✅ | ✅ | All authenticated users |
| **Global Search Shortcut (⌘K)** | ✅ | ✅ | ✅ | ✅ | All authenticated users |

### Company Management Features

| Feature | Employee | Manager | Admin | SuperAdmin | Notes |
|---------|----------|---------|-------|------------|-------|
| **Company Switcher Display** | ❌ | ❌ | ❌ | ✅ | SuperAdmin only |
| **Company Switching Action** | ❌ | ❌ | ❌ | ✅ | Requires SuperAdmin role |
| **Multi-Company Access** | ❌ | ❌ | ❌ | ✅ | Platform-wide visibility |

### Work Session Features

| Feature | Employee | Manager | Admin | SuperAdmin | Notes |
|---------|----------|---------|-------|------------|-------|
| **Clock In/Out Button** | ✅ | ✅ | ✅ | ✅ | All authenticated users |
| **Session Timer Display** | ✅ | ✅ | ✅ | ✅ | When session active |
| **Work Session Status Badge** | ✅ | ✅ | ✅ | ✅ | Visual status indicator |
| **Location Display** | ✅ | ✅ | ✅ | ✅ | If geolocation available |
| **Idle Warning** | ✅ | ✅ | ✅ | ✅ | Automatic idle detection |
| **Session Conflict Resolution** | ✅ | ✅ | ✅ | ✅ | Multi-session handling |

### Notification Features

| Feature | Employee | Manager | Admin | SuperAdmin | Notes |
|---------|----------|---------|-------|------------|-------|
| **Notification Bell** | ✅ | ✅ | ✅ | ✅ | All authenticated users |
| **Notification Modal** | ✅ | ✅ | ✅ | ✅ | Static demo implementation |
| **Real-time Notifications** | 🔄 | 🔄 | 🔄 | 🔄 | Planned future feature |

### User Profile Features

| Feature | Employee | Manager | Admin | SuperAdmin | Notes |
|---------|----------|---------|-------|------------|-------|
| **User Dropdown Menu** | ✅ | ✅ | ✅ | ✅ | All authenticated users |
| **Profile Settings Modal** | ✅ | ✅ | ✅ | ✅ | Personal profile management |
| **Avatar Upload** | ✅ | ✅ | ✅ | ✅ | File upload capability |
| **Password Change** | ✅ | ✅ | ✅ | ✅ | Secure password updates |
| **MFA Setup** | ✅ | ✅ | ✅ | ✅ | Two-factor authentication |
| **Theme Selection** | ✅ | ✅ | ✅ | ✅ | UI customization |

### Administrative Features

| Feature | Employee | Manager | Admin | SuperAdmin | Notes |
|---------|----------|---------|-------|------------|-------|
| **API Health Indicator** | ❌ | ❌ | ✅ | ✅ | Admin+ visibility |
| **System Status Display** | ❌ | ❌ | ✅ | ✅ | Platform health monitoring |

## Permission Enforcement Points

### Client-Side Permission Checks

#### 1. Company Switcher Visibility
```typescript
// Only show company switcher for SuperAdmin users
{companies.length > 1 && (
  <div className="hidden lg:block ml-4">
    {/* Company switcher component */}
  </div>
)}
```

#### 2. SuperAdmin-Only Actions
```typescript
const switchCompany = async (companyId: string) => {
  if (!user?.isSuperAdmin) {
    alert('Company switching is only available for SuperAdmin users');
    return;
  }
  // Proceed with company switching
};
```

#### 3. Role-Based UI Rendering
```typescript
// API health indicator only for Admin+ roles
{user?.role === 'Admin' || user?.isSuperAdmin ? (
  <span className="api-health-indicator">...</span>
) : null}
```

### Server-Side Permission Validation

#### API Endpoint Permissions

| Endpoint | Employee | Manager | Admin | SuperAdmin | Validation |
|----------|----------|---------|-------|------------|------------|
| `GET /users/me` | ✅ | ✅ | ✅ | ✅ | Authenticated user only |
| `PATCH /users/me` | ✅ | ✅ | ✅ | ✅ | Own profile only |
| `POST /auth/change-password` | ✅ | ✅ | ✅ | ✅ | Authenticated user only |
| `GET /companies/me` | ✅ | ✅ | ✅ | ✅ | User's company only |
| `GET /superadmin/companies` | ❌ | ❌ | ❌ | ✅ | SuperAdmin required |
| `POST /superadmin/switch-company` | ❌ | ❌ | ❌ | ✅ | SuperAdmin required |
| `POST /sessions/start` | ✅ | ✅ | ✅ | ✅ | Authenticated user only |
| `POST /sessions/end` | ✅ | ✅ | ✅ | ✅ | Session owner only |
| `GET /search/*` | ✅ | ✅ | ✅ | ✅ | Company-scoped results |

## Access Control Implementation

### Authentication State Management
```typescript
// Header component authentication checks
const { user, logout } = useAuth();

// All header features require authentication
if (!user) {
  // Redirect to login or hide authenticated features
  return null;
}
```

### Role-Based Feature Flags
```typescript
// Feature availability based on roles
const featureFlags = {
  companySwitcher: user?.isSuperAdmin || false,
  apiHealthIndicator: ['Admin', 'SuperAdmin'].includes(user?.role || ''),
  advancedSearch: true, // Available to all authenticated users
  sessionManagement: true, // Available to all authenticated users
};
```

### Conditional Rendering Patterns
```typescript
// SuperAdmin-only company switcher
{user?.isSuperAdmin && companies.length > 1 && (
  <CompanySwitcher
    companies={companies}
    currentCompany={currentCompany}
    onSwitchCompany={switchCompany}
  />
)}

// Admin-only API health indicator
{(user?.role === 'Admin' || user?.isSuperAdmin) && (
  <ApiHealthIndicator apiOnline={apiOnline} />
)}
```

## Security Considerations

### Permission Bypass Prevention
- **Server Validation**: All sensitive operations validated server-side
- **Token Verification**: JWT tokens checked for role claims
- **Audit Logging**: All permission checks and role changes logged
- **Session Validation**: Active sessions verified for role consistency

### Data Access Control
- **Company Isolation**: Users can only access their company's data
- **SuperAdmin Scope**: SuperAdmin can access all companies but with audit trails
- **Field-Level Security**: Sensitive user data protected by role checks
- **API Rate Limiting**: Role-based rate limits prevent abuse

### UI Security
- **Hidden Features**: Non-accessible features completely hidden from UI
- **Disabled States**: Insufficient permission actions show clear messaging
- **Secure Defaults**: Most restrictive permissions by default
- **Input Validation**: All user inputs validated before API calls

## Testing Scenarios by Role

### Employee Role Testing
```typescript
describe('Header - Employee Role', () => {
  test('should show basic features for Employee', () => {
    // Arrange: Login as Employee
    // Assert: Company switcher hidden
    // Assert: API health indicator hidden
    // Assert: Basic features (search, profile, sessions) visible
  });

  test('should restrict SuperAdmin-only actions', () => {
    // Attempt company switching
    // Assert: Permission denied message
    // Assert: No API call made
  });
});
```

### SuperAdmin Role Testing
```typescript
describe('Header - SuperAdmin Role', () => {
  test('should show all features for SuperAdmin', () => {
    // Arrange: Login as SuperAdmin
    // Assert: Company switcher visible
    // Assert: API health indicator visible
    // Assert: All features accessible
  });

  test('should allow company switching', () => {
    // Click company switcher
    // Select different company
    // Assert: API call made
    // Assert: Page reload triggered
  });
});
```

## Permission Edge Cases

### 1. Role Changes During Session
- **Scenario**: User role changed while logged in
- **Handling**: Token refresh required, UI updates on next API call
- **Security**: Server validates permissions on each request

### 2. Company Switching Conflicts
- **Scenario**: Switching companies during active operations
- **Handling**: Clear user feedback, operation cancellation if needed
- **Security**: New company context validated before switching

### 3. Session Expiration
- **Scenario**: JWT token expires during header interaction
- **Handling**: Automatic logout, redirect to login
- **Security**: All API calls fail gracefully with re-authentication

### 4. Network Issues
- **Scenario**: API calls fail during permission checks
- **Handling**: Graceful degradation, offline mode where possible
- **Security**: No security bypass due to network issues

## Audit and Compliance

### Permission Audit Logging
```typescript
// All permission checks logged
const auditLog = {
  userId: user.id,
  action: 'company_switch_attempt',
  resource: 'company',
  resourceId: targetCompanyId,
  allowed: user.isSuperAdmin,
  timestamp: new Date(),
  ipAddress: getClientIP(),
  userAgent: navigator.userAgent
};
```

### Compliance Requirements
- **GDPR**: User data access controlled by explicit consent
- **SOX**: Administrative actions logged for financial compliance
- **HIPAA**: Medical data access restricted (if applicable)
- **Industry Standards**: Role-based access following best practices

## Future Permission Enhancements

### Granular Permissions
- **Feature-Level Access**: Individual feature permissions beyond roles
- **Time-Based Access**: Schedule-based permission activation
- **Contextual Permissions**: Location or device-based access control
- **Approval Workflows**: Multi-step permission approval processes

### Advanced Role Management
- **Custom Roles**: Organization-defined roles beyond standard ones
- **Role Inheritance**: Hierarchical permission inheritance
- **Temporary Roles**: Time-limited elevated permissions
- **Delegated Access**: Permission delegation to other users

### Enhanced Security Features
- **Multi-Factor Authentication**: Mandatory for sensitive operations
- **Device Trust**: Device-based access control
- **Behavioral Analysis**: Unusual access pattern detection
- **Zero-Trust Architecture**: Continuous permission validation

The Header component's RBAC implementation ensures secure, role-appropriate access to all features while maintaining a clean user experience. The permission system is designed to be extensible and audit-ready for enterprise compliance requirements.
