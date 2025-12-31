# Dashboard UI Inventory

## Page Structure Overview
**Route**: `/app/dashboard`  
**Layout**: Full-width responsive layout with header, metrics cards, charts grid, and data tables  
**Responsive Breakpoints**: Mobile (sm), Tablet (md), Desktop (lg), Large Desktop (xl)  

## Hierarchical Component Tree

```
Dashboard Page
├── Header Section
│   ├── Page Title & Subtitle
│   ├── Time Range Selector (Select)
│   ├── Add Expense Button (Primary)
│   ├── View Approvals Button (Secondary)
│   ├── Palette Switcher (Dev Only)
│   └── Seed Database Button (Dev Only)
│
├── Key Metrics Section (4 Cards)
│   ├── Total Expenses Card
│   ├── Monthly Expenses Card
│   ├── Next Month Cash Flow Card
│   └── Budget Variance Card
│
├── Financial KPIs Section (3 Cards)
│   ├── KPI Card 1 (Dynamic)
│   ├── KPI Card 2 (Dynamic)
│   └── KPI Card 3 (Dynamic)
│
├── Charts Grid (6 Charts)
│   ├── Revenue vs Expenses Trend (Line Chart)
│   ├── Cash Flow Forecast (Line Chart)
│   ├── Budget vs Actual (Bar Chart)
│   ├── Employees by Department (Pie Chart)
│   ├── Project Status Distribution (Pie Chart)
│   └── Invoice Trends (Bar Chart)
│
├── Full-Width Sections
│   ├── Expense Distribution Chart
│   └── Recent Expenses List
│
└── Modals
    └── Expense Form Modal
```

## Detailed UI Element Inventory

### 1. Header Section

#### Page Title & Subtitle
- **Type**: Heading + Paragraph
- **Location**: Top left of header
- **Content**: "Dashboard" (h1), "Comprehensive insights into your business performance" (p)
- **Responsive**: Stacked on mobile, inline on desktop
- **Accessibility**: h1 semantic heading

#### Time Range Selector
- **Type**: Select Dropdown
- **Options**: ["Last 30 days", "Last 90 days", "Last 6 months", "Last year"]
- **Values**: ["30d", "90d", "6m", "1y"]
- **Default**: "6m" (Last 6 months)
- **Icon**: Calendar (lucide-react)
- **Triggers**: `setTimeRange` state update, re-fetches all data
- **Accessibility**: Proper label, keyboard navigation

#### Add Expense Button
- **Type**: Primary Button
- **Text**: "Add Expense"
- **Icon**: Plus (lucide-react)
- **Action**: Opens ExpenseForm modal (`setIsExpenseFormOpen(true)`)
- **ARIA**: `aria-label="Add new expense"`
- **Disabled State**: None

#### View Approvals Button
- **Type**: Secondary Button
- **Text**: "View Approvals"
- **Action**: Navigate to `/app/expenses` route
- **ARIA**: `aria-label="View expense approvals"`

#### Palette Switcher (Development Only)
- **Type**: Color Picker Buttons
- **Condition**: `config.isDevelopment === true`
- **Elements**: 5 circular color buttons
- **Action**: `setPaletteIndex(idx)` - changes chart color theme
- **Accessibility**: `title` attribute for each button

#### Seed Database Button (Development Only)
- **Type**: Secondary Button
- **Condition**: `config.isDevelopment === true`
- **Text**: "Seed Database" / "Seeding..." (when loading)
- **Icon**: Database (lucide-react)
- **Action**: `handleSeedDatabase()` - POST to `/dev/comprehensive-seed`
- **States**: Normal, Loading (disabled), Error (alert)
- **ARIA**: Dynamic aria-label based on state

### 2. Key Metrics Cards (StatsCard Components)

#### Shared StatsCard Properties
- **Type**: Card with icon, value, trend indicator
- **Layout**: Icon left, content right (responsive flex)
- **Trend Display**: Percentage + direction icon + "vs last month"
- **Responsive**: Single column mobile, 2/4 column desktop
- **Memoized**: Custom comparison for performance

#### Total Expenses Card
- **Title**: "Total Expenses"
- **Value**: Formatted currency (e.g., "$12,345.67")
- **Icon**: DollarSign (green theme)
- **Color**: Blue
- **Trend**: Calculated from data
- **Source**: `stats.totalExpenses`

#### Monthly Expenses Card
- **Title**: "Monthly Expenses"
- **Value**: Formatted currency
- **Icon**: Receipt (green theme)
- **Color**: Green
- **Trend**: Positive indicator
- **Source**: `stats.monthlyExpenses`

#### Next Month Cash Flow Card
- **Title**: "Next Month Cash Flow"
- **Value**: Formatted currency
- **Icon**: TrendingUp (green theme)
- **Color**: Green
- **Trend**: Positive indicator
- **Source**: `analyticsStats.nextMonthCashFlow`

#### Budget Variance Card
- **Title**: "Budget Variance"
- **Value**: Formatted currency with sign
- **Icon**: Target (dynamic color based on variance)
- **Color**: Red (negative) or Green (positive)
- **Trend**: Based on variance percentage
- **Source**: `analyticsStats.budgetVariance`

### 3. Financial KPIs Section

#### KPI Card Structure
- **Type**: Dynamic card with progress visualization
- **Layout**: Title + trend on top, value + progress bar below
- **Progress Bar**: Visual representation of target achievement
- **Color Coding**: Green (achieved), Yellow (progressing), Red (below target)
- **Trend Indicator**: Up/Down arrow with percentage change

#### KPI Data Structure
```typescript
interface KPI {
  name: string;
  value: number;
  target: number;
  change: number;
  trend: 'up' | 'down';
  unit: '$' | '%' | '';
}
```

### 4. Charts Grid Section

#### Chart Container Properties
- **Type**: Card with header and content area
- **Height**: Fixed 320px (h-80)
- **Responsive**: 1 column mobile, 2 columns tablet, 3 columns desktop
- **Loading State**: Skeleton or empty state
- **Error State**: Fallback message

#### Revenue vs Expenses Trend (Line Chart)
- **Title**: "Revenue vs Expenses Trend"
- **Icon**: BarChart3
- **Data**: Monthly trend data (revenue + expenses)
- **Type**: Line chart with area fill
- **Colors**: Theme-aware (primary + error colors)
- **Interactive**: Tooltips, legends

#### Cash Flow Forecast (Line Chart)
- **Title**: "Cash Flow Forecast"
- **Icon**: TrendingUp
- **Data**: 6-month projection (income + expenses)
- **Type**: Line chart with gradients
- **Colors**: Primary + success colors

#### Budget vs Actual (Bar Chart)
- **Title**: "Budget vs Actual Spending"
- **Icon**: Target
- **Data**: Category-wise budget comparison
- **Type**: Bar chart (budgeted vs actual)
- **Colors**: Warning + purple colors

#### Employees by Department (Pie Chart)
- **Title**: "Employees by Department"
- **Icon**: Users
- **Data**: Department distribution
- **Type**: Pie chart with legend
- **Empty State**: "No employees data available" + icon
- **Colors**: Theme-aware palette

#### Project Status Distribution (Pie Chart)
- **Title**: "Project Status Distribution"
- **Icon**: Briefcase
- **Data**: Status distribution (Active, Completed, etc.)
- **Type**: Pie chart with legend
- **Empty State**: "No projects data available" + icon
- **Colors**: Theme-aware palette

#### Invoice Trends (Bar Chart)
- **Title**: "Invoice Trends"
- **Icon**: FileText
- **Data**: Monthly invoice totals (paid + pending)
- **Type**: Bar chart (paid vs pending)
- **Empty State**: "No invoice data available" + icon
- **Colors**: Primary + error colors

### 5. Full-Width Sections

#### Expense Distribution Chart
- **Type**: Custom expense breakdown component
- **Data Source**: `stats` (DashboardStats)
- **Layout**: Full width below charts grid
- **Lazy Loaded**: `ExpenseChartLazy` component

#### Recent Expenses List
- **Type**: Card with expense list
- **Structure**: Header + list items
- **Item Layout**: Flex with description, status, amount
- **Status Badge**: Color-coded (Draft/Warning, Pending/Secondary, Approved/Success, Rejected/Danger)
- **Navigation**: "View all" link to `/expenses`
- **Responsive**: Responsive text sizing

### 6. Modals & Overlays

#### Expense Form Modal
- **Type**: Modal overlay
- **Trigger**: "Add Expense" button
- **Content**: `ExpenseForm` component
- **State**: `isExpenseFormOpen`
- **Close Actions**: ESC key, click outside, close button
- **Focus Management**: Focus trap, return focus to trigger

## Interactive Elements & Behaviors

### Buttons & Actions
| Element | Type | Action | States | Accessibility |
|---------|------|--------|--------|---------------|
| Add Expense | Primary Button | Open modal | Normal | aria-label, keyboard activation |
| View Approvals | Secondary Button | Navigate | Normal | aria-label, keyboard activation |
| Seed Database | Secondary Button | API call | Normal/Loading | aria-label, disabled when loading |
| Time Range Select | Select | Update state | Multiple options | Proper labeling, keyboard nav |
| Palette Buttons | Color Buttons | Change theme | 5 color options | title attribute |

### Form Elements
| Element | Type | Validation | States | Accessibility |
|---------|------|------------|--------|---------------|
| Time Range | Select | Required | 4 options | Label, keyboard navigation |

### Navigation Elements
| Element | Type | Destination | Context |
|---------|------|-------------|---------|
| View all (expenses) | Link | `/expenses` | Recent expenses section |
| View Approvals | Button | `/expenses` | Header actions |

## Responsive Design Specifications

### Breakpoints
- **Mobile (< 640px)**: Single column, stacked header, compact cards
- **Tablet (640px - 1024px)**: 2-column grid, inline header
- **Desktop (> 1024px)**: 4-column metrics, 3-column charts
- **Large Desktop (> 1280px)**: Full layout with spacing

### Layout Adjustments
- **Header**: Flex column → row at md breakpoint
- **Metrics Cards**: 1 column → 2 columns → 4 columns
- **Charts Grid**: 1 column → 2 columns → 3 columns
- **Text Sizing**: Responsive text classes (text-sm → text-xl)

## Loading & Error States

### Loading States
- **Page Level**: Spinner with "Loading dashboard data..." (aria-live)
- **Chart Level**: Skeleton cards or loading text
- **Button Level**: "Seeding..." text, disabled state

### Error States
- **API Failure**: Toast notification (not shown in UI inventory)
- **Chart Data**: Empty state with icon and message
- **Seed Failure**: Browser alert (should be toast)

## Accessibility Features

### Screen Reader Support
- **Semantic HTML**: h1, proper headings hierarchy
- **ARIA Labels**: All interactive elements labeled
- **Live Regions**: Loading states announced
- **Focus Management**: Modal focus trap, return focus

### Keyboard Navigation
- **Tab Order**: Logical focus flow through all interactive elements
- **Enter/Space**: Button activation
- **ESC**: Modal close
- **Arrow Keys**: Select dropdown navigation

### Visual Accessibility
- **Color Contrast**: Theme-aware colors with fallbacks
- **Focus Indicators**: Visible focus rings
- **Text Scaling**: Responsive text sizes
- **Icon Alternatives**: Screen reader text for icons

## Performance Optimizations

### Memoization
- **Stats Calculations**: `React.useMemo` for expensive computations
- **Chart Data**: Memoized data transformations
- **Component Memo**: `React.memo` with custom comparison

### Lazy Loading
- **Chart Components**: `React.lazy` for heavy chart libraries
- **Route Level**: All pages lazy loaded

### Code Splitting
- **Dynamic Imports**: Chart components loaded on demand
- **Bundle Optimization**: Separate chunks for dashboard features

## Theme & Styling

### Theme Variables
- **Color Palette**: Dynamic palette switching (dev feature)
- **Dark Mode**: CSS custom properties for theme switching
- **Responsive Spacing**: Tailwind responsive utilities
- **Animation**: Framer Motion for smooth transitions

### CSS Classes
- **Layout**: Flexbox and Grid layouts
- **Spacing**: Consistent margin/padding system
- **Typography**: Responsive text hierarchy
- **Interactive States**: Hover, focus, active states
