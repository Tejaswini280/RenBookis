# Dashboard Feature Flag Behavior

## Overview
The Dashboard currently has **minimal feature flag usage**. Most features are controlled by RBAC permissions rather than feature flags. However, there are some development-specific features and configuration-driven behaviors.

## Current Feature Flags

### Development Environment Flags

#### Database Seeding Feature
**Flag Type**: Environment-based
**Flag Name**: `NODE_ENV === 'development'`
**Location**: `src/pages/Dashboard.tsx:270-281`
**Behavior**:
```typescript
// Only show seed button in development environment
{config.isDevelopment && (
  <Button onClick={handleSeedDatabase} ...>
    Seed Database
  </Button>
)}
```

**States**:
- **ON (Development)**: Seed button visible and functional
- **OFF (Production/Staging)**: Seed button hidden

**Testing Requirements**:
- ✅ Verify button visible in development
- ✅ Verify button hidden in production
- ✅ Verify API endpoint blocked in production

#### Chart Palette Switcher
**Flag Type**: Environment-based
**Flag Name**: `NODE_ENV === 'development'`
**Location**: `src/pages/Dashboard.tsx:257-268`
**Behavior**:
```typescript
// Palette switcher for interactive colors
{chartColors.palette.map((color, idx) => (
  <button onClick={() => setPaletteIndex(idx)} ... />
))}
```

**States**:
- **ON (Development)**: Palette switcher visible
- **OFF (Production/Staging)**: Palette switcher hidden

**Testing Requirements**:
- ✅ Verify switcher visible in development
- ✅ Verify switcher hidden in production
- ✅ Verify default palette used in production

### Configuration-Based Flags

#### Auto-Approval Settings
**Flag Type**: Database configuration
**Flag Name**: `Company.autoApproveUnder`
**Location**: Backend expense processing logic
**Behavior**: Controls automatic expense approval threshold

**States**:
- **Enabled**: Expenses under threshold auto-approved
- **Disabled**: All expenses require manual approval

#### Require Receipts Setting
**Flag Type**: Database configuration
**Flag Name**: `Company.requireReceipts`
**Location**: Backend expense validation
**Behavior**: Controls whether receipts are required for expenses

**States**:
- **ON**: Receipts mandatory for expense submission
- **OFF**: Receipts optional

## Planned Feature Flags (Not Yet Implemented)

### Dashboard Customization Flags

#### Advanced Analytics Toggle
**Planned Flag**: `dashboard.advancedAnalytics.enabled`
**Purpose**: Control visibility of advanced analytics features
**Current State**: Not implemented (analytics always available to authorized users)

#### Real-time Updates Toggle
**Planned Flag**: `dashboard.realtime.enabled`
**Purpose**: Control WebSocket real-time updates
**Current State**: Always enabled for authenticated users

#### Export Features Toggle
**Planned Flag**: `dashboard.export.enabled`
**Purpose**: Control data export capabilities
**Current State**: Not implemented

### Performance Flags

#### Lazy Loading Toggle
**Planned Flag**: `dashboard.lazyLoading.enabled`
**Purpose**: Control component lazy loading
**Current State**: Always enabled

#### Caching Toggle
**Planned Flag**: `dashboard.caching.enabled`
**Purpose**: Control client-side data caching
**Current State**: Always enabled via React Query

## Flag Management Architecture

### Current Implementation
```typescript
// config.ts - Environment-based flags
export const config = {
  isDevelopment: import.meta.env.DEV,
  isProduction: import.meta.env.PROD,
  // ... other config
};
```

### Planned Implementation (Future)
```typescript
// Feature flag service (planned)
interface FeatureFlags {
  dashboard: {
    advancedAnalytics: boolean;
    realtime: boolean;
    export: boolean;
    lazyLoading: boolean;
    caching: boolean;
  };
  // ... other feature areas
}
```

## Testing Strategy for Feature Flags

### Environment-Based Flags

#### Development Features Test Cases
```
Given user is in development environment
When dashboard loads
Then seed database button is visible
And chart palette switcher is visible

Given user is in production environment
When dashboard loads
Then seed database button is hidden
And chart palette switcher is hidden
```

#### Configuration Flags Test Cases
```
Given company has auto-approval enabled
When expense is submitted under threshold
Then expense is automatically approved

Given company requires receipts
When expense is submitted without receipt
Then submission is rejected with validation error
```

### Flag Toggle Testing
```
Given feature flag is enabled
When user accesses feature
Then feature works as expected

Given feature flag is disabled
When user attempts to access feature
Then appropriate fallback behavior occurs
```

## Rollout Strategy

### Flag Categories
1. **Development Flags**: Only active in development environment
2. **Beta Flags**: Available in staging for testing
3. **Production Flags**: Controlled rollout to production users
4. **User-Specific Flags**: Based on user properties or A/B testing

### Flag Lifecycle
1. **Development**: Flag created and tested locally
2. **Staging**: Flag tested with real data and users
3. **Production Rollout**: Gradual rollout with monitoring
4. **Cleanup**: Flags removed after feature stabilization

## Monitoring and Analytics

### Flag Usage Tracking
- Track which users interact with flagged features
- Monitor performance impact of enabled features
- Collect feedback on feature usage

### A/B Testing Support
- User segmentation for feature testing
- Performance comparison between flag states
- Automated rollout based on success metrics

## Security Considerations

### Flag Validation
- Server-side validation of client-sent flag states
- Audit logging of flag state changes
- Protection against flag manipulation

### Data Privacy
- Feature flags should not expose sensitive configuration
- User-specific flags should respect privacy settings
- Audit trails for flag-related data access

## Migration Path

### From Current State
1. **Phase 1**: Implement basic flag service
2. **Phase 2**: Migrate environment checks to flag service
3. **Phase 3**: Add database-driven flags
4. **Phase 4**: Implement advanced flag management

### Backward Compatibility
- Existing environment checks continue to work
- New flags are additive (don't break existing features)
- Graceful degradation when flags are unavailable

## Summary

**Current State**: Minimal feature flags, mostly environment-based
**Planned State**: Comprehensive flag management system
**Testing Coverage**: Basic environment flag testing implemented
**Security**: Server-side validation required for production flags

The dashboard currently relies on RBAC for most access control, with feature flags used primarily for development-specific features. Future enhancements will introduce more granular feature control.
