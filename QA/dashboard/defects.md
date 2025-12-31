# Dashboard Defects Log

## Overview
**Audit Date**: October 2, 2025
**Tester**: Senior Full-Stack QE
**Environment**: Development (localhost:5173 frontend, localhost:4000 backend)
**Database**: PostgreSQL with seeded test data

## Defect Classification

### Severity Levels
- **Critical (P0)**: Blocks core functionality, data loss, security issues
- **High (P1)**: Major functionality broken, poor UX, performance issues
- **Medium (P2)**: Minor functionality issues, UI inconsistencies
- **Low (P3)**: Cosmetic issues, edge cases, improvements

### Status Codes
- **Open**: Newly discovered, needs triage
- **In Progress**: Being worked on
- **Fixed**: Resolved and tested
- **Closed**: Verified in production
- **Won't Fix**: Accepted limitation

---

## Critical Defects (P0)

### DEF-DASH-001: Database Seeding Button Visible in Production
**Severity**: Critical (P0)
**Status**: Open
**Area**: Development Tools / Security
**Title**: Development-only database seeding functionality exposed in production

**Description**:
The "Seed Database" button is conditionally rendered based on `config.isDevelopment`, but this client-side check can be bypassed. If a production user has access to browser dev tools, they could potentially manipulate the DOM to show and use this button.

**Steps to Reproduce**:
1. Open dashboard in production environment
2. Open browser dev tools
3. Run: `document.querySelector('[data-testid="seed-db-btn"]')?.style.display = 'block'`
4. Button becomes visible and functional

**Expected Behavior**:
- Database seeding functionality should only be available server-side in development
- No client-side development tools should be exposed in production

**Actual Behavior**:
- Client-side conditional rendering based on environment variable
- Button is hidden but DOM element still exists

**Root Cause**:
```typescript
// Dashboard.tsx:271
{config.isDevelopment && (
  <Button onClick={handleSeedDatabase} ...>
    Seed Database
  </Button>
)}
```

**Impact**: Security risk - unauthorized database manipulation in production

**Fix Recommendation**:
1. Remove client-side seeding functionality entirely
2. Move seeding to server-side admin endpoints only
3. Use proper environment detection server-side

---

### DEF-DASH-002: Chart Palette Switcher Persists Incorrectly
**Severity**: Critical (P0)
**Status**: Open
**Area**: UI State Management
**Title**: Chart color palette changes don't persist across page refreshes

**Description**:
When users change the chart color palette using the development palette switcher, the selection is lost on page refresh. This creates inconsistent user experience and confusion.

**Steps to Reproduce**:
1. Open dashboard in development
2. Click different color palette buttons
3. Observe charts change colors
4. Refresh the page
5. Charts revert to default palette

**Expected Behavior**:
- User color preferences should persist in localStorage
- Palette selection should be remembered across sessions

**Actual Behavior**:
- Palette state is lost on refresh
- No persistence mechanism implemented

**Root Cause**:
```typescript
// Dashboard.tsx:39
const [paletteIndex, setPaletteIndex] = React.useState<number>(0);
```
No persistence logic implemented.

**Impact**: Poor UX for users who prefer different color schemes

**Fix Recommendation**:
```typescript
const [paletteIndex, setPaletteIndex] = React.useState<number>(() => {
  const saved = localStorage.getItem('dashboard-palette-index');
  return saved ? parseInt(saved, 10) : 0;
});

const handlePaletteChange = (index: number) => {
  setPaletteIndex(index);
  localStorage.setItem('dashboard-palette-index', index.toString());
};
```

---

## High Severity Defects (P1)

### DEF-DASH-003: Missing Loading States for Chart Data
**Severity**: High (P1)
**Status**: Open
**Area**: Performance / UX
**Title**: Charts display empty/placeholder states during data loading

**Description**:
When dashboard loads, charts show empty states (e.g., "No employees data available") briefly before data loads, creating a jarring experience. Users see error-like messages during normal loading.

**Steps to Reproduce**:
1. Open dashboard with slow network or cold cache
2. Observe charts during loading phase
3. See "No data available" messages flash before real data appears

**Expected Behavior**:
- Loading spinners or skeleton states in charts during data fetch
- No misleading "no data" messages during loading

**Actual Behavior**:
- Empty state messages appear during loading
- No loading indicators in individual charts

**Root Cause**:
```typescript
// ExpenseChartLazy.tsx - has loading fallback
// But individual charts don't have loading states
{employees.length === 0 ? (
  <div>No employees data available</div>
) : (
  <Pie data={departmentData} />
)}
```

**Impact**: Confusing UX - users think there's no data when it's just loading

**Fix Recommendation**:
1. Add loading state checks to all charts
2. Show skeleton loaders or spinners during data fetch
3. Differentiate between "no data" and "loading" states

---

### DEF-DASH-004: Time Range Filter Doesn't Update URL
**Severity**: High (P1)
**Status**: Open
**Area**: Navigation / State Management
**Title**: Time range selection doesn't update browser URL or support deep linking

**Description**:
When users change time range filters, the selection is not reflected in the URL. This prevents bookmarking filtered views and breaks browser back/forward navigation.

**Steps to Reproduce**:
1. Change time range to "Last 90 days"
2. Copy URL and open in new tab
3. New tab shows default "Last 6 months" range

**Expected Behavior**:
- URL should include time range parameter: `/app/dashboard?timeRange=90d`
- Deep linking should work
- Browser back/forward should preserve filters

**Actual Behavior**:
- Time range is stored only in component state
- URL remains unchanged
- No deep linking support

**Root Cause**:
No URL state synchronization implemented.

**Impact**: Poor navigation UX, cannot share filtered dashboard views

**Fix Recommendation**:
```typescript
// Use React Router search params
const [searchParams, setSearchParams] = useSearchParams();
const timeRange = searchParams.get('timeRange') || '6m';

// Update URL when filter changes
const handleTimeRangeChange = (range: string) => {
  setTimeRange(range);
  setSearchParams({ timeRange: range });
};
```

---

### DEF-DASH-005: Keyboard Navigation Issues with Chart Palette
**Severity**: High (P1)
**Status**: Open
**Area**: Accessibility
**Title**: Chart palette switcher buttons are not keyboard accessible

**Description**:
The color palette buttons for chart theming cannot be accessed or operated using keyboard navigation, violating WCAG accessibility standards.

**Steps to Reproduce**:
1. Tab through dashboard using keyboard
2. Observe that palette buttons are skipped
3. Cannot change chart colors without mouse

**Expected Behavior**:
- All interactive elements keyboard accessible
- Tab order logical and complete
- Enter/Space keys activate buttons

**Actual Behavior**:
- Palette buttons not in tab order
- Cannot keyboard navigate to color switcher

**Root Cause**:
```html
<button onClick={() => setPaletteIndex(idx)} ... />
```
Buttons are not properly focusable or in tab order.

**Impact**: Accessibility violation - keyboard users cannot use color theming feature

**Fix Recommendation**:
```typescript
<button
  onClick={() => setPaletteIndex(idx)}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setPaletteIndex(idx);
    }
  }}
  tabIndex={0}
  role="button"
  aria-label={`Select color palette ${idx + 1}`}
  ...
>
```

---

## Medium Severity Defects (P2)

### DEF-DASH-006: Chart Responsiveness Issues
**Severity**: Medium (P2)
**Status**: Open
**Area**: Responsive Design
**Title**: Charts don't adapt properly to small screen sizes

**Description**:
On mobile devices, charts may overflow containers or become unreadable due to fixed dimensions and lack of responsive scaling.

**Steps to Reproduce**:
1. Open dashboard on mobile device or resize to < 640px
2. Observe chart rendering in narrow viewport
3. Charts may be cut off or too small to read

**Expected Behavior**:
- Charts scale appropriately for screen size
- Text remains readable
- Touch interactions work on mobile

**Actual Behavior**:
- Fixed height (h-80) may not adapt to screen
- Chart.js may not handle small containers well

**Root Cause**:
```typescript
<div className="h-80 chart-container">
  <Line data={monthlyTrendData} options={lineChartOptions} />
</div>
```

**Impact**: Poor mobile experience for chart-heavy dashboard

**Fix Recommendation**:
```typescript
<div className="h-64 sm:h-80 chart-container">
  <Line
    data={monthlyTrendData}
    options={{
      ...lineChartOptions,
      responsive: true,
      maintainAspectRatio: false,
    }}
  />
</div>
```

---

### DEF-DASH-007: Memory Leak in Chart Components
**Severity**: Medium (P2)
**Status**: Open
**Area**: Performance
**Title**: Chart components may not properly clean up event listeners

**Description**:
Chart.js components may accumulate event listeners and memory over time, especially with frequent re-renders or chart updates.

**Steps to Reproduce**:
1. Navigate to dashboard repeatedly
2. Change time ranges frequently
3. Monitor memory usage in dev tools
4. Memory may grow over time

**Expected Behavior**:
- Proper cleanup of Chart.js instances
- No memory leaks on component unmount
- Stable memory usage

**Actual Behavior**:
- Potential memory accumulation
- No explicit cleanup in chart components

**Root Cause**:
Chart.js instances may not be properly destroyed.

**Impact**: Performance degradation over time, especially on low-end devices

**Fix Recommendation**:
```typescript
useEffect(() => {
  const chart = new Chart(ctx, config);
  return () => {
    chart.destroy(); // Cleanup on unmount
  };
}, [data]);
```

---

### DEF-DASH-008: Inconsistent Error Handling
**Severity**: Medium (P2)
**Status**: Open
**Area**: Error Handling
**Title**: Different error states show inconsistent messaging and recovery options

**Description**:
When API calls fail, different parts of the dashboard show different error messages and recovery options, creating inconsistent user experience.

**Steps to Reproduce**:
1. Simulate API failures for different endpoints
2. Observe error messages and available actions
3. Note inconsistency in error UX

**Expected Behavior**:
- Consistent error messaging across all components
- Standardized retry/error recovery patterns
- Clear user guidance for different error types

**Actual Behavior**:
- Mixed error handling approaches
- Some show toast notifications, others show inline messages
- Inconsistent retry button placement

**Impact**: Confusing error experience for users

**Fix Recommendation**:
Create standardized error boundary and error handling components.

---

## Low Severity Defects (P3)

### DEF-DASH-009: Chart Palette Limited Options
**Severity**: Low (P3)
**Status**: Open
**Area**: UX / Features
**Title**: Limited color palette options for chart theming

**Description**:
Only 5 predefined color palettes available, may not suit all user preferences or accessibility needs.

**Steps to Reproduce**:
1. Click through all 5 palette options
2. Note limited variety
3. Some combinations may not be accessible

**Expected Behavior**:
- More color palette options
- Custom color picker for advanced users
- Accessibility-compliant color combinations

**Actual Behavior**:
- Only 5 hardcoded palettes
- No customization options

**Impact**: Minor UX limitation, some users may want more options

**Fix Recommendation**:
Expand palette array and consider custom color picker.

---

### DEF-DASH-010: Stats Card Trend Calculation Edge Cases
**Severity**: Low (P3)
**Status**: Open
**Area**: Data Display
**Title**: Trend percentages may show confusing values for small datasets

**Description**:
With small datasets or recent data, trend calculations may show extreme percentages that are not meaningful.

**Steps to Reproduce**:
1. View dashboard with minimal data
2. Observe trend percentages
3. May show unrealistic percentage changes

**Expected Behavior**:
- Meaningful trend indicators
- Handle edge cases gracefully
- Show "N/A" or "New" for insufficient data

**Actual Behavior**:
- Always shows percentage even with minimal data
- May confuse users with extreme values

**Impact**: Minor confusion with trend indicators

**Fix Recommendation**:
Add data validation for trend calculations.

---

## Summary

### Defect Distribution
- **Critical (P0)**: 2 defects - Security and state management issues
- **High (P1)**: 3 defects - UX, accessibility, and navigation problems
- **Medium (P2)**: 3 defects - Performance and consistency issues
- **Low (P3)**: 2 defects - Minor enhancements

### Total: 10 defects identified

### Priority Action Items
1. **Immediate (This Sprint)**: Fix P0 security issue with database seeding
2. **Short-term (Next Sprint)**: Address P1 accessibility and UX issues
3. **Medium-term (Next Month)**: Performance and consistency improvements
4. **Future**: Minor enhancements and edge cases

### Testing Recommendations
- All fixes should include unit tests
- Accessibility fixes need manual testing with screen readers
- Performance fixes need memory profiling
- Security fixes need penetration testing

### Risk Assessment
- **P0 defects**: High risk to production deployment
- **P1 defects**: Impact user experience significantly
- **P2 defects**: Performance and maintainability concerns
- **P3 defects**: Minor but should be addressed for polish

---

*Next Steps*: Prioritize fixes based on severity and user impact, create focused PRs for each defect category.
