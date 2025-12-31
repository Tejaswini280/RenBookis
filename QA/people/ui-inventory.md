# UI Inventory - People Page

## Page Structure

### Page Header
**Location**: Top of page
**Purpose**: Page title, description, and key statistics
**Elements**:
- Title: "People Hub" (h1)
- Description: "Complete workforce management and HR operations"
- Stats Badges (3):
  - Employees count badge
  - Pending leave badge
  - Hours today badge

### Quick Actions Section
**Location**: Below header
**Purpose**: Fast access to common HR tasks
**Layout**: 3-column responsive grid
**Cards**:
1. **Add Employee Card**
   - Icon: UserPlus (green)
   - Title: "Add Employee"
   - Description: "Onboard a new team member"
   - Shortcut: "Ctrl+N"

2. **Log Time Card**
   - Icon: Timer (blue)
   - Title: "Log Time"
   - Description: "Record work hours"
   - Shortcut: "Ctrl+T"

3. **Approve Requests Card**
   - Icon: UserCheck (orange)
   - Title: "Approve Requests"
   - Description: "Review leave and time approvals"
   - Shortcut: "Ctrl+A"

### Overview Statistics Cards
**Location**: Below quick actions
**Purpose**: Key HR metrics at a glance
**Layout**: 4-column responsive grid
**Cards**:
1. **Total Employees**
   - Icon: Users
   - Value: Dynamic count
   - Label: "Active team members"

2. **Leave Requests**
   - Icon: Calendar
   - Value: Dynamic count
   - Label: "Pending approvals"

3. **Hours This Week**
   - Icon: Clock
   - Value: Dynamic count
   - Label: "Team time logged"

4. **Pending Approvals**
   - Icon: UserCheck
   - Value: Dynamic count
   - Label: "Time & leave requests"

### HR Modules Grid
**Location**: Below statistics
**Purpose**: Navigation to HR feature modules
**Layout**: 3-column responsive grid
**Modules**:
1. **Employee Management**
   - Icon: Users (blue)
   - Status: Active (green badge)
   - Description: "Complete employee lifecycle management"
   - Stats: "X employees"

2. **Time Tracking**
   - Icon: Clock (green)
   - Status: Active
   - Description: "Track hours and project time allocation"
   - Stats: "Real-time tracking"

3. **Leave Management**
   - Icon: Calendar (orange)
   - Status: Active
   - Description: "Vacation, sick leave, and time-off requests"
   - Stats: "X pending"

4. **Payroll**
   - Icon: FileText (purple)
   - Status: Active
   - Description: "Salary processing and payroll management"
   - Stats: "Monthly processing"

5. **Work Tracking**
   - Icon: TrendingUp (indigo)
   - Status: Active
   - Description: "Monitor login/logout times and productivity"
   - Stats: "Session analytics"

### Recent Activity Section
**Location**: Bottom of page
**Purpose**: Recent HR activities and productivity metrics
**Layout**: 2-column responsive grid

#### Recent Leave Requests Card
- **Header**: "Recent Leave Requests" with Calendar icon
- **Content**: List of up to 3 recent leave requests
- **Empty State**: "No recent leave requests" with calendar icon

#### Team Productivity Card
- **Header**: "Team Productivity" with TrendingUp icon
- **Metrics**:
  - Average hours per day: 7.8h
  - On-time arrivals: 94%
  - Active projects: 12
  - Utilization rate: 87%

## UI States

### Loading States
- **Initial Load**: No specific loading UI (data loads quickly)
- **Data Updates**: No loading indicators for data refreshes

### Empty States
- **No Leave Requests**: Centered message with calendar icon
- **Zero Employees**: Stats show 0 but no special empty state

### Error States
- No error handling UI visible in component
- Errors likely handled by useEmployees hook

## Responsive Behavior

### Breakpoints
- **Mobile (< 768px)**:
  - Single column grids
  - Stacked header layout
  - Compact badges

- **Tablet (768px - 1024px)**:
  - 2-column grids where applicable
  - Side-by-side header layout

- **Desktop (> 1024px)**:
  - Full multi-column layouts
  - All elements visible

### Mobile Optimizations
- Touch-friendly card sizes
- Readable text sizes
- Appropriate spacing for mobile

## Interactive Elements

### Clickable Areas
1. **Quick Action Cards**: Navigate to feature pages
2. **Module Cards**: Navigate to respective modules
3. **Navigation**: Arrow indicators show clickability

### Hover States
- Cards: Shadow increase (`hover:shadow-md`)
- Modules: Border color change (`hover:border-blue-300`)

### Focus States
- Keyboard navigation support through semantic HTML
- Focus indicators for accessibility

## Accessibility Features

### Semantic HTML
- Proper heading hierarchy (h1 for title)
- Semantic card structure
- Descriptive alt texts (implied)

### Keyboard Navigation
- Tab order follows logical flow
- Enter/Space activation for interactive elements

### Screen Reader Support
- Icon labels through aria-label (implied)
- Descriptive button text
- Status announcements

## Visual Design

### Color Scheme
- **Primary**: Blue (#3B82F6) for active elements
- **Success**: Green (#10B981) for active statuses
- **Warning**: Orange (#F59E0B) for pending items
- **Secondary**: Gray variants for text and backgrounds

### Typography
- **Headings**: Bold, 2xl/3xl sizes
- **Body**: Regular weight, sm/base sizes
- **Labels**: Medium weight, xs/sm sizes

### Spacing
- **Section spacing**: 6 units (space-y-6)
- **Card padding**: 6 units (p-6)
- **Grid gaps**: 4-6 units depending on section

### Icons
- **Size**: 4-6 units (h-4 w-4 to h-6 w-6)
- **Purpose**: Visual navigation and status indication
- **Consistency**: Lucide React icon set throughout