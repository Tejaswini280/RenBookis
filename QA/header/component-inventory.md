# Header Component Inventory

## Overview
The Header component is a critical application-wide navigation and control interface that provides global functionality accessible from every page in RenBooks. It serves as the primary interaction point for search, notifications, work session management, user profile, and company switching capabilities. The component is highly complex with multiple interdependent features and state management requirements.

## Primary Component: Header.tsx

### Scope and Purpose
- **File**: `src/components/layout/Header.tsx`
- **Usage**: Global navigation header rendered on all authenticated pages
- **Props**: `{ onMenuClick: () => void }` - callback for mobile menu toggle
- **Key Features**: Search, notifications, work sessions, user profile, company switching
- **User Roles**: All authenticated users with role-specific feature visibility

### Component Architecture
```
Header (Main Container)
├── Left Section
│   ├── Mobile Menu Toggle (mobile only)
│   ├── Mobile Search Trigger (mobile only)
│   └── Global Search (desktop)
│       ├── Search Input with Keyboard Shortcut
│       └── GlobalSearch Modal Component
├── Center Section (empty - reserved for branding)
└── Right Section
    ├── Work Session Display
    │   ├── Clock In/Out Status
    │   ├── Session Timer Badge
    │   └── Location Display
    ├── API Health Indicator
    ├── Notifications Bell
    │   └── Notifications Modal
    └── User Profile Dropdown
        ├── User Info Display
        ├── Theme Selection
        ├── Profile Settings Modal
        └── Sign Out Action
```

## Sub-Components and Dependencies

### 1. GlobalSearch Component
**File**: `src/components/search/GlobalSearch.tsx`
**Purpose**: Advanced global search functionality with filtering and suggestions
**Features**:
- Real-time search with debouncing
- Type filtering (expenses, employees, projects, invoices)
- Advanced filters (date range, amount range, sorting)
- Search suggestions and analytics
- Keyboard navigation and accessibility

### 2. TimerBadge Sub-Component
**Purpose**: Animated digital timer display for work sessions
**Features**:
- Real-time seconds counter with animation
- Responsive sizing (sm/md)
- Theme-aware styling with gradient backgrounds
- Accessibility-friendly time display

### 3. WorkSession Hook Integration
**File**: `src/hooks/useWorkSession.ts`
**Purpose**: Comprehensive work session management
**Features**:
- Session start/end tracking
- Activity monitoring and idle detection
- Geolocation and device tracking
- Offline support with pending action queuing
- Session conflict resolution

### 4. ThemeProvider Integration
**File**: `src/components/ui/ThemeProvider.tsx`
**Purpose**: Application theming system
**Features**:
- Light/dark mode toggle
- Theme variant selection (Default/RedAIssa)
- Persistent theme preferences
- CSS custom properties for dynamic theming

### 5. Modal Components
- **Profile Modal**: User profile management with tabs
- **Notifications Modal**: Static notification display (demo)
- **MFA Modal**: Two-factor authentication setup
- **Session Conflict Resolver**: Multi-session conflict handling

## Core Functionality Areas

### Search Functionality
**Global Search Integration**:
- **Keyboard Shortcut**: `⌘K` (Mac) / `Ctrl+K` (Windows/Linux)
- **Debounced Search**: 300ms delay to prevent excessive API calls
- **Multi-Type Search**: Expenses, employees, documents, projects, invoices
- **Advanced Filtering**: Date ranges, amount ranges, sorting options
- **Search Suggestions**: Real-time suggestions based on user input
- **Search Analytics**: Usage statistics and popular search terms

**Mobile Search**:
- **Touch-Optimized**: Large touch targets for mobile devices
- **Modal Interface**: Full-screen search on mobile devices
- **Progressive Enhancement**: Redirects to GlobalSearch component

### Company Switching (SuperAdmin Only)
**Company Switcher Component**:
- **Role-Based Visibility**: Only visible to SuperAdmin users
- **Company List**: Dynamic loading from `/companies` endpoint
- **Current Company Display**: Shows selected company name
- **Switching Process**: API call to `/superadmin/switch-company`
- **State Management**: Page reload after successful company switch
- **Loading States**: Spinner and status messages during switching

### Notifications System
**Bell Icon Functionality**:
- **Notification Badge**: Red indicator dot for new notifications
- **Modal Display**: Static demo notifications with example data
- **Future Enhancement**: Real-time notification updates via WebSocket
- **Accessibility**: Proper ARIA labels and keyboard navigation

**Notification Types Supported**:
- Expense approvals/rejections
- Invoice status changes
- Project assignments
- General system notifications

### Work Session Management
**Clock In/Out System**:
- **Visual Status Indicators**: Green "Clocked In" badge vs gray "Off Duty"
- **Timer Display**: Real-time session duration with animated seconds
- **Geolocation Tracking**: City-level location display for active sessions
- **Idle Detection**: Automatic pause after 30 minutes of inactivity
- **Offline Support**: Local session creation with sync when online

**Session Features**:
- **Activity Monitoring**: Comprehensive user activity tracking
- **Heartbeat System**: Server communication every 5-10 minutes
- **Auto-logout**: Extended inactivity logout (2 hours)
- **Session Conflicts**: Detection and resolution of multiple active sessions

### Time Display
**Real-time Clock**:
- **TimerBadge Component**: Animated digital timer with theme support
- **Session Duration**: Hours:minutes:seconds format
- **Responsive Design**: Different sizes for desktop/mobile
- **Theme Integration**: Dynamic theming with RedAIssa variant support

**Time Zone Handling**:
- **Client Time**: Local browser time display
- **Session Tracking**: Server-side time zone recording
- **Geographic Context**: Location-based time zone detection

### User Profile Management
**Profile Dropdown**:
- **User Avatar**: Gravatar integration with fallback images
- **User Information**: Name, role, and basic profile data
- **Theme Controls**: Direct theme switching in dropdown
- **Profile Modal Access**: Full profile editing interface

**Profile Modal Features**:
- **Tabbed Interface**: Profile, Password, Security (MFA) tabs
- **Avatar Upload**: File upload with image processing
- **Profile Editing**: Comprehensive user information management
- **Password Change**: Secure password update with validation
- **MFA Setup**: Two-factor authentication configuration

## State Management Architecture

### Local State Variables
```typescript
// Search and UI states
const [searchEnabled] = useState<boolean>(true); // Feature flag
const [isProfileOpen, setProfileOpen] = useState(false);
const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
const [isConflictResolverOpen, setIsConflictResolverOpen] = useState(false);
const [isMobileSearchOpen, setMobileSearchOpen] = useState(false);
const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
const [isMFAOpen, setIsMFAOpen] = useState(false);

// Profile management
const [profileDraft, setProfileDraft] = useState({ ... });
const [isSavingProfile, setIsSavingProfile] = useState(false);
const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
const [activeProfileTab, setActiveProfileTab] = useState<'profile' | 'password' | 'mfa'>('profile');

// Company switching
const [companies, setCompanies] = useState<Company[]>([]);
const [currentCompany, setCurrentCompany] = useState<Company | null>(null);
const [isSwitchingCompany, setIsSwitchingCompany] = useState(false);
const [switchingMessage, setSwitchingMessage] = useState<string>('');

// Password management
const [passwordData, setPasswordData] = useState({ ... });
const [isChangingPassword, setIsChangingPassword] = useState(false);
const [passwordError, setPasswordError] = useState('');
const [passwordSuccess, setPasswordSuccess] = useState('');
```

### Hook Integrations
```typescript
// Authentication and user context
const { user, logout } = useAuth();

// Theme management
const { theme, variant, setTheme, toggleVariant } = useTheme();

// Work session management
const {
  currentSession,
  isLoggedIn,
  login,
  logout: workLogout,
  getSessionDuration,
  isIdle,
  currentTime,
  hasSessionConflict,
  checkActiveSession
} = useWorkSession();
```

## API Integration Points

### Primary Endpoints
1. `GET /users/me` - User profile data for editing
2. `PATCH /users/me` - Profile updates and avatar uploads
3. `POST /auth/change-password` - Password change functionality
4. `GET /companies/me` - Current company information
5. `GET /superadmin/companies` - Company list for switching (SuperAdmin)
6. `POST /superadmin/switch-company` - Company switching functionality
7. `GET /search/suggestions` - Search suggestions
8. `GET /search/advanced` - Advanced search results
9. `GET /search/analytics` - Search analytics data
10. `GET /sessions/me` - Work session status
11. `POST /sessions/start` - Clock in functionality
12. `POST /sessions/end` - Clock out functionality
13. `POST /sessions/heartbeat` - Session activity heartbeat

### WebSocket Integration (Future)
- Real-time notification updates
- Live session status synchronization
- Search result streaming

## Performance Considerations

### Loading Optimization
- **Conditional Rendering**: Features only load when accessed
- **Lazy Loading**: Modals and search components load on demand
- **Debounced Search**: Prevents excessive API calls during typing
- **Periodic Updates**: API health check every 10 seconds (configurable)

### State Optimization
- **Selective Updates**: Only relevant state updates trigger re-renders
- **Memoization**: Expensive calculations cached appropriately
- **Cleanup**: Event listeners and timers properly cleaned up
- **Offline Support**: Local state management for offline functionality

### Memory Management
- **Component Unmounting**: All subscriptions and intervals cleared
- **Image Optimization**: Avatar images with error fallbacks
- **State Cleanup**: Profile draft state reset on modal close
- **Search Optimization**: Search results cleared on component changes

## Security Considerations

### Authentication Requirements
- **Session Validation**: All operations require valid authentication
- **Token Management**: Secure storage and transmission of auth tokens
- **Session Expiry**: Automatic logout on session expiration

### Data Protection
- **Profile Privacy**: User data protected during editing and transmission
- **Password Security**: Secure password change with validation
- **Avatar Upload**: File validation and secure storage
- **Search Privacy**: Search queries and results protected

### Access Control
- **Role-Based Features**: Company switching limited to SuperAdmin
- **Permission Checks**: All actions validated against user permissions
- **Audit Logging**: Security events logged for compliance

## Accessibility Features

### Keyboard Navigation
- **Global Shortcuts**: Search shortcut (`⌘K`) properly documented
- **Focus Management**: Proper focus flow through interactive elements
- **Escape Handling**: Modal close on Escape key
- **Tab Order**: Logical navigation through header elements

### Screen Reader Support
- **ARIA Labels**: Comprehensive labeling for all interactive elements
- **Live Regions**: Status updates announced to screen readers
- **Semantic HTML**: Proper heading hierarchy and landmark roles
- **Alternative Text**: Avatar images with descriptive alt text

### Visual Accessibility
- **Color Contrast**: Theme-aware contrast ratios maintained
- **Focus Indicators**: Visible focus rings for keyboard navigation
- **Text Scaling**: Responsive text that scales with browser settings
- **High Contrast**: Support for high contrast mode preferences

## Testing Considerations

### Unit Testing Scope
- **Component Logic**: State management and event handler functions
- **Hook Integration**: Proper integration with useAuth, useTheme, useWorkSession
- **Form Validation**: Profile editing and password change validation
- **UI State**: Loading states, error states, and modal visibility

### Integration Testing Scope
- **API Contracts**: All header-related API calls and responses
- **Authentication Flow**: Login/logout integration and session management
- **Search Functionality**: Global search API integration and results handling
- **Theme Management**: Theme switching and persistence
- **Session Management**: Work session start/end and activity tracking

### E2E Testing Scope
- **User Workflows**: Complete header interaction scenarios
- **Cross-browser**: Consistent behavior across supported browsers
- **Mobile Testing**: Touch interactions and responsive behavior
- **Keyboard Navigation**: Full keyboard accessibility testing
- **Performance**: Load times and interaction responsiveness

## Future Enhancement Opportunities

### Advanced Search Features
- **Voice Search**: Speech-to-text search input
- **Search History**: Recent searches and favorites
- **Collaborative Search**: Team search and shared results
- **AI-Powered Search**: Intelligent query understanding

### Enhanced Notification System
- **Real-time Updates**: WebSocket-based live notifications
- **Notification Categories**: Configurable notification types
- **Push Notifications**: Mobile push notification support
- **Notification Templates**: Customizable notification formats

### Advanced Work Session Features
- **Break Tracking**: Automatic break time calculation
- **Productivity Metrics**: Session-based productivity analytics
- **Team Tracking**: Team member availability status
- **Schedule Integration**: Calendar integration for work sessions

### User Profile Enhancements
- **Advanced MFA**: Hardware key and biometric authentication
- **Profile Analytics**: User activity and engagement insights
- **Integration Settings**: Third-party service connections
- **Privacy Controls**: Granular data sharing preferences

## Component Dependencies Summary

### Internal Dependencies
- `useAuth` - Authentication state and user management
- `useWorkSession` - Work session tracking and management
- `useTheme` - Theme management and switching
- `GlobalSearch` - Advanced search functionality
- `Modal` - Modal dialog system
- `Button`, `Input`, `Card` - UI component library
- `api` - HTTP client for API communication

### External Dependencies
- **Lucide React**: Icon library for UI elements
- **React Router**: Navigation for search result clicks
- **File API**: Avatar upload functionality
- **Geolocation API**: Location tracking for work sessions
- **WebSocket API**: Future real-time notification updates

The Header component represents a sophisticated, feature-rich navigation interface that integrates multiple complex functionalities into a cohesive user experience. Its architecture supports extensibility while maintaining performance and accessibility standards across all device types and user roles.
