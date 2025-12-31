# Dashboard Component Inventory

## Page Overview
**Route**: `/app/dashboard`  
**Purpose**: Main dashboard displaying business metrics, charts, and recent activity  
**Primary Entities**: Dashboard, Analytics, Expenses, Employees, Projects, Billing  
**RBAC Required**: None (accessible to all authenticated users)  

## Component Hierarchy & Import Graph

### Main Dashboard Component
**File**: `src/pages/Dashboard.tsx`  
**Type**: Page Component  
**Imports**:
- React hooks: `useState`, `useNavigate` from 'react-router-dom'
- UI Components: `StatsCard`, `ExpenseChart`, `RecentExpenses`, `Button`, `Select`, `Card`
- Hooks: `useExpenses`, `useAnalytics`, `useEmployees`, `useProjects`, `useBilling`
- Utils: `api`, `config`, `createChartData`, `createPieChartData`, chart theme utilities
- Chart.js: `Line`, `Bar`, `Pie` from 'react-chartjs-2'

**Key Props/State**:
- `isExpenseFormOpen`: boolean for expense form modal
- `isSeeding`: boolean for database seeding state
- `timeRange`: '30d'|'90d'|'6m'|'1y' for filtering
- `paletteIndex`: number for chart color theming

**Triggers/Handlers**:
- `handleSeedDatabase`: POST `/dev/comprehensive-seed` (dev only)
- Navigation to expense approvals and expense page
- Time range selection
- Chart palette switching

### Dashboard Child Components

#### 1. StatsCard
**File**: `src/components/dashboard/StatsCard.tsx`  
**Type**: Presentation Component  
**Key Props**: `title`, `value`, `icon`, `trend`, `color`  
**Features**: Trend indicators, responsive design, accessibility labels  

#### 2. ExpenseChart
**File**: `src/components/dashboard/ExpenseChart.tsx`  
**Type**: Container Component (with lazy loading)  
**Key Props**: `data: DashboardStats`  
**Features**: Lazy loads `ExpenseChartLazy`, loading fallback  

#### 3. RecentExpenses
**File**: `src/components/dashboard/RecentExpenses.tsx`  
**Type**: Presentation Component  
**Key Props**: `expenses: Expense[]`  
**Features**: Status badges, formatted amounts, navigation links  

### Dashboard Hooks & Data Flow

#### useExpenses Hook
**File**: `src/hooks/useExpenses.ts`  
**API Calls**:
- GET `/expenses` - fetches all expenses
- GET `/expenses/categories` - fetches expense categories
- POST `/expenses` - creates new expense
- PUT `/expenses/:id` - updates expense
- DELETE `/expenses/:id` - deletes expense

**WebSocket Events**:
- `expense:created`
- `expense:updated`
- `expense:deleted`

#### useAnalytics Hook
**File**: `src/hooks/useAnalytics.ts`  
**API Calls**:
- GET `/analytics` - fetches dashboard analytics data

#### useEmployees Hook
**File**: `src/hooks/useEmployees.ts`  
**API Calls**:
- GET `/employees` - fetches employee data

#### useProjects Hook
**File**: `src/hooks/useProjects.ts`  
**API Calls**:
- GET `/projects` - fetches project data

#### useBilling Hook
**File**: `src/hooks/useBilling.ts`  
**API Calls**:
- GET `/billing/invoices` - fetches invoice data

## UI Elements Inventory

### Header Section
- **Title**: "Dashboard" (h1)
- **Subtitle**: "Comprehensive insights into your business performance"
- **Time Range Selector**: Dropdown (30d/90d/6m/1y)
- **Add Expense Button**: Primary button, opens ExpenseForm modal
- **View Approvals Button**: Secondary button, navigates to expenses
- **Palette Switcher**: Color theme selector (dev feature)
- **Seed Database Button**: Development-only, triggers data seeding

### Key Metrics Cards (4 cards)
1. **Total Expenses**: Dollar amount with trend
2. **Monthly Expenses**: Dollar amount with trend
3. **Next Month Cash Flow**: Projected amount with trend
4. **Budget Variance**: Variance amount with trend

### Financial KPIs (3 cards)
- Dynamic KPI cards showing targets, actuals, and progress bars
- Trend indicators (up/down)
- Percentage changes

### Charts Grid (6 charts)
1. **Revenue vs Expenses Trend**: Line chart
2. **Cash Flow Forecast**: Line chart
3. **Budget vs Actual Spending**: Bar chart
4. **Employees by Department**: Pie chart
5. **Project Status Distribution**: Pie chart
6. **Invoice Trends**: Bar chart

### Full-Width Sections
- **Expense Distribution Chart**: Custom expense breakdown
- **Recent Expenses List**: Table of recent expense entries

### Modals/Dialogs
- **Expense Form**: Modal for creating new expenses

## API Endpoints Used

### Primary Endpoints
1. `GET /analytics` - Dashboard statistics and charts data
2. `GET /expenses` - Recent expenses for list
3. `GET /employees` - Employee data for department chart
4. `GET /projects` - Project data for status chart
5. `GET /billing/invoices` - Invoice data for trends chart

### Secondary Endpoints
- `GET /expenses/categories` - Expense categories
- `POST /dev/comprehensive-seed` - Database seeding (dev only)

## Database Tables Accessed

### Primary Tables
- `Expense` - Expense amounts, categories, dates, status
- `Employee` - Department distribution, employee counts
- `Project` - Status distribution, project counts
- `Invoice` - Payment trends, amounts over time
- `Category` - Budget limits, category types
- `Integration` - Integration status for analytics

### Secondary Tables
- `TimeEntry` - Time tracking data
- `RateCard` - Rate card information
- `AnomalyAlert` - Anomaly detection data

## Status Classification

### Fully Working ✅
- Core dashboard rendering and layout
- Data fetching from all APIs
- Chart rendering with Chart.js
- Time range filtering
- Navigation between pages
- Responsive design
- Accessibility features (ARIA labels, screen reader support)

### Partially Working ⚠️
- Real-time updates via WebSocket (events connected but may have edge cases)
- Chart theming/palette switching (functional but limited options)
- Database seeding (works but only in dev environment)

### Needs Testing 🔍
- Error states when APIs fail
- Loading states for all components
- Offline/network failure scenarios
- Multi-tab synchronization
- Performance with large datasets

## Notes
- Dashboard uses lazy loading for heavy chart components
- Implements optimistic updates and real-time sync
- Has development-only features (seeding, palette switcher)
- Uses comprehensive memoization for performance
- Supports multiple chart themes and color palettes
