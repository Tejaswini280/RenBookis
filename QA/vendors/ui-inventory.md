# UI Inventory - Vendors Page

## Page Structure Hierarchy

### Main Page (`/app/vendors`)
- **Header Section**
  - Page Title: "Vendor Management" (h1)
  - Subtitle: "Manage vendors, bills, and payments" (p)
  - Conditional Action Buttons (Add Vendor / New Bill)
- **Dashboard Stats Grid** (4 cards)
  - Total Vendors Card
  - Pending Bills Card
  - Overdue Bills Card
  - Monthly Spending Card
- **Tabbed Interface** (3 tabs)
  - Vendors Tab
  - Bills Tab
  - Payments Tab
- **Modal System**
  - Vendor Form Modal
  - Bill Form Modal
  - Payment Form Modal

## Detailed UI Component Inventory

### Page Header Section
| Component | Type | Selector/ID | Purpose | Content | States | Interactions |
|-----------|------|-------------|---------|---------|--------|--------------|
| Page Title | `h1` | `.text-2xl.font-bold.text-gray-900` | Main page heading | "Vendor Management" | Static | None |
| Page Subtitle | `p` | `.text-gray-600` | Page description | "Manage vendors, bills, and payments" | Static | None |
| Add Vendor Button | `Button` | `[leftIcon=Plus]` | Create vendor | "Add Vendor" | Conditional (vendors tab + permission) | Click → Open VendorForm modal |
| New Bill Button | `Button` | `[leftIcon=FileText]` | Create bill | "New Bill" | Conditional (bills tab + permission) | Click → Open BillForm modal |

### Dashboard Stats Cards Grid
| Component | Type | Selector/ID | Purpose | Layout | Data Source | States |
|-----------|------|-------------|---------|--------|-------------|--------|
| Stats Grid | `div` | `.grid.grid-cols-1.md\\:grid-cols-4.gap-4` | KPI display grid | 1-4 columns responsive | `/api/vendors/dashboard` | Loading → Data → Error |
| Total Vendors Card | `Card` | Card with Building2 icon | Vendor count | Single card | dashboardData.vendors.total | Dynamic |
| Pending Bills Card | `Card` | Card with FileText icon | Unpaid bills | Single card | dashboardData.bills.pending | Dynamic |
| Overdue Bills Card | `Card` | Card with AlertCircle icon | Overdue bills | Single card | dashboardData.bills.overdue | Dynamic |
| Monthly Spending Card | `Card` | Card with DollarSign icon | Monthly total | Single card | dashboardData.payments.monthlyAmount | Dynamic |

### Card Structure Details
```
Stats Card Structure:
├── Icon Container (.flex.items-center.justify-between)
│   ├── Card Title (.text-sm.font-medium.text-gray-600)
│   └── Icon (.h-8.w-8 with semantic colors)
└── Value Display (.text-2xl.font-bold with semantic colors)
    └── Formatted Value (currency/number)
```

### Tabbed Navigation System
| Component | Type | Selector/ID | Purpose | States | Interactions |
|-----------|------|-------------|---------|--------|--------------|
| Tabs Container | `Tabs` | `Tabs[value=activeTab]` | Tab navigation | vendors/bills/payments | Tab change |
| Tab List | `TabsList` | `.grid.w-full.grid-cols-3` | Tab triggers | 3 equal columns | Click → Change activeTab |
| Vendors Tab | `TabsTrigger` | `TabsTrigger[value="vendors"]` | Vendors section | Active/inactive | Click → Show vendors content |
| Bills Tab | `TabsTrigger` | `TabsTrigger[value="bills"]` | Bills section | Active/inactive | Click → Show bills content |
| Payments Tab | `TabsTrigger` | `TabsTrigger[value="payments"]` | Payments section | Active/inactive | Click → Show payments content |

### Vendors Tab Content

#### Search & Filter Controls
| Component | Type | Selector/ID | Purpose | Features | States |
|-----------|------|-------------|---------|----------|--------|
| Search Container | `div` | `.flex.flex-col.sm\\:flex-row.gap-4` | Filter controls | Responsive layout | Static |
| Search Input | `Input` | `Input[placeholder="Search vendors..."]` | Text search | Icon, placeholder | Typing → Filter |
| Status Filters | `Button[]` | `Button[variant="secondary"]` | Status filtering | All/Active/Inactive | Click → Filter |
| All Button | `Button` | `Button:contains("All")` | Show all vendors | Toggle active | Click → statusFilter = 'all' |
| Active Button | `Button` | `Button:contains("Active")` | Show active vendors | Toggle active | Click → statusFilter = 'Active' |
| Inactive Button | `Button` | `Button:contains("Inactive")` | Show inactive vendors | Toggle active | Click → statusFilter = 'Inactive' |

#### Vendors List Container
| Component | Type | Selector/ID | Purpose | States | Features |
|-----------|------|-------------|---------|--------|----------|
| List Container | `Card` | Card with vendor list | Vendor display | Empty/Populated | Scrollable, responsive |
| Empty State | `div` | `.text-center.py-12` | No vendors message | Conditional | Icon, title, description, CTA |
| Vendors Grid | `div` | `.divide-y.divide-gray-200` | Vendor cards list | Dynamic | Motion animations |

### Individual Vendor Card Structure
```
Vendor Card:
├── Header (.flex.items-start.justify-between.mb-4)
│   ├── Vendor Info (.flex.items-center.space-x-3)
│   │   ├── Avatar (.w-10.h-10.bg-primary-100.rounded-lg)
│   │   │   └── Building2 Icon (.h-5.w-5.text-primary-600)
│   │   ├── Name & Status
│   │   │   ├── Name (.font-semibold.text-gray-900)
│   │   │   └── Status Badge
│   └── Action Buttons (.flex.space-x-2)
│       ├── Edit Button (Edit icon)
│       └── Delete Button (Trash2 icon)
├── Contact Info (.space-y-2.mb-4)
│   ├── Email (.flex.items-center.text-sm.text-gray-600)
│   │   └── Mail Icon (.h-4.w-4.mr-2)
│   ├── Phone [conditional] (.flex.items-center.text-sm.text-gray-600)
│   │   └── Phone Icon (.h-4.w-4.mr-2)
│   └── Payment Terms (.flex.items-center.text-sm.text-gray-600)
│       └── Calendar Icon (.h-4.w-4.mr-2)
├── Services Section [conditional] (.mb-4)
│   ├── Services Label (.text-xs.font-medium.text-gray-500.mb-2)
│   └── Service Tags (.flex.flex-wrap.gap-1)
│       ├── Service Tag (.px-2.py-1.bg-primary-100.text-primary-800.text-xs.rounded-full)
│       └── Overflow Tag [conditional] (.px-2.py-1.bg-gray-100.text-gray-600)
└── Footer (.flex.items-center.justify-between.pt-4.border-t.border-gray-200)
    ├── Bills Count (.text-sm.text-gray-600)
    └── View Details Button (.size="sm" variant="ghost")
```

### Bills Tab Content

#### Bulk Operations Bar
| Component | Type | Selector/ID | Purpose | States | Features |
|-----------|------|-------------|---------|--------|----------|
| Bulk Bar | `BulkOperations` | `BulkOperations[selectedItems=selectedBillObjects]` | Multi-select actions | Hidden/Visible | Selection count, action dropdown |
| Clear Selection | `Button` | Button in bulk bar | Deselect all | Always visible | Click → Clear selection |
| Bulk Actions | `Button[]` | Bulk action buttons | Mass operations | Permission-based | Click → API call |

#### Bills Search & Filters
| Component | Type | Selector/ID | Purpose | Features | States |
|-----------|------|-------------|---------|--------|----------|
| Bills Search | `Input` | `Input[placeholder="Search bills..."]` | Bill search | Icon, placeholder | Typing → Filter |
| Bills Status Filters | `Button[]` | Status filter buttons | Bill status | All/Approved/Paid | Click → Filter |

#### Bills Table Structure
```
Bills Table:
├── Table Container (.overflow-x-auto)
│   └── Table (.min-w-full.divide-y.divide-gray-200)
│       ├── Table Head (.bg-gray-50)
│       │   └── Header Row
│       │       ├── Select All Checkbox (.px-6.py-3.text-left)
│       │       ├── Bill # Header (.px-6.py-3.text-left)
│       │       ├── Vendor Header (.px-6.py-3.text-left)
│       │       ├── Amount Header (.px-6.py-3.text-left)
│       │       ├── Due Date Header (.px-6.py-3.text-left)
│       │       ├── Status Header (.px-6.py-3.text-left)
│       │       └── Actions Header (.px-6.py-3.text-left)
│       └── Table Body (.bg-white.divide-y.divide-gray-200)
│           └── Bill Rows [dynamic]
│               ├── Selection Checkbox (.px-6.py-4)
│               ├── Bill Number (.px-6.py-4.text-sm.font-medium.text-gray-900)
│               ├── Vendor Name (.px-6.py-4.text-sm.text-gray-900)
│               ├── Amount (.px-6.py-4.text-sm.text-gray-900)
│               ├── Due Date (.px-6.py-4.text-sm.text-gray-500)
│               ├── Status Badge (.px-6.py-4)
│               └── Action Buttons (.px-6.py-4.text-sm.font-medium.space-x-2)
│                   ├── Pay Button (DollarSign icon, disabled if paid)
│                   └── Edit Button (Edit icon)
```

### Payments Tab Content
| Component | Type | Selector/ID | Purpose | Content | States |
|-----------|------|-------------|---------|---------|--------|
| Payments Card | `Card` | Card with CreditCard icon | Payment history | Placeholder content | Static |
| Placeholder Icon | `CreditCard` | `.h-16.w-16.text-gray-300` | Visual indicator | Large icon | Static |
| Placeholder Title | `h3` | `.text-lg.font-medium.text-gray-900.mb-2` | Coming soon message | "Payment tracking coming soon" | Static |
| Placeholder Description | `p` | `.text-gray-500` | Feature description | "This feature will show payment history and analytics" | Static |

## Modal System Inventory

### Vendor Form Modal
| Component | Type | Selector/ID | Purpose | States | Interactions |
|-----------|------|-------------|---------|--------|--------------|
| Vendor Modal | `VendorForm` | `VendorForm[isOpen=isVendorFormOpen]` | Vendor CRUD | Open/Closed/Loading | Form submit, validation |
| Modal Overlay | Inherited | Modal backdrop | Background | Semi-transparent | Click → Close |
| Modal Content | Inherited | Form container | Vendor fields | Dynamic | Field input, validation |
| Modal Actions | Inherited | Button group | Save/Cancel | Loading states | Click → Submit/Cancel |

### Bill Form Modal
| Component | Type | Selector/ID | Purpose | States | Interactions |
|-----------|------|-------------|---------|--------|--------------|
| Bill Modal | `BillForm` | `BillForm[isOpen=isBillFormOpen]` | Bill CRUD | Open/Closed | Form operations |
| Modal Fields | Inherited | Bill form fields | Bill data | Validation states | Input changes |

### Payment Form Modal
| Component | Type | Selector/ID | Purpose | States | Interactions |
|-----------|------|-------------|---------|--------|--------------|
| Payment Modal | `PaymentForm` | `PaymentForm[isOpen=isPaymentFormOpen]` | Payment processing | Open/Closed | Payment submission |

## Form Inventory

### Vendor Form (Modal)
| Field | Type | Required | Validation | States | Source |
|-------|------|----------|------------|--------|--------|
| Name | Text Input | Yes | Min length, unique | Error/Success | User input |
| Email | Email Input | Yes | Email format, unique | Error/Success | User input |
| Phone | Phone Input | No | Phone format | Error/Success | User input |
| Address | Textarea | No | Text validation | Default | User input |
| Payment Terms | Number Input | Yes | Min 0 | Error/Success | User input |
| Services | Multi-select | No | Array validation | Default | User input |
| Status | Select | Yes | Enum validation | Default | User input |

### Bill Form (Modal)
| Field | Type | Required | Validation | States | Source |
|-------|------|----------|------------|--------|--------|
| Bill Number | Text Input | Yes | Unique per company | Error/Success | Auto-generated/User input |
| Vendor | Select | Yes | Exists validation | Error/Success | Vendor dropdown |
| Description | Textarea | No | Text validation | Default | User input |
| Amount | Number Input | Yes | Min 0.01 | Error/Success | User input |
| Tax Rate | Number Input | No | 0-100 | Error/Success | User input |
| Due Date | Date Input | Yes | Future date | Error/Success | Date picker |
| Status | Select | Yes | Enum validation | Default | User input |

### Payment Form (Modal)
| Field | Type | Required | Validation | States | Source |
|-------|------|----------|------------|--------|--------|
| Amount | Number Input | Yes | ≤ Bill amount | Error/Success | Pre-filled/User input |
| Payment Method | Select | Yes | Enum validation | Default | User input |
| Payment Date | Date Input | Yes | ≤ Today | Error/Success | Date picker |
| Reference | Text Input | No | Text validation | Default | User input |
| Notes | Textarea | No | Text validation | Default | User input |

## Interactive Elements Inventory

### Button Inventory
| Button | Location | Purpose | States | Permissions | Interactions |
|--------|----------|---------|--------|-------------|--------------|
| Add Vendor | Header | Create vendor | Default/Hover | vendor:create | Click → Open modal |
| New Bill | Header | Create bill | Default/Hover | vendor:bills:create | Click → Open modal |
| Edit Vendor | Vendor card | Edit vendor | Ghost/Hover | vendor:edit | Click → Open modal |
| Delete Vendor | Vendor card | Delete vendor | Ghost/Hover/Danger | vendor:delete | Click → Confirm → Delete |
| View Details | Vendor card | View vendor | Ghost/Hover | None | Click → Navigate |
| Pay Bill | Bills table | Process payment | Ghost/Hover/Disabled | bill:pay | Click → Open modal |
| Edit Bill | Bills table | Edit bill | Ghost/Hover | bill:edit | Click → Open modal |
| Bulk Actions | Bulk bar | Mass operations | Default/Destructive | Various | Click → API call |
| Clear Selection | Bulk bar | Deselect all | Ghost | None | Click → Clear selection |

### Table Interactions
| Element | Location | Purpose | States | Interactions |
|---------|----------|---------|--------|--------------|
| Select All Checkbox | Table header | Select/deselect all | Checked/Indeterminate/Unchecked | Click → Toggle all |
| Row Checkbox | Table rows | Select individual bill | Checked/Unchecked | Click → Add/remove from selection |
| Sort Headers | Table headers | Column sorting | Ascending/Descending/None | Click → Sort |
| Row Hover | Table rows | Highlight row | Default/Hover | Hover → Visual feedback |

## Layout & Responsive Behavior

### Breakpoint Behavior
| Breakpoint | Header Layout | Stats Grid | Tab Layout | Table Behavior |
|------------|----------------|------------|------------|----------------|
| Mobile (< 640px) | Stacked vertical | 1 column | 3 stacked tabs | Horizontal scroll |
| Tablet (640px - 1024px) | Horizontal | 2 columns | 3 tabs | Horizontal scroll |
| Desktop (> 1024px) | Horizontal | 4 columns | 3 tabs | Full width |

### Responsive Classes Used
- **Header**: `flex-col lg:flex-row lg:items-center lg:justify-between`
- **Stats Grid**: `grid-cols-1 md:grid-cols-4`
- **Search Controls**: `flex-col sm:flex-row`
- **Table**: `overflow-x-auto` for mobile scrolling

## Loading & Error States

### Loading States
| Component | Loading Indicator | Trigger | Duration |
|-----------|-------------------|---------|----------|
| Page Load | Spinner (.h-8.w-8) | Initial data load | API response time |
| Modal Submit | Button loading state | Form submission | API response time |
| Bulk Actions | Button loading + progress | Bulk operations | API response time |

### Error States
| Error Type | Display Method | User Action | Recovery |
|------------|----------------|-------------|----------|
| API Failure | Toast notification | Retry available | Manual retry |
| Form Validation | Inline field errors | Fix input | Auto-clear on valid input |
| Permission Denied | Hidden/disabled UI | None | Contact admin |
| Network Error | Toast + retry option | Retry | Automatic on reconnect |

## Accessibility Features

### Current Implementation
- **Semantic HTML**: Proper table structure, headings, landmarks
- **ARIA Support**: Inherited from shadcn/ui components
- **Keyboard Navigation**: Tab navigation through interactive elements
- **Focus Management**: Modal focus trapping (inherited)
- **Color Contrast**: Semantic colors with proper contrast ratios
- **Screen Reader**: Table headers, button labels, status announcements

### Accessibility Test Points
| Feature | Test Method | Expected Result |
|---------|-------------|-----------------|
| Keyboard Navigation | Tab through interface | All interactive elements reachable |
| Screen Reader | NVDA/JAWS testing | Proper announcements and navigation |
| Color Contrast | WAVE tool | WCAG AA compliance |
| Focus Indicators | Visual inspection | Clear focus rings on all elements |
| Modal Accessibility | Keyboard testing | Proper focus trapping and ESC handling |

## Performance Considerations

### Rendering Performance
- **List Virtualization**: Not implemented (could be added for 100+ items)
- **Memoization**: No React.memo usage (opportunity for optimization)
- **Bundle Size**: Large imports (framer-motion, multiple icons)
- **Re-renders**: Multiple state updates could cause cascading re-renders

### Network Performance
- **Parallel API Calls**: Promise.allSettled for initial load
- **Caching**: No explicit caching (relies on browser defaults)
- **Payload Size**: Full dataset loaded (no pagination)
- **Real-time Updates**: WebSocket subscriptions for bill changes

## Testing Selectors

### Page-Level Selectors
```typescript
// Page structure
const pageTitle = screen.getByRole('heading', { level: 1, name: /vendor management/i });
const pageSubtitle = screen.getByText(/manage vendors, bills, and payments/i);

// Tab navigation
const vendorsTab = screen.getByRole('tab', { name: /vendors/i });
const billsTab = screen.getByRole('tab', { name: /bills/i });
const paymentsTab = screen.getByRole('tab', { name: /payments/i });

// Stats cards
const totalVendorsCard = screen.getByText('Total Vendors').closest('[role="article"]');
const pendingBillsCard = screen.getByText('Pending Bills').closest('[role="article"]');
```

### Component Selectors
```typescript
// Search and filters
const vendorSearchInput = screen.getByPlaceholderText('Search vendors...');
const billSearchInput = screen.getByPlaceholderText('Search bills...');

// Buttons
const addVendorButton = screen.getByRole('button', { name: /add vendor/i });
const newBillButton = screen.getByRole('button', { name: /new bill/i });

// Modals
const vendorModal = screen.getByRole('dialog'); // When open
const billModal = screen.getByRole('dialog'); // When open
```

### E2E Selectors
```typescript
// Navigation
await page.goto('/app/vendors');
await expect(page.locator('h1')).toContainText('Vendor Management');

// Tab interaction
await page.click('text=Vendors');
await expect(page.locator('text=Add Vendor')).toBeVisible();

// Form interaction
await page.click('text=Add Vendor');
await expect(page.locator('role=dialog')).toBeVisible();
```

## Conclusion

The Vendors page UI inventory reveals a sophisticated, feature-rich interface with complex state management, tabbed navigation, and comprehensive CRUD operations. The page successfully implements a professional vendor management system with proper responsive design, accessibility considerations, and performance optimizations.

Key strengths include the intuitive tabbed interface, comprehensive data display, bulk operations, and real-time updates. Areas for potential enhancement include pagination for large datasets, additional keyboard navigation support, and performance optimizations for very large vendor lists.

The UI demonstrates excellent use of shadcn/ui components, proper semantic HTML, and thoughtful user experience design that balances functionality with usability.
