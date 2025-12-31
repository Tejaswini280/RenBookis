# Component Inventory - People Page

## Overview
The People page is a hub interface for workforce management and HR operations, displaying statistics, quick actions, and navigation to various HR-related modules.

## UI Components Used

### Core Components
- **Card**: Primary container for stats, actions, and modules (from `../components/ui/Card`)
- **Badge**: Status indicators and stat displays (from `../components/ui/Badge`)

### Icon Components (from lucide-react)
- **Users**: Employee management icon
- **Clock**: Time tracking icon
- **Calendar**: Leave management icon
- **FileText**: Payroll icon
- **UserCheck**: Approvals icon
- **TrendingUp**: Work tracking icon
- **ArrowRight**: Navigation indicator
- **UserPlus**: Add employee action
- **Timer**: Time logging action

### Navigation Components
- **useNavigate**: React Router navigation hook for programmatic routing

### Custom Hooks
- **useEmployees**: Fetches employee data and leave requests (`../hooks/useEmployees`)

## Component Hierarchy

```
People (FC)
├── Header Section
│   ├── Title & Description
│   └── Stats Badges (3)
├── Quick Actions Grid (3 cards)
│   ├── Action Card 1 (Add Employee)
│   ├── Action Card 2 (Log Time)
│   └── Action Card 3 (Approve Requests)
├── Overview Cards Grid (4 cards)
│   ├── Total Employees Card
│   ├── Leave Requests Card
│   ├── Hours This Week Card
│   └── Pending Approvals Card
├── People Modules Grid (5 cards)
│   ├── Employee Management Module
│   ├── Time Tracking Module
│   ├── Leave Management Module
│   ├── Payroll Module
│   └── Work Tracking Module
└── Recent Activity Grid (2 cards)
    ├── Recent Leave Requests Card
    └── Team Productivity Card
```

## Data Dependencies

### State Management
- **Local Stats**: Calculated from hook data (peopleStats)
- **Employee Data**: From useEmployees hook
- **Leave Requests**: From useEmployees hook

### Props
- None (stateless functional component)

## Component Interactions

### User Interactions
1. **Quick Action Clicks**: Navigate to specific routes
2. **Module Clicks**: Navigate to feature pages
3. **Responsive Design**: Adapts to different screen sizes

### Data Flow
1. Component mounts → useEmployees hook fetches data
2. Stats calculated from fetched data
3. UI renders with dynamic content
4. User clicks → navigation triggers

## Styling & Theming

### CSS Classes Used
- **Layout**: `space-y-6`, `grid`, `flex`, `gap-4/6`
- **Responsive**: `grid-cols-1 md:grid-cols-2/3 lg:grid-cols-4`
- **Colors**: Theme-aware dark/light mode classes
- **Interactive**: `cursor-pointer`, `hover:shadow-md`, `transition-all`

### Theme Integration
- Supports dark/light mode through Tailwind classes
- RedAIssa theme support with `[data-theme='RedAIssa']` classes

## Performance Considerations

### Lazy Loading
- Page likely lazy-loaded in App.tsx routing
- No heavy computations or large data sets

### Re-renders
- Re-renders when employee/leave data changes
- Minimal optimization needed due to simple data flow