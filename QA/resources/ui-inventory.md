# UI Inventory - Resources Page

## Page Structure Hierarchy

### Main Page (`/app/resources`)
- **Header Section**
  - Page Title: "Resource Allocation" (h1)
  - Subtitle: "Manage team capacity and project assignments" (p)
- **Stats Cards Grid** (3 cards in responsive grid)
  - Team Capacity Card
  - Overallocated Card
  - Available Time Card
- **Resource Allocation Matrix Card** (placeholder)

## Detailed UI Component Inventory

### Page Header Section
| Component | Type | Selector/ID | Purpose | Content | States | Interactions |
|-----------|------|-------------|---------|---------|--------|--------------|
| Page Title | `h1` | `.text-2xl.font-bold` | Main page heading | "Resource Allocation" | Static | None |
| Page Subtitle | `p` | `.text-gray-600.dark\\:text-gray-300` | Page description | "Manage team capacity and project assignments" | Static | None |

### Stats Cards Grid
| Component | Type | Selector/ID | Purpose | Layout | Content | States |
|-----------|------|-------------|---------|--------|---------|--------|
| Cards Container | `div` | `.grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3` | Responsive grid layout | 1 col mobile, 2 tablet, 3 desktop | 3 stat cards | Responsive |
| Team Capacity Card | `Card` | Card with Users icon | Resource utilization display | Full width in grid | Icon + title + value + description | Static |
| Overallocated Card | `Card` | Card with AlertTriangle icon | Overcapacity warning | Full width in grid | Icon + title + value + description | Static |
| Available Time Card | `Card` | Card with Calendar icon | Remaining capacity | Full width in grid | Icon + title + value + description | Static |

### Individual Card Breakdown

#### Team Capacity Card Structure
```
Card
├── CardHeader
│   ├── CardTitle
│   │   ├── Users icon (w-5 h-5)
│   │   └── "Team Capacity" text
│   └── CardDescription: "Current resource utilization"
└── CardContent
    ├── Value: "75%" (text-2xl font-bold text-blue-600)
    └── Subtext: "Average allocation" (text-sm text-gray-600)
```

#### Overallocated Card Structure
```
Card
├── CardHeader
│   ├── CardTitle
│   │   ├── AlertTriangle icon (w-5 h-5)
│   │   └── "Overallocated" text
│   └── CardDescription: "Resources exceeding capacity"
└── CardContent
    ├── Value: "3" (text-2xl font-bold text-red-600)
    └── Subtext: "Team members" (text-sm text-gray-600)
```

#### Available Time Card Structure
```
Card
├── CardHeader
│   ├── CardTitle
│   │   ├── Calendar icon (w-5 h-5)
│   │   └── "Available Time" text
│   └── CardDescription: "Remaining capacity this month"
└── CardContent
    ├── Value: "120h" (text-2xl font-bold text-green-600)
    └── Subtext: "Total available" (text-sm text-gray-600)
```

### Resource Allocation Matrix Card
| Component | Type | Selector/ID | Purpose | Content | States |
|-----------|------|-------------|---------|---------|--------|
| Matrix Card | `Card` | Card with matrix title | Future feature container | Placeholder content | Static placeholder |
| Placeholder Content | `div` | `.text-center.py-12` | Under development message | Icon + messages | Static |
| Placeholder Icon | `Users` | `.w-12.h-12.mx-auto.mb-4` | Visual indicator | Large users icon | Static |
| Main Message | `p` | - | Feature status | "Resource allocation matrix will be implemented here" | Static |
| Sub Message | `p` | `.text-sm.mt-2` | Development status | "This feature is under development" | Static |

## Form Inventory

### Current State: No Forms
- **Status**: No interactive forms implemented
- **Future Forms**: Resource allocation forms, filters, search
- **Validation**: None required (static content)

## Interactive Elements Inventory

### Current State: No Interactive Elements
| Element Type | Selector | Purpose | States | Interactions | Status |
|--------------|----------|---------|--------|--------------|--------|
| Buttons | None | - | - | - | Not implemented |
| Links | None | - | - | - | Not implemented |
| Inputs | None | - | - | - | Not implemented |
| Dropdowns | None | - | - | - | Not implemented |

### Planned Interactive Elements
1. **Filter Controls** (Future)
   - Date range picker
   - Team member selector
   - Project filter

2. **Action Buttons** (Future)
   - Add allocation
   - Edit allocation
   - Remove allocation
   - Bulk operations

3. **Resource Matrix** (Future)
   - Interactive grid
   - Drag & drop allocation
   - Hover tooltips

## Layout & Responsive Behavior

### Breakpoint Behavior
| Breakpoint | Grid Columns | Card Width | Layout |
|------------|--------------|------------|--------|
| Mobile (< 768px) | 1 column | Full width | Stacked vertical |
| Tablet (768px - 1024px) | 2 columns | Half width | 2x2 grid |
| Desktop (> 1024px) | 3 columns | Third width | 3x1 grid |

### Spacing & Typography
- **Container Spacing**: `space-y-6` (1.5rem vertical spacing)
- **Card Spacing**: `gap-6` (1.5rem gaps)
- **Title**: `text-2xl font-bold` (1.5rem, 700 weight)
- **Subtitle**: Standard paragraph text with gray colors
- **Card Values**: `text-2xl font-bold` with semantic colors
- **Descriptions**: `text-sm` with muted colors

## Color & Theme Usage

### Semantic Colors
| Element | Light Mode | Dark Mode | Purpose |
|---------|------------|-----------|---------|
| Page Title | `text-gray-900` | `text-gray-100` | High contrast headings |
| Subtitle | `text-gray-600` | `text-gray-300` | Secondary text |
| Card Descriptions | `text-gray-600` | `text-gray-300` | Muted descriptions |
| Team Capacity | `text-blue-600` | `text-blue-600` | Neutral/positive indicator |
| Overallocated | `text-red-600` | `text-red-600` | Warning/error indicator |
| Available Time | `text-green-600` | `text-green-600` | Success/positive indicator |

### Card Styling
- **Background**: Default card background (white/light gray)
- **Border**: Subtle border with shadow
- **Padding**: Consistent internal spacing
- **Icons**: 20x20px with margin-right spacing

## Accessibility Features

### Current Implementation
- **Semantic HTML**: Proper heading hierarchy (h1)
- **Color Meaning**: Color used semantically (red=warning, green=good, blue=neutral)
- **Text Contrast**: High contrast ratios for readability
- **Icon Context**: Icons accompanied by descriptive text

### Missing Accessibility Features
- **ARIA Labels**: No ARIA labels (not needed for current static content)
- **Keyboard Navigation**: No interactive elements to navigate
- **Focus Management**: No focusable elements
- **Screen Reader**: Basic semantic structure adequate

## Loading & Error States

### Current State
- **Loading**: No loading states (instant render)
- **Error**: No error handling (static content)
- **Empty**: Placeholder content serves as "empty" state

### Future State Requirements
- **Loading**: Skeleton loaders for stats cards
- **Error**: Error boundaries and retry mechanisms
- **Empty**: Proper empty states for data absence

## Performance Considerations

### Rendering Performance
- **Static Content**: Fast initial render
- **Bundle Size**: Minimal impact
- **Memory Usage**: Low (no state, no effects)
- **Re-renders**: None (static component)

### Future Performance Considerations
- **Data Fetching**: API calls for real data
- **Large Datasets**: Pagination/virtualization for matrix
- **Real-time Updates**: WebSocket connections for live data
- **Caching**: React Query caching for data

## Browser Compatibility

### Supported Features
- **CSS Grid**: Modern grid layout (md:grid-cols-2, lg:grid-cols-3)
- **Flexbox**: Flex utilities (justify-between, items-center)
- **CSS Custom Properties**: Tailwind dark mode
- **Modern Selectors**: Complex class combinations

### Fallback Requirements
- **Grid Fallback**: Flexbox fallback for older browsers
- **Dark Mode**: JavaScript-based dark mode toggle
- **Responsive**: Mobile-first responsive design

## Testing Selectors

### Component Testing
```typescript
// Page-level selectors
const pageTitle = screen.getByRole('heading', { level: 1, name: /resource allocation/i });
const pageSubtitle = screen.getByText(/manage team capacity/i);

// Card selectors
const teamCapacityCard = screen.getByText('Team Capacity').closest('[role="article"]');
const overallocatedCard = screen.getByText('Overallocated').closest('[role="article"]');
const availableTimeCard = screen.getByText('Available Time').closest('[role="article"]');

// Placeholder content
const placeholderMessage = screen.getByText(/resource allocation matrix will be implemented/i);
```

### E2E Testing
```typescript
// Navigation
await page.goto('/app/resources');
await expect(page.locator('h1')).toContainText('Resource Allocation');

// Visual verification
await expect(page.locator('.grid')).toBeVisible();
await expect(page.locator('[data-testid="team-capacity-card"]')).toBeVisible();
```

## Conclusion

The Resources page UI inventory reveals a well-structured but basic implementation focused on displaying key resource metrics through stat cards. The page follows good design patterns with responsive grid layouts, semantic colors, and proper accessibility foundations. However, it currently serves as a placeholder with static mock data, requiring significant development to implement the core resource allocation matrix functionality and interactive features.
