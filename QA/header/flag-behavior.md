# Header Component Feature Flags

## Overview
The Header component uses feature flags to control the availability and behavior of various features. These flags allow for gradual rollout, A/B testing, and safe feature deployment. The component integrates with the application's feature flag system to dynamically enable/disable functionality based on user roles, company settings, and experimental features.

## Current Feature Flags

### 1. Search Functionality Flags

#### `renbooks_search_enabled`
**Type**: Local Storage Boolean Flag
**Default**: `true`
**Purpose**: Controls availability of global search functionality
**Scope**: Per-user (localStorage)
**Implementation**:
```typescript
const [searchEnabled] = useState<boolean>(() =>
  (typeof window !== 'undefined' ? (localStorage.getItem('renbooks_search_enabled') !== 'false') : true)
);
```

**Behavior When Disabled**:
- Desktop search button hidden
- Mobile search button hidden
- Global search shortcut (`⌘K`) disabled
- GlobalSearch modal cannot be opened
- Mobile search modal redirects to informational message

**Testing Scenarios**:
- **Enabled**: Full search functionality available
- **Disabled**: Search UI elements hidden, shortcuts disabled
- **Toggle**: Real-time behavior change without page reload

### 2. Work Session Flags (Future)

#### `renbooks_session_tracking_enabled`
**Type**: Environment Variable
**Default**: `true`
**Purpose**: Controls work session tracking functionality
**Scope**: Application-wide
**Planned Implementation**:
```typescript
const sessionTrackingEnabled = process.env.REACT_APP_SESSION_TRACKING_ENABLED !== 'false';
```

**Behavior When Disabled**:
- Clock in/out buttons hidden
- Session timer hidden
- Work session status badges hidden
- Session-related API calls disabled
- Location tracking disabled

### 3. Notification System Flags (Future)

#### `renbooks_notifications_enabled`
**Type**: Database Feature Flag
**Default**: `false` (currently demo implementation)
**Purpose**: Controls real-time notification system
**Scope**: Company-wide
**Planned Implementation**:
```typescript
const notificationsEnabled = await api.get('/features/notifications');
```

**Behavior When Disabled**:
- Notification bell shows static indicator
- Notification modal shows demo content
- WebSocket connections disabled
- Real-time updates disabled
- Notification preferences hidden

#### `renbooks_push_notifications_enabled`
**Type**: User Preference + Feature Flag
**Default**: `false`
**Purpose**: Controls browser push notification delivery
**Scope**: Per-user
**Planned Implementation**:
```typescript
const pushEnabled = user?.notificationPreferences?.pushEnabled &&
                   await checkBrowserPushSupport();
```

**Behavior When Disabled**:
- Push notification permission not requested
- Push notification APIs disabled
- Fallback to in-app notifications only

### 4. Company Switching Flags

#### SuperAdmin Role Check
**Type**: Database Role Flag
**Default**: `false`
**Purpose**: Controls company switching functionality
**Scope**: Per-user (role-based)
**Implementation**:
```typescript
const canSwitchCompanies = user?.isSuperAdmin || false;
```

**Behavior When Disabled**:
- Company switcher dropdown hidden
- Company switching API calls blocked
- Multi-company UI elements hidden
- Single-company context enforced

### 5. Theme System Flags

#### `renbooks_theme_system_enabled`
**Type**: Environment Variable
**Default**: `true`
**Purpose**: Controls theme customization system
**Scope**: Application-wide
**Implementation**:
```typescript
const themeSystemEnabled = process.env.REACT_APP_THEME_SYSTEM_ENABLED !== 'false';
```

**Behavior When Disabled**:
- Theme selection dropdown hidden
- Default theme enforced
- Theme toggle buttons hidden
- CSS custom properties not applied

#### `renbooks_redaissa_theme_enabled`
**Type**: Environment Variable
**Default**: `true`
**Purpose**: Controls RedAIssa theme availability
**Scope**: Application-wide
**Implementation**:
```typescript
const redAissaThemeEnabled = process.env.REACT_APP_REDAISSA_THEME_ENABLED !== 'false';
```

**Behavior When Disabled**:
- RedAIssa theme option hidden from dropdown
- Default theme fallback applied
- Red-themed components use default colors

### 6. MFA Flags

#### `renbooks_mfa_enabled`
**Type**: Environment Variable + User Setting
**Default**: `true`
**Purpose**: Controls MFA functionality availability
**Scope**: Application-wide with user opt-in
**Implementation**:
```typescript
const mfaAvailable = process.env.REACT_APP_MFA_ENABLED !== 'false';
const mfaEnabled = user?.mfaEnabled || false;
```

**Behavior When Disabled**:
- MFA tab hidden from profile modal
- MFA setup options not available
- Authenticator app integration disabled
- Backup codes not generated

### 7. Geolocation Flags

#### `renbooks_geolocation_enabled`
**Type**: Environment Variable + Browser Permission
**Default**: `true`
**Purpose**: Controls location tracking for work sessions
**Scope**: Application-wide with user consent
**Implementation**:
```typescript
const geolocationEnabled = process.env.REACT_APP_GEOLOCATION_ENABLED !== 'false' &&
                          'geolocation' in navigator;
```

**Behavior When Disabled**:
- Location tracking disabled
- City display hidden from session status
- Geolocation API calls skipped
- Location-based features disabled

### 8. Advanced Profile Flags (Future)

#### `renbooks_advanced_profile_enabled`
**Type**: Environment Variable
**Default**: `true`
**Purpose**: Controls extended profile fields
**Scope**: Application-wide
**Implementation**:
```typescript
const advancedProfileEnabled = process.env.REACT_APP_ADVANCED_PROFILE_ENABLED !== 'false';
```

**Behavior When Disabled**:
- Additional profile fields hidden (date of birth, nationality, etc.)
- Basic profile editing only
- Extended user information not collected
- Profile modal simplified

## Flag Management System

### Flag Sources

#### 1. Environment Variables
**Purpose**: Application-wide feature control
**Implementation**: Vite environment variables
**Examples**:
- `VITE_SEARCH_ENABLED=true`
- `VITE_SESSION_TRACKING_ENABLED=true`
- `VITE_NOTIFICATIONS_ENABLED=false`

#### 2. Local Storage
**Purpose**: User-specific feature preferences
**Implementation**: Browser localStorage API
**Examples**:
- `renbooks_search_enabled=true`
- `renbooks_theme_preference=default`

#### 3. Database Flags
**Purpose**: Dynamic feature control per user/company
**Implementation**: Database feature flag table
**Examples**:
- User notification preferences
- Company feature entitlements
- Role-based feature access

#### 4. Runtime Checks
**Purpose**: Browser capability and permission checks
**Implementation**: Navigator API and permission checks
**Examples**:
- Geolocation API availability
- Push notification support
- Service worker compatibility

### Flag Evaluation Hierarchy
```
1. Environment Variable (Application-wide override)
   ↓
2. Database Flag (User/Company specific)
   ↓
3. Local Storage (User preference)
   ↓
4. Runtime Check (Browser capability)
   ↓
5. Default Value (Fail-safe)
```

## Testing Flag Combinations

### Flag Test Matrix

| Flag Combination | Expected Behavior | Test Cases |
|------------------|-------------------|------------|
| All flags enabled | Full header functionality | Complete feature verification |
| Search disabled | Search UI hidden, shortcuts disabled | Search accessibility test |
| Company switching disabled | Switcher hidden for non-SuperAdmin | Permission boundary test |
| Theme system disabled | Default theme only | Theme fallback test |
| MFA disabled | MFA options hidden | Authentication flow test |
| Geolocation disabled | Location features hidden | Privacy compliance test |
| Notifications disabled | Demo notifications only | Notification system test |

### A/B Testing Scenarios

#### Search Experience Testing
```typescript
// Flag-based search experience variations
const searchExperience = featureFlags.searchExperience || 'standard';

if (searchExperience === 'enhanced') {
  // Show advanced search features
  setShowAnalytics(true);
  setShowFilters(true);
} else if (searchExperience === 'minimal') {
  // Hide advanced features
  setShowAnalytics(false);
  setShowFilters(false);
}
```

#### Theme Testing
```typescript
// A/B test different theme experiences
const themeVariant = featureFlags.themeVariant || 'default';

switch (themeVariant) {
  case 'redAissa':
    return 'RedAIssa theme colors';
  case 'dark':
    return 'Dark mode optimized';
  case 'auto':
    return 'System preference based';
  default:
    return 'Default theme';
}
```

## Flag Rollout Strategies

### Gradual Rollout
```typescript
// Percentage-based feature rollout
const rolloutPercentage = 25; // 25% of users
const userRolloutKey = user.id.slice(-2); // Last 2 chars of user ID
const isInRollout = parseInt(userRolloutKey, 16) % 100 < rolloutPercentage;

if (isInRollout) {
  enableNewFeature();
}
```

### Role-Based Rollout
```typescript
// Feature rollout by user role
const roleBasedRollout = {
  SuperAdmin: true,  // 100% rollout for SuperAdmin
  Admin: featureFlags.adminRolloutEnabled,
  Manager: featureFlags.managerRolloutEnabled,
  Employee: featureFlags.employeeRolloutEnabled
};

const canAccessFeature = roleBasedRollout[user.role] || false;
```

### Company-Based Rollout
```typescript
// Feature rollout by company
const companyRolloutList = featureFlags.companyRolloutList || [];
const isCompanyInRollout = companyRolloutList.includes(user.companyId);

if (isCompanyInRollout) {
  enableCompanyFeature();
}
```

## Flag Monitoring and Analytics

### Feature Usage Tracking
```typescript
// Track feature flag usage
const trackFeatureUsage = (featureName: string, enabled: boolean) => {
  analytics.track('feature_flag_usage', {
    feature: featureName,
    enabled,
    userId: user.id,
    companyId: user.companyId,
    timestamp: new Date(),
    userAgent: navigator.userAgent
  });
};
```

### Flag Performance Monitoring
```typescript
// Monitor feature flag evaluation performance
const measureFlagEvaluation = (flagName: string, evaluationTime: number) => {
  if (evaluationTime > 10) { // More than 10ms
    console.warn(`Slow feature flag evaluation: ${flagName} took ${evaluationTime}ms`);
  }

  analytics.track('feature_flag_performance', {
    flag: flagName,
    evaluationTime,
    userId: user.id
  });
};
```

## Security Considerations

### Flag-Based Security Controls
```typescript
// Security-sensitive feature flags
const securityFlags = {
  mfaRequired: process.env.REACT_APP_MFA_REQUIRED === 'true',
  companyIsolationEnabled: true, // Always enabled for security
  sessionEncryptionEnabled: process.env.REACT_APP_SESSION_ENCRYPTION !== 'false',
  auditLoggingEnabled: process.env.REACT_APP_AUDIT_LOGGING !== 'false'
};

// Enforce security flags
if (securityFlags.mfaRequired && !user.mfaEnabled) {
  // Force MFA setup
  setIsMFAOpen(true);
}
```

### Flag Tampering Prevention
```typescript
// Validate localStorage flags against server state
const validateLocalStorageFlags = async () => {
  const serverFlags = await api.get('/user/feature-flags');
  const localFlags = getLocalStorageFlags();

  // Check for tampering
  const tamperedFlags = Object.keys(localFlags).filter(
    key => localFlags[key] !== serverFlags[key]
  );

  if (tamperedFlags.length > 0) {
    // Reset tampered flags
    tamperedFlags.forEach(flag => {
      localStorage.removeItem(`renbooks_${flag}`);
    });

    // Log security event
    analytics.track('feature_flag_tampering_detected', {
      tamperedFlags,
      userId: user.id
    });
  }
};
```

## Future Flag Enhancements

### Advanced Flag Management
- **Flag Dependencies**: Features that depend on other flags
- **Flag Scheduling**: Time-based feature activation
- **Flag Overrides**: Emergency feature disable capabilities
- **Flag Analytics**: Usage patterns and effectiveness metrics

### Integration with Feature Management Systems
- **LaunchDarkly Integration**: External feature flag management
- **Split.io Integration**: Advanced A/B testing capabilities
- **Firebase Remote Config**: Mobile-web feature consistency
- **Custom Flag Service**: Internal feature flag infrastructure

### Automated Flag Testing
```typescript
// Automated flag combination testing
describe('Feature Flag Combinations', () => {
  const flagCombinations = generateFlagCombinations();

  flagCombinations.forEach(combination => {
    test(`should work correctly with flags: ${JSON.stringify(combination)}`, () => {
      // Set flag combination
      setFeatureFlags(combination);

      // Test header behavior
      render(<Header />);

      // Verify expected UI state
      verifyFlagBehavior(combination);
    });
  });
});
```

The Header component's feature flag system provides flexible, secure, and testable control over all functionality. The flag architecture supports gradual rollouts, A/B testing, and emergency controls while maintaining security and performance standards.
