# Projects Page UI Inventory

## Page Structure Overview
**Route**: `/app/projects`
**Layout**: Complex CRUD interface with project grid, forms, modals, and advanced visualization features
**Responsive Breakpoints**: Mobile (sm), Tablet (md), Desktop (lg), Large Desktop (xl)
**Design Pattern**: Enterprise project management interface with multiple interaction modes

## Hierarchical Component Tree

```
Projects Page
├── Header Section
│   ├── Page Title & Subtitle
│   ├── Action Buttons Row (Gantt, Capacity, Export, New Project)
│   └── Loading State (spinner)
│
├── Project Form Section (Conditional - Create/Edit)
│   └── ProjectForm Component
│       ├── Form Grid (2-column layout)
│       ├── Form Fields (8 inputs)
│       └── Action Buttons (Cancel/Submit)
│
├── Projects Grid Section
│   ├── Responsive Grid (1/2/3 columns)
│   └── ProjectCard Components (multiple)
│       ├── Card Header (title, description, status badge)
│       ├── Metrics Grid (dates, budget, team, time entries)
│       ├── Client Info & Actions
│       └── Empty State (when no projects)
│
├── Modal Overlays (3 types)
│   ├── Gantt Modal
│   │   ├── Modal Header (title, close button)
│   │   └── Timeline Container (scrollable project bars)
│   │
│   ├── Capacity Modal
│   │   ├── Modal Header (title, close button)
│   │   └── Data Table (allocation matrix)
│   │       ├── Table Header (4 columns)
│   │       └── Table Rows (colored allocation cells)
│   │
│   └── Delete Confirmation Modal
│       ├── Danger-styled dialog
│       ├── Warning content
│       └── Action buttons (Cancel/Confirm)
```

## Detailed UI Element Inventory

### 1. Header Section

#### Page Title & Subtitle
- **Type**: Heading + Paragraph
- **Location**: Top left of header
- **Content**: "Projects" (h1), "Manage your projects and team assignments" (p)
- **Responsive**: Stacked on mobile, inline on desktop
- **Accessibility**: h1 semantic heading, descriptive subtitle

#### Action Buttons Row
- **Type**: Horizontal button group (4 buttons)
- **Layout**: Flex row with consistent spacing
- **Buttons**:
  1. **Gantt Button**: "Gantt" with Clock icon, secondary variant
  2. **Capacity Button**: "Capacity" with Users icon, secondary variant
  3. **Export Button**: "Export" with Download icon, secondary variant
  4. **New Project Button**: "New Project" with Plus icon, primary variant (RBAC controlled)

#### Loading State
- **Type**: Centered spinner
- **Trigger**: `isLoading` from useProjects hook
- **Styling**: Blue spinner with proper centering

### 2. Project Form Section (ProjectForm Component)

#### Form Container
- **Type**: Card wrapper with padding
- **Conditional Display**: Shown when `showForm` is true
- **Layout**: Single column with form grid inside

#### Form Grid Layout
- **Type**: Responsive 2-column grid (1 column on mobile)
- **Spacing**: Consistent gap between form elements
- **Validation**: Real-time error display below each field

#### Form Input Fields (8 total)

##### Text Inputs
- **Project Name**: Single-line text input, required, full width both columns
- **Budget**: Number input with decimal support, optional, step="0.01", placeholder="0.00"

##### Select Dropdowns
- **Status**: 5 options (Planning, Active, Completed, On Hold, Cancelled)
- **Client**: Dynamic options from clients API, "Select Client" placeholder
- **Project Manager**: Filtered employees (Manager/Admin roles), "Select Manager" placeholder

##### Date Inputs
- **Start Date**: HTML5 date picker, required
- **End Date**: HTML5 date picker, optional

##### Textarea
- **Description**: Multi-line textarea, 3 rows, optional, full width both columns

#### Form Actions
- **Cancel Button**: Ghost variant, closes form, resets state
- **Submit Button**: Primary variant, dynamic text ("Create Project"/"Update Project"), loading state

### 3. Projects Grid Section

#### Responsive Grid Container
- **Type**: CSS Grid with responsive columns (1 → 2 → 3)
- **Breakpoints**: 1 column (default), 2 columns (md), 3 columns (lg)
- **Gap**: Consistent spacing between project cards

#### ProjectCard Components (Individual Cards)

##### Card Structure
- **Container**: Shadcn Card with padding and hover effects
- **Layout**: Vertical stack with header, metrics grid, and footer

##### Card Header Section
- **Project Title**: Semibold text, full width
- **Project Description**: Muted text, secondary line
- **Status Badge**: Positioned top-right, color-coded by status
  - Active: Green (success)
  - Completed: Blue (secondary)
  - On Hold: Yellow (warning)
  - Cancelled: Red (danger)

##### Metrics Grid (2x2 layout)
- **Top Row**:
  - **Start Date**: Calendar icon + formatted date
  - **End Date**: Calendar icon + formatted date (conditional)
- **Bottom Row**:
  - **Budget**: Dollar sign icon + formatted currency (conditional)
  - **Team Members**: Users icon + count
  - **Time Entries**: Clock icon + count (conditional)

##### Card Footer
- **Client Info**: Building icon + client name (conditional)
- **Action Buttons**: Edit and Delete (RBAC controlled)
  - **Edit Button**: Pencil icon, ghost variant, opens edit form
  - **Delete Button**: Trash icon, ghost variant, opens confirmation

#### Empty State
- **Type**: Centered card with icon and messaging
- **Trigger**: `projects.length === 0 && !showForm`
- **Content**: Building2 icon, "No projects yet" title, description, Create Project button

### 4. Modal Components

#### Gantt Modal (Timeline Visualization)
- **Type**: Full-screen modal overlay
- **Backdrop**: Semi-transparent black overlay with click-to-close
- **Container**: Centered white modal with max-width constraints

##### Modal Header
- **Title**: "Project Timeline (Gantt)" with chart icon
- **Close Button**: Text button positioned top-right

##### Timeline Container
- **Type**: Horizontally scrollable container
- **Layout**: Vertical list of project timeline bars
- **Timeline Bars**: 
  - Project name labels
  - Colored progress bars (blue) representing duration
  - Tooltips with date ranges
  - Fixed width bars with percentage-based visualization

#### Capacity Modal (Resource Allocation)
- **Type**: Full-screen modal overlay with table layout
- **Structure**: Same backdrop and container as Gantt modal

##### Modal Header
- **Title**: "Resource Capacity" with users icon
- **Close Button**: Text button positioned top-right

##### Data Table
- **Type**: Responsive table with horizontal scrolling
- **Table Header**: 4 columns (Project, Member, Role, Allocation %)
- **Table Rows**: Dynamic rows for each project assignment
- **Color Coding**: Allocation percentages with status colors
  - Normal (green): ≤ 80%
  - High (yellow): 80-100%
  - Overallocated (red): > 100%

#### Delete Confirmation Modal
- **Type**: ConfirmDialog component with danger styling
- **Trigger**: Delete button click on project card
- **Content**:
  - **Title**: "Delete Project"
  - **Description**: Warning about permanent data loss
  - **Variant**: Danger (red styling)
  - **Actions**: Cancel (secondary), Confirm (danger)

## Interactive Elements & Behaviors

### CRUD Operations
| Action | Trigger | UI Response | API Call | Error Handling |
|--------|---------|-------------|----------|----------------|
| Create | New Project button → Form submit | Form closes, project added to grid | POST /projects | Form validation, API error alerts |
| Read | Page load | Grid populates with projects | GET /projects | Loading spinner, empty state |
| Update | Edit button → Form submit | Card updates with new data | PATCH /projects/:id | Optimistic update with rollback |
| Delete | Delete button → Confirm | Card removed from grid | DELETE /projects/:id | Confirmation dialog, audit logging |

### Modal Interactions
| Modal | Open Trigger | Close Triggers | Special Features |
|-------|--------------|----------------|------------------|
| Gantt | Gantt button | Close button, Backdrop click | Horizontal scrolling timeline |
| Capacity | Capacity button | Close button, Backdrop click | Color-coded allocation table |
| Delete | Delete button | Cancel/Confirm buttons | Danger styling, audit logging |

### Advanced Interactions
| Feature | Implementation | User Benefit |
|---------|----------------|--------------|
| Optimistic Updates | Local state changes before API confirmation | Immediate UI feedback |
| Real-time Sync | WebSocket updates for project changes | Live collaboration |
| Export Functionality | Dynamic CSV generation | Data portability |
| Form Validation | Zod schema validation with react-hook-form | Data integrity |
| RBAC Controls | Permission-based UI element visibility | Security compliance |

## Responsive Design Specifications

### Breakpoint Behavior
- **Mobile (< 640px)**:
  - Form grid: 1 column
  - Projects grid: 1 column
  - Action buttons: Wrapped row
  - Modals: Full-screen overlay

- **Tablet (640px - 1024px)**:
  - Form grid: 2 columns
  - Projects grid: 2 columns
  - Action buttons: Single row (may wrap)
  - Modals: Centered with responsive sizing

- **Desktop (> 1024px)**:
  - Form grid: 2 columns
  - Projects grid: 3 columns
  - Action buttons: Single row
  - Modals: Centered with fixed max-width

### Touch & Mobile Optimizations
- **Form Inputs**: Adequate touch targets (minimum 44px height)
- **Buttons**: Proper spacing and sizing for finger navigation
- **Modal Handling**: Full-screen on mobile, backdrop tap-to-close
- **Scrolling**: Horizontal scrolling for Gantt and table views

## Loading & Error States

### Loading States
- **Page Load**: Spinner when `isLoading` is true
- **Form Submission**: Button text changes to "Saving..." with disabled state
- **Modal Content**: No specific loading for modals (data pre-loaded)

### Error States
- **Form Validation**: Red error text below invalid fields
- **API Errors**: Alert dialogs for failed operations
- **Network Issues**: Graceful handling with retry capabilities
- **Permission Errors**: Hidden UI elements for unauthorized actions

## Accessibility Features

### Screen Reader Support
- **Semantic HTML**: Proper form labels, headings, and ARIA attributes
- **Form Labels**: Explicit labels for all form inputs
- **Modal Management**: Focus trapping and proper ARIA attributes
- **Status Announcements**: Screen reader alerts for status changes

### Keyboard Navigation
- **Tab Order**: Logical navigation through interactive elements
- **Form Navigation**: Tab through form fields in proper order
- **Modal Focus**: Focus moves to modal on open, returns on close
- **Button Activation**: Enter/Space for all interactive elements

### Visual Accessibility
- **Color Contrast**: Status badges and form elements meet WCAG standards
- **Focus Indicators**: Visible focus rings on all interactive elements
- **Error Indication**: Clear visual and textual error messaging
- **Text Alternatives**: Icon buttons have appropriate aria-labels

## Performance Optimizations

### Rendering Optimizations
- **Conditional Rendering**: Forms and modals only render when needed
- **Memoization**: Project cards could be memoized for large lists
- **Lazy Loading**: Modal content loaded on demand

### Data Fetching
- **Single API Call**: All project data loaded at once with relations
- **Optimistic Updates**: Immediate UI changes with error rollback
- **Real-time Sync**: WebSocket updates for live collaboration

## Theme & Styling

### Color Scheme
- **Status Badges**: Green (Active), Blue (Completed), Yellow (On Hold), Red (Cancelled)
- **Action Buttons**: Primary (New Project), Secondary (Gantt/Capacity/Export)
- **Form Styling**: Consistent border colors and focus states
- **Modal Overlays**: Semi-transparent backdrop with centered content

### Component Library Usage
- **Cards**: Shadcn Card components with consistent padding and styling
- **Buttons**: Variant system (primary, secondary, ghost, danger)
- **Badges**: Status indicators with color-coded variants
- **Forms**: HTML5 inputs with custom styling and validation
- **Modals**: Custom modal implementations with backdrop handling

### Spacing & Layout
- **Grid Systems**: Tailwind responsive grids with proper gap spacing
- **Form Layout**: Consistent field spacing and alignment
- **Card Spacing**: Uniform padding and margin throughout
- **Modal Spacing**: Generous padding with proper content flow

The Projects page UI represents a comprehensive project management interface with complex interactions, multiple operational modes, and advanced visualization features, designed for enterprise-level project coordination and resource management.
