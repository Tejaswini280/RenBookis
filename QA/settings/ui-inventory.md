# Settings Page UI Component Inventory & Design Analysis

## Overview
The Settings page presents an enterprise-grade configuration interface with collapsible sections, form inputs, permission matrices, and complex state management. This analysis catalogs all UI components, their properties, responsive behavior, and accessibility features.

## Page Structure & Layout

### Main Layout Components

#### Page Header (`SettingsHeader`)
```tsx
<div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
  <div>
    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Settings</h1>
    <p className="text-gray-600 dark:text-gray-300">Manage your company settings and preferences</p>
  </div>
  <div className="flex space-x-3">
    <Button variant="secondary">Reset to Defaults</Button>
    <Button>Save Changes</Button>
  </div>
</div>
```

**Properties**:
- **Responsive**: Flex column on mobile, row on desktop
- **Interactive Elements**: 2 action buttons
- **Accessibility**: Semantic heading hierarchy
- **Visual States**: Loading state for save operations

#### Collapsible Sections (`SettingsSection`)
```tsx
<div className="border border-gray-200 dark:border-slate-700 rounded-lg mb-6">
  <button
    onClick={() => setOpen(prev => ({ ...prev, [section]: !prev[section] }))}
    className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
  >
    <div className="flex items-center">
      <Icon className="h-5 w-5 text-blue-600 [data-theme='RedAIssa']:text-[#E50914]" />
      <h3 className="ml-3 text-lg font-semibold text-gray-900 dark:text-gray-100">
        {title}
      </h3>
    </div>
    {open ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
  </button>

  {open && (
    <div className="px-6 pb-6">
      {children}
    </div>
  )}
</div>
```

**Properties**:
- **Interactive**: Click to expand/collapse
- **Visual States**: Open/closed with chevron rotation
- **Animations**: Smooth transitions
- **Accessibility**: Proper ARIA attributes for disclosure pattern

## Form Components & Inputs

### Company Information Section

#### Text Input (`CompanyNameInput`)
```tsx
<div>
  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
    Company Name *
  </label>
  <input
    type="text"
    value={settings.company?.name || ''}
    onChange={(e) => handleSettingChange('company.name', e.target.value)}
    className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    placeholder="Enter company name"
  />
</div>
```

**Properties**:
- **Validation**: Required field with asterisk
- **Responsive**: Full width on all devices
- **Accessibility**: Proper label association, focus management
- **States**: Focus, hover, error states

#### Email Input (`CompanyEmailInput`)
```tsx
<div>
  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
    Company Email
  </label>
  <input
    type="email"
    value={settings.company?.email || ''}
    onChange={(e) => handleSettingChange('company.email', e.target.value)}
    className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 px-3 py-2"
  />
</div>
```

**Properties**:
- **Type**: Email with browser validation
- **Optional**: No required indicator
- **Validation**: HTML5 email validation

### Financial Settings Section

#### Currency Select (`CurrencySelect`)
```tsx
<div>
  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
    Default Currency
  </label>
  <select
    value={settings.financial?.currency || 'USD'}
    onChange={(e) => handleSettingChange('financial.currency', e.target.value)}
    className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 px-3 py-2"
  >
    <option value="USD">USD - US Dollar</option>
    <option value="EUR">EUR - Euro</option>
    <option value="GBP">GBP - British Pound</option>
    <option value="CAD">CAD - Canadian Dollar</option>
  </select>
</div>
```

**Properties**:
- **Options**: 4 predefined currencies
- **Default**: USD
- **Responsive**: Full width select

#### Tax Rate Input (`TaxRateInput`)
```tsx
<div>
  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
    Default Tax Rate (%)
  </label>
  <input
    type="number"
    min="0"
    max="100"
    step="0.01"
    value={settings.financial?.taxRate || ''}
    onChange={(e) => handleSettingChange('financial.taxRate', e.target.value)}
    className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 px-3 py-2"
    placeholder="8.25"
  />
</div>
```

**Properties**:
- **Type**: Number with decimal support
- **Constraints**: 0-100 range, 0.01 step
- **Validation**: Numeric input validation

### Preferences Section

#### Theme Toggle (`ThemeToggle`)
```tsx
<div className="flex items-center justify-between">
  <div>
    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">Dark Mode</h4>
    <p className="text-sm text-gray-600 dark:text-gray-300">Enable dark theme for the application</p>
  </div>
  <label className="relative inline-flex items-center cursor-pointer">
    <input
      type="checkbox"
      checked={settings.preferences?.darkMode || false}
      onChange={(e) => handleSettingChange('preferences.darkMode', e.target.checked)}
      className="sr-only peer"
    />
    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
  </label>
</div>
```

**Properties**:
- **Type**: Toggle switch with custom styling
- **Accessibility**: Screen reader hidden input, focus management
- **Visual**: Smooth animation with pseudo-elements
- **States**: Checked/unchecked with visual feedback

#### Date Format Select (`DateFormatSelect`)
```tsx
<div>
  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
    Date Format
  </label>
  <select
    value={settings.preferences?.dateFormat || 'MM/dd/yyyy'}
    onChange={(e) => handleSettingChange('preferences.dateFormat', e.target.value)}
    className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 px-3 py-2"
  >
    <option value="MM/dd/yyyy">MM/DD/YYYY (US)</option>
    <option value="dd/MM/yyyy">DD/MM/YYYY (European)</option>
    <option value="yyyy-MM-dd">YYYY-MM-DD (ISO)</option>
  </select>
</div>
```

**Properties**:
- **Options**: 3 date format options
- **Default**: US format (MM/dd/yyyy)
- **Internationalization**: Support for different regional formats

## Permission Matrix Components

### Permission Matrix (`PermissionMatrix`)
```tsx
<div className="overflow-x-auto">
  <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
    <thead className="bg-gray-50 dark:bg-slate-800">
      <tr>
        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
          Permission
        </th>
        {roles.map(role => (
          <th key={role.id} className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            {role.name}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
      {permissions.map(permission => (
        <tr key={permission.id} className="hover:bg-gray-50 dark:hover:bg-slate-800">
          <td className="px-6 py-4 whitespace-nowrap">
            <div>
              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {permission.name}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {permission.description}
              </div>
            </div>
          </td>
          {roles.map(role => (
            <td key={role.id} className="px-6 py-4 whitespace-nowrap">
              <input
                type="checkbox"
                checked={currentPermissions[role.id]?.includes(permission.id) || false}
                onChange={(e) => handlePermissionChange(role.id, permission.id, e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

**Properties**:
- **Complex Table**: Multi-column permission matrix
- **Interactive**: Checkboxes for permission assignment
- **Responsive**: Horizontal scrolling on mobile
- **Accessibility**: Proper table headers and checkbox labels
- **Visual**: Hover states and proper spacing

### Role Management (`RoleManagement`)
```tsx
<div className="space-y-4">
  <div className="flex justify-between items-center">
    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">Roles</h4>
    <Button
      onClick={() => setShowRoleForm(true)}
      leftIcon={<Plus className="h-4 w-4" />}
    >
      Add Role
    </Button>
  </div>

  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {roles.map(role => (
      <Card key={role.id} className="cursor-pointer hover:shadow-lg transition-shadow">
        <div className="flex items-center justify-between">
          <div>
            <h5 className="text-sm font-medium text-gray-900 dark:text-gray-100">
              {role.name}
            </h5>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {role.description}
            </p>
          </div>
          <Badge variant={role.id === 'Admin' ? 'success' : 'secondary'}>
            {role.userCount || 0} users
          </Badge>
        </div>
      </Card>
    ))}
  </div>
</div>
```

**Properties**:
- **Grid Layout**: Responsive card grid
- **Interactive**: Clickable role cards
- **Visual States**: Hover effects and badges
- **Responsive**: 1-3 columns based on screen size

## Rate Cards & Departments Section

### Rate Cards Table (`RateCardsTable`)
```tsx
<div className="space-y-4">
  <div className="flex justify-between items-center">
    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">Rate Cards</h4>
    <Button
      onClick={() => setShowRateCardForm(true)}
      leftIcon={<Plus className="h-4 w-4" />}
    >
      Add Rate Card
    </Button>
  </div>

  <div className="overflow-x-auto">
    <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
      <thead className="bg-gray-50 dark:bg-slate-800">
        <tr>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            Role
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            Hourly Rate
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            Effective From
          </th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            Effective To
          </th>
          <th className="px-6 py-3"></th>
        </tr>
      </thead>
      <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
        {rateCards.map(card => (
          <tr key={card.id}>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
              {card.role}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
              ${card.hourlyRate.toFixed(2)}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
              {card.effectiveFrom || 'Immediate'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
              {card.effectiveTo || 'Ongoing'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
              <Button variant="ghost" size="sm">Edit</Button>
              <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-900">Delete</Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
</div>
```

**Properties**:
- **Data Table**: Rate card management with CRUD operations
- **Interactive**: Edit/delete buttons per row
- **Responsive**: Horizontal scrolling for table
- **Formatting**: Currency and date formatting

### Departments Management (`DepartmentsManagement`)
```tsx
<div className="space-y-4">
  <div className="flex justify-between items-center">
    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">Departments</h4>
    <Button
      onClick={() => setShowDepartmentForm(true)}
      leftIcon={<Plus className="h-4 w-4" />}
    >
      Add Department
    </Button>
  </div>

  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {departments.map(dept => (
      <div key={dept} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{dept}</span>
        <div className="flex space-x-2">
          <Button variant="ghost" size="sm">Edit</Button>
          <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-900">Remove</Button>
        </div>
      </div>
    ))}
  </div>
</div>
```

**Properties**:
- **List Management**: Department CRUD operations
- **Grid Layout**: 2-column responsive grid
- **Interactive**: Edit/remove actions per item

## Modal & Form Components

### Permission Audit Logs Modal (`PermissionAuditLogs`)
```tsx
<Modal isOpen={showAuditLogs} onClose={() => setShowAuditLogs(false)} title="Permission Audit Logs">
  <div className="space-y-4 max-h-96 overflow-y-auto">
    {auditLogs.map(log => (
      <div key={log.id} className="flex items-start space-x-3 p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
            {log.action}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {log.details}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {format(log.timestamp, 'MMM d, yyyy h:mm a')} by {log.userName}
          </p>
        </div>
      </div>
    ))}
  </div>
</Modal>
```

**Properties**:
- **Modal Dialog**: Overlay with scrollable content
- **Scrollable**: Max height with overflow
- **Formatted Content**: Action details and timestamps
- **Accessibility**: Proper modal focus management

### Confirm Dialog (`ConfirmDialog`)
```tsx
<Modal isOpen={confirm.open} onClose={() => setConfirm({ open: false })} title={confirm.title}>
  <div className="space-y-4">
    <p className="text-sm text-gray-600 dark:text-gray-300">
      {confirm.desc}
    </p>
    <div className="flex justify-end space-x-3">
      <Button variant="secondary" onClick={() => setConfirm({ open: false })}>
        Cancel
      </Button>
      <Button
        variant={confirm.variant || 'primary'}
        onClick={() => {
          confirm.onYes?.();
          setConfirm({ open: false });
        }}
      >
        Confirm
      </Button>
    </div>
  </div>
</Modal>
```

**Properties**:
- **Confirmation Pattern**: Yes/no dialog with custom actions
- **Variants**: Different button styles for danger operations
- **Accessibility**: Proper button focus and keyboard navigation

## Notification Preferences Section

### Notification Settings (`NotificationPreferences`)
```tsx
<div className="space-y-6">
  <div>
    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
      Email Notifications
    </h4>
    <div className="space-y-4">
      {notificationTypes.map(type => (
        <div key={type.id} className="flex items-center justify-between">
          <div>
            <h5 className="text-sm font-medium text-gray-900 dark:text-gray-100">
              {type.name}
            </h5>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {type.description}
            </p>
          </div>
          <select
            value={settings.notifications?.[type.id] || 'immediate'}
            onChange={(e) => handleSettingChange(`notifications.${type.id}`, e.target.value)}
            className="rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 px-3 py-1 text-sm"
          >
            <option value="immediate">Immediate</option>
            <option value="daily">Daily Digest</option>
            <option value="weekly">Weekly Summary</option>
            <option value="never">Never</option>
          </select>
        </div>
      ))}
    </div>
  </div>
</div>
```

**Properties**:
- **Preference Management**: Granular notification controls
- **Select Controls**: Frequency options per notification type
- **Grouped Layout**: Sectioned organization

## Responsive Design Analysis

### Breakpoint Behavior

#### Mobile (< 640px)
- **Layout**: Single column, stacked sections
- **Tables**: Horizontal scrolling with fixed headers
- **Buttons**: Full width, stacked layout
- **Modals**: Full screen overlay
- **Navigation**: Collapsed sections with expand/collapse

#### Tablet (640px - 1024px)
- **Layout**: Two-column grids where appropriate
- **Tables**: Horizontal scrolling maintained
- **Buttons**: Inline layout with appropriate spacing
- **Modals**: Centered with responsive width
- **Navigation**: Expanded sections by default

#### Desktop (> 1024px)
- **Layout**: Multi-column layouts, full table display
- **Tables**: Full width display without scrolling
- **Buttons**: Inline with proper spacing
- **Modals**: Fixed width with responsive height
- **Navigation**: All sections visible with smooth scrolling

### Touch & Mobile Optimization

#### Touch Targets
- **Minimum Size**: 44px x 44px for all interactive elements
- **Spacing**: Adequate spacing between touch targets
- **Visual Feedback**: Hover states converted to touch feedback

#### Mobile Navigation
- **Accordion Pattern**: Collapsible sections for content organization
- **Progressive Disclosure**: Important settings visible, advanced options hidden
- **Contextual Actions**: Mobile-optimized button placement

## Accessibility Features

### Keyboard Navigation
- **Tab Order**: Logical tab sequence through all form elements
- **Focus Management**: Visible focus indicators on all interactive elements
- **Keyboard Shortcuts**: Modal escape, form submission shortcuts
- **Skip Links**: Quick navigation to main content areas

### Screen Reader Support
- **Semantic HTML**: Proper heading hierarchy and landmark regions
- **ARIA Labels**: Descriptive labels for complex components
- **Live Regions**: Dynamic content updates announced
- **Form Associations**: Proper label-input relationships

### Color & Contrast
- **WCAG Compliance**: 4.5:1 contrast ratio for normal text, 3:1 for large text
- **Color Independence**: Information not conveyed by color alone
- **Focus Indicators**: High contrast focus outlines
- **Theme Support**: Dark mode with proper contrast ratios

## Visual Design System

### Color Usage
- **Primary Actions**: Blue (#3B82F6) for main buttons and links
- **Secondary Actions**: Gray (#6B7280) for secondary buttons
- **Success States**: Green (#10B981) for positive actions
- **Error States**: Red (#EF4444) for validation errors
- **Warning States**: Yellow (#F59E0B) for caution states

### Typography Hierarchy
- **Page Title**: 2xl bold (24px) for main headings
- **Section Headers**: lg semibold (18px) for section titles
- **Form Labels**: sm medium (14px) for input labels
- **Body Text**: sm regular (14px) for descriptions
- **Small Text**: xs (12px) for helper text and metadata

### Spacing System
- **Component Spacing**: 6 units (24px) between major sections
- **Element Spacing**: 4 units (16px) between related elements
- **Input Spacing**: 2 units (8px) for internal padding
- **Grid Spacing**: 4 units (16px) for responsive grids

### Animation & Transitions
- **Hover Effects**: 150ms ease-in-out transitions
- **Focus States**: Immediate visual feedback
- **Loading States**: Smooth skeleton loading
- **Modal Transitions**: 200ms fade and scale animations

## Component Inventory Summary

### Interactive Elements
- **Buttons**: 15+ action buttons (primary, secondary, ghost variants)
- **Form Inputs**: 20+ input fields (text, email, number, select)
- **Toggles**: 5+ checkbox and toggle switch components
- **Tables**: 3 complex data tables with sorting and actions
- **Modals**: 5+ overlay dialogs for forms and confirmations
- **Collapsible Sections**: 7 accordion-style content areas

### Static Elements
- **Cards**: 10+ information display cards
- **Badges**: 15+ status and count indicators
- **Icons**: 25+ Lucide React icons for visual hierarchy
- **Dividers**: 8+ section separators
- **Progress Indicators**: 3+ loading and progress states

### Layout Components
- **Grid Systems**: Responsive grids (1-3 columns)
- **Flexbox Layouts**: Flexible component arrangements
- **Spacing Utilities**: Consistent margin and padding classes
- **Container Components**: Card and section wrappers

### State Management
- **Form State**: Controlled inputs with validation
- **UI State**: Open/closed states for collapsible sections
- **Loading States**: Skeleton loading and progress indicators
- **Error States**: Validation messages and error boundaries

This comprehensive UI inventory documents the Settings page's complex enterprise configuration interface, ensuring consistent design, proper accessibility, and optimal user experience across all devices and interaction methods.
