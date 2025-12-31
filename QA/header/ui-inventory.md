# Header Component UI Inventory

## Overview
The Header component is a complex, responsive navigation interface that adapts to different screen sizes and user roles. It contains six primary feature areas (search, company switching, notifications, work sessions, time display, and user profile) with multiple interactive states and responsive behaviors. The component uses a sticky positioning to remain accessible during page scrolling.

## Component Structure Hierarchy

```
Header (sticky top-0)
├── Container (max-w-full flex justify-between)
│   ├── Left Section (flex items-center flex-shrink-0)
│   │   ├── Mobile Menu Button (lg:hidden)
│   │   ├── Mobile Search Button (lg:hidden)
│   │   └── Desktop Search Button (hidden lg:flex)
│   │       └── GlobalSearch Modal
│   ├── Company Switcher (hidden lg:block)
│   │   └── Dropdown Menu
│   └── Right Section (flex items-center space-x-4)
│       ├── Work Session Status (hidden lg:flex)
│       │   ├── Status Badge
│       │   ├── Session Timer (TimerBadge)
│       │   └── Location Display
│       ├── Mobile Work Session (lg:hidden)
│       │   └── TimerBadge + Clock Button
│       ├── Clock In/Out Button (hidden lg:flex)
│       ├── API Health Indicator
│       ├── Notifications Bell
│       │   └── Notifications Modal
│       └── User Profile Dropdown
│           ├── User Info Display
│           ├── Dropdown Menu
│           └── Profile Modal (3 tabs)
```

## Primary Layout Elements

### Header Container
**Element**: `<header className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-3 sm:px-4 py-2 sm:py-3 sticky top-0 z-40">`
**Purpose**: Main header container with responsive padding and sticky positioning
**Responsive Behavior**:
- **Mobile (< 640px)**: `px-3 py-2` (compact padding)
- **Small screens (640px+)**: `px-4 py-3` (comfortable padding)
- **Sticky**: Fixed to top with `z-40` for proper layering
**Theme Support**: Light/dark mode with theme-aware borders
**Accessibility**: Semantic `<header>` element for screen readers

### Main Flex Container
**Element**: `<div className="flex items-center justify-between max-w-full">`
**Purpose**: Primary layout container with space distribution
**Layout Logic**: Space-between distribution for left/right sections
**Responsive**: Full width utilization with no max-width constraints
**Flex Properties**: Items vertically centered, full width utilization

## Left Section Components

### Mobile Menu Button
**Element**: `<button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-slate-700 lg:hidden rounded-lg transition-colors">`
**Icon**: `<Menu className="h-6 w-6" />` from Lucide React
**Purpose**: Toggle mobile navigation sidebar
**Visibility**: Hidden on large screens (`lg:hidden`)
**Interactions**:
- **Hover**: Background color change to gray-100
- **Click**: Triggers `onMenuClick` prop function
- **Focus**: Keyboard navigation support
**Accessibility**:
- **ARIA Label**: `aria-label="Open navigation menu"`
- **Keyboard**: Enter/Space activation
- **Focus Ring**: Visible focus indicator

### Mobile Search Button
**Element**: `<button className="ml-1 p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-slate-700 lg:hidden rounded-lg transition-colors">`
**Icon**: `<Search className="h-6 w-6" />` from Lucide React
**Purpose**: Trigger mobile search interface
**Visibility**: Hidden on large screens (`lg:hidden`)
**Interactions**:
- **Click**: Opens mobile search modal
- **State Change**: `setMobileSearchOpen(true)`
**Accessibility**:
- **ARIA Label**: `aria-label="Open search"`
- **Touch Target**: Adequate 44px minimum touch target

### Desktop Search Button
**Element**: `<button className="hidden lg:flex ml-4 items-center gap-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-slate-700 px-3 py-2 rounded-lg whitespace-nowrap border-0 bg-transparent cursor-pointer transition-colors duration-200 flex-shrink-0">`
**Content**:
- **Icon**: `<Search className="h-4 w-4 flex-shrink-0" />`
- **Text**: `"Search..."` (truncated on small screens)
- **Shortcut**: `<kbd className="hidden xl:inline-flex">⌘K</kbd>`
**Purpose**: Primary search entry point for desktop users
**Visibility**: Hidden on small screens (`hidden lg:flex`)
**Interactions**:
- **Click**: Opens GlobalSearch modal
- **Keyboard**: `⌘K` global shortcut
- **Hover**: Background color change
**Responsive**:
- **Large screens**: Full text + shortcut display
- **Extra large**: Keyboard shortcut visible
- **Medium**: Text truncation with ellipsis

### Company Switcher (SuperAdmin Only)
**Element**: `<div className="hidden lg:block ml-4">`
**Container**: `<div className="relative" data-company-switcher>`
**Purpose**: Company context switching for SuperAdmin users
**Visibility**: Hidden on small screens and non-SuperAdmin users
**Components**:

#### Switcher Button
**Element**: `<div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-gray-100 w-48 cursor-pointer flex items-center justify-between">`
**Content**:
- **Text**: Current company name or "Select Company"
- **Loading State**: Spinner when switching
- **Icon**: `<Building2 className="h-4 w-4 text-gray-500" />`
**Interactions**:
- **Click**: Toggle dropdown visibility
- **Focus**: Keyboard navigation support
- **ARIA**: `aria-haspopup="listbox"` and `aria-expanded`

#### Dropdown Menu
**Element**: `<div className="absolute top-full mt-1 w-48 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">`
**Purpose**: Company selection list
**Behavior**:
- **Positioning**: Absolute positioning below button
- **Scroll**: Max height with overflow scroll
- **Click Outside**: Closes dropdown
**Items**:
- **Company Options**: Clickable company entries
- **Active State**: Current company highlighted
- **Icons**: Building2 icon for each company

## Right Section Components

### Work Session Status (Desktop)
**Element**: `<div className="hidden lg:flex items-center space-x-3">`
**Purpose**: Display current work session status
**Visibility**: Hidden on mobile (`hidden lg:flex`)
**Conditional Rendering**: Based on `isLoggedIn` state

#### Clocked In State
**Container**: `<div className="flex items-center space-x-3">`
**Components**:

1. **Status Badge**
   **Element**: `<div className="flex items-center space-x-2 px-3 py-2 rounded-lg border shadow-sm bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-900/10 border-green-200 dark:border-green-800">`
   **Content**:
   - **Indicator**: Pulsing green dot (`w-2 h-2 bg-green-500 rounded-full animate-pulse`)
   - **Text**: `"Clocked In"` with green styling

2. **Session Timer**
   **Component**: `<TimerBadge hours={...} minutes={...} seconds={...} size="md" />`
   **Purpose**: Real-time session duration display

3. **Location Display** (Conditional)
   **Element**: `<div className="flex items-center space-x-1 px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-md">`
   **Content**:
   - **Icon**: `<MapPin className="h-3 w-3 text-gray-500" />`
   - **Text**: City name from geolocation
   - **Condition**: `currentSession?.geoLocation?.city`

4. **Idle Warning** (Conditional)
   **Component**: `<Badge variant="warning" size="sm">`
   **Content**: `<Coffee className="h-3 w-3 mr-1" /> Idle - Timer Paused`
   **Condition**: `isIdle` state

#### Off Duty State
**Element**: `<div className="flex items-center space-x-2 px-3 py-2 rounded-lg border shadow-sm bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 border-gray-200 dark:border-gray-700">`
**Content**:
- **Indicator**: Gray dot (`w-2 h-2 bg-gray-400 rounded-full`)
- **Text**: `"Off Duty"` with gray styling

### Mobile Work Session
**Element**: `<div className="lg:hidden flex items-center space-x-2">`
**Purpose**: Compact work session display for mobile
**Visibility**: Hidden on desktop (`lg:hidden`)
**Components**:
- **TimerBadge**: Compact size (`size="sm"`) when session active
- **Clock Button**: Combined clock in/out functionality

### Clock In/Out Button (Desktop)
**Element**: `<Button variant={isLoggedIn ? "primary" : "primary"} size="sm" onClick={isLoggedIn ? workLogout : login} disabled={sessionLoading} className="hidden lg:flex items-center justify-center space-x-2 flex-nowrap">`
**Purpose**: Primary work session control
**Visibility**: Hidden on mobile (`hidden lg:flex`)
**States**:
- **Clock In**: Variant "primary", text "Clock In", Clock icon
- **Clock Out**: Variant "primary", text "Clock Out", LogOut icon
- **Loading**: Spinner animation, disabled state

### Mobile Clock Button
**Element**: `<Button variant={isLoggedIn ? "secondary" : "primary"} size="sm" onClick={isLoggedIn ? workLogout : login} disabled={sessionLoading} className="flex items-center justify-center space-x-1 flex-nowrap">`
**Purpose**: Mobile-optimized session control
**Text Logic**:
- **Clock In**: Icon only on small screens, "In" text
- **Clock Out**: Icon only on small screens, "Out" text
**Responsive**: Different text display based on screen size

### API Health Indicator
**Element**: `<span className={`hidden md:inline-flex items-center px-2 py-1 rounded-full text-xs ${apiOnline ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'}`}>`
**Purpose**: Display API connectivity status
**Visibility**: Hidden on small screens (`hidden md:inline-flex`)
**States**:
- **Online**: Green background, "API Online" text
- **Offline**: Red background, "API Offline" text
- **Responsive**: "Online"/"Offline" on medium screens, full text on larger

### Notifications Bell
**Element**: `<button onClick={() => setIsNotificationsOpen(true)} className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors">`
**Icon**: `<Bell className="h-5 w-5 sm:h-6 sm:w-6" />`
**Purpose**: Access notifications
**Features**:
- **Badge**: Red indicator dot (`absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full`)
- **Responsive Icons**: Different sizes for small/medium+ screens
**Interactions**:
- **Click**: Opens notifications modal
- **Hover**: Background color change
**Accessibility**:
- **ARIA Label**: `aria-label="Notifications"`
- **Badge**: Always visible (static demo implementation)

### User Profile Dropdown
**Element**: `<div className="flex items-center relative" data-user-menu>`
**Purpose**: User account management and settings
**Components**:

#### User Button
**Element**: `<button className="flex items-center space-x-2 sm:space-x-3 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg p-2 transition-colors min-w-0">`
**Content**:
- **Avatar**: `<img className="h-8 w-8 rounded-full object-cover" />`
- **User Info** (Desktop): Name and role text
- **Chevron**: `<ChevronDown className="h-4 w-4 text-gray-500" />`
**Interactions**:
- **Click**: Toggle dropdown visibility
- **Hover**: Background color change
**Responsive**:
- **Mobile**: Avatar only
- **Desktop**: Avatar + name/role + chevron

#### Dropdown Menu
**Element**: `<div className="absolute top-full mt-1 right-0 z-50 w-64 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 rounded-lg shadow-lg py-1">`
**Purpose**: User actions and settings menu
**Sections**:

1. **Header Section**
   **Element**: `<div className="px-4 py-3 border-b border-gray-200 dark:border-slate-600">`
   **Content**: User avatar, name, and role (repeated)

2. **Menu Items**
   **Profile Settings**: Opens profile modal
   **Theme Selection**: Inline theme controls
   **Sign Out**: Logout action with red styling

3. **Theme Controls**
   **Element**: `<div className="px-4 py-2 space-y-3">`
   **Components**:
   - **Color Theme**: Default/RedAIssa buttons
   - **Mode Toggle**: Light/Dark mode switcher

## Modal Components

### GlobalSearch Modal
**Element**: `<GlobalSearch isOpen={isGlobalSearchOpen} onClose={() => setIsGlobalSearchOpen(false)} onResultClick={handleResultClick} />`
**Purpose**: Advanced search interface
**Features**:
- Full-screen overlay with backdrop
- Search input with suggestions
- Advanced filtering panel
- Results display with keyboard navigation
- Analytics panel toggle

### Profile Modal
**Element**: `<Modal isOpen={isProfileOpen} onClose={() => setProfileOpen(false)} title="User Profile" size="xl">`
**Purpose**: User profile management
**Features**:
- **Tabbed Interface**: Profile, Password, Security tabs
- **Avatar Upload**: Camera icon trigger with file input
- **Form Fields**: Comprehensive user information editing
- **MFA Setup**: QR code display and setup flow

### Notifications Modal
**Element**: `<Modal isOpen={isNotificationsOpen} onClose={() => setIsNotificationsOpen(false)} title="Notifications" size="md">`
**Purpose**: Notification display (demo implementation)
**Features**:
- Static notification examples
- Expense approvals and invoice updates
- Placeholder for future real-time implementation

### MFA Modal
**Element**: `<Modal isOpen={isMFAOpen} onClose={() => setIsMFAOpen(false)} title="Two-Factor Authentication">`
**Purpose**: Two-factor authentication setup
**Features**:
- QR code for authenticator app setup
- Setup code display
- Enable/disable functionality

### Mobile Search Modal
**Element**: `<Modal isOpen={isMobileSearchOpen} onClose={() => setMobileSearchOpen(false)} title="Search" size="md">`
**Purpose**: Mobile search entry point
**Features**:
- Redirects to GlobalSearch modal
- Touch-optimized interface

## TimerBadge Component

### Component Structure
**Element**: `<div className={containerClasses}>`
**Purpose**: Animated digital timer display
**Props**: `{ hours, minutes, seconds, size }`

### Visual States
1. **Container Classes** (Size-dependent):
   - **Medium**: `flex items-center gap-3 px-3 py-2 rounded-lg border shadow-sm`
   - **Small**: `flex items-center gap-2 px-2 py-1 rounded-lg border shadow-sm`

2. **Gradient Backgrounds** (Theme-aware):
   - **Default**: `bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200`
   - **Dark**: `dark:from-blue-900/20 dark:to-blue-900/10 dark:border-blue-800`
   - **RedAIssa**: Custom theme colors

3. **Time Display**:
   - **Format**: `HH:MM:SS` with leading zeros
   - **Typography**: `text-sm font-semibold tabular-nums tracking-wide`
   - **Colors**: `text-blue-700 dark:text-blue-300`
   - **Animation**: Seconds digit scales on change (`scale-110` for 180ms)

4. **Separator Animation**:
   - **Opacity**: Alternates every second (even/odd)
   - **Transition**: Smooth opacity changes

## Responsive Behavior Matrix

### Breakpoint Analysis

| Component | Mobile (< 640px) | Tablet (640px - 1024px) | Desktop (1024px+) |
|-----------|------------------|------------------------|-------------------|
| Header Padding | Compact (px-3 py-2) | Standard (px-4 py-3) | Standard (px-4 py-3) |
| Mobile Menu | Visible | Hidden | Hidden |
| Mobile Search | Visible | Hidden | Hidden |
| Desktop Search | Hidden | Hidden | Visible (with shortcut) |
| Company Switcher | Hidden | Hidden | Visible (SuperAdmin) |
| Work Session (Desktop) | Hidden | Hidden | Visible |
| Work Session (Mobile) | Visible (compact) | Visible (compact) | Hidden |
| Clock Button (Desktop) | Hidden | Hidden | Visible |
| API Health | Hidden | Visible (short) | Visible (full) |
| User Dropdown | Avatar only | Avatar + info | Avatar + info + chevron |
| TimerBadge | Small size | Small size | Medium size |

### Theme Integration

#### Color Schemes
1. **Default Theme**:
   - Primary: Blue color palette
   - Backgrounds: White/light grays
   - Borders: Gray color variants

2. **Dark Mode**:
   - Backgrounds: Slate color palette (`slate-800`, `slate-700`)
   - Text: Light colors for contrast
   - Borders: Dark slate variants

3. **RedAIssa Theme**:
   - Custom accent color: `#E50914` (Netflix-style red)
   - Gradient backgrounds with red tints
   - Theme-specific border colors

#### Theme Variables
- **CSS Custom Properties**: Dynamic theme color updates
- **Tailwind Classes**: Theme-aware class combinations
- **Component Props**: Theme context passed to child components

### Accessibility Features

#### Keyboard Navigation
- **Tab Order**: Logical progression through interactive elements
- **Focus Management**: Visible focus rings and proper focus trapping
- **Global Shortcuts**: Search (`⌘K`) and modal close (`Escape`)
- **ARIA Support**: Proper labels, roles, and states

#### Screen Reader Support
- **Semantic HTML**: Proper heading hierarchy and landmarks
- **ARIA Labels**: Descriptive labels for complex interactions
- **Live Regions**: Dynamic content announcements
- **Hidden Text**: Screen reader only content where needed

#### Touch Accessibility
- **Touch Targets**: Minimum 44px touch targets for mobile
- **Gesture Support**: Swipe gestures where appropriate
- **Touch Feedback**: Visual feedback for touch interactions

### Performance Optimizations

#### Rendering Optimizations
- **Conditional Rendering**: Features only render when needed
- **Lazy Loading**: Modals load on demand
- **Memoization**: Expensive calculations cached appropriately

#### State Management Efficiency
- **Selective Updates**: Only relevant components re-render on state changes
- **Debounced Actions**: Search and other frequent actions debounced
- **Cleanup**: Proper cleanup of timers, listeners, and subscriptions

### Error States and Loading Indicators

#### Loading States
- **Spinners**: Button loading states with disabled interaction
- **Skeleton Loading**: Placeholder content during data loading
- **Progress Indicators**: File upload progress bars

#### Error States
- **Form Validation**: Field-level error messages and styling
- **Network Errors**: Toast notifications and retry options
- **Permission Errors**: Clear messaging for access restrictions

#### Empty States
- **No Data**: Helpful messaging when no content available
- **Offline Mode**: Visual indicators for offline functionality
- **Search Results**: "No results found" messaging with suggestions

## Component State Management

### Primary State Variables
- **Modal States**: Profile, search, notifications, MFA modal visibility
- **Dropdown States**: User menu and company switcher visibility
- **Loading States**: API calls, file uploads, session operations
- **Form States**: Profile draft data, password change data
- **Session States**: Work session status, timer data, location info
- **Search States**: Query, filters, results, suggestions

### State Synchronization
- **Cross-Component**: State changes propagate correctly between components
- **Persistent State**: Theme preferences and user settings persist
- **Real-time Updates**: Live data updates for timers and status indicators
- **Offline Support**: Local state management with sync capabilities

The Header component's UI inventory demonstrates a sophisticated, responsive design that adapts seamlessly across device types while maintaining accessibility, performance, and user experience standards. Each interactive element is carefully designed with multiple states, responsive behaviors, and accessibility considerations.
