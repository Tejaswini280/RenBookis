# RenBooks Storybook

A comprehensive Storybook setup for documenting and testing the RenBooks UI components.

## Overview

This Storybook instance provides:

- **Interactive Component Documentation**: Live examples of all UI components
- **Design System Showcase**: Consistent styling and behavior patterns
- **Development Playground**: Test components in isolation
- **Accessibility Testing**: Built-in a11y checks and guidelines
- **Responsive Design Testing**: Multiple viewport sizes and themes
- **Performance Monitoring**: Component render time tracking

## Available Components

### Core UI Components
- **Card**: Versatile content containers with headers, content, and footers
- **Button**: Multiple variants, sizes, and states (primary, secondary, danger, ghost)
- **Input**: Text inputs with icons, validation states, and error handling
- **Table**: Data tables with sorting, selection, and responsive design
- **Badge**: Status indicators and labels
- **Avatar**: User profile pictures with fallbacks
- **Dialog/Modal**: Overlay dialogs and modals
- **Select**: Dropdown selections
- **Checkbox**: Form checkboxes
- **Progress**: Progress bars and indicators

### Form Components
- **Label**: Form field labels
- **Textarea**: Multi-line text inputs
- **RadioGroup**: Radio button groups
- **Switch**: Toggle switches
- **DatePicker**: Date selection components

### Layout Components
- **Sidebar**: Navigation sidebars
- **Header**: Application headers
- **Tabs**: Tabbed interfaces
- **Accordion**: Collapsible content sections
- **Breadcrumb**: Navigation breadcrumbs

### Advanced Components
- **DataVisualization**: Charts and graphs
- **VirtualizedList**: Performance-optimized lists
- **ResponsiveTable**: Mobile-responsive data tables
- **AdvancedFilters**: Complex filtering interfaces
- **BulkActions**: Batch operation interfaces

## Getting Started

### Development Mode
```bash
npm run storybook
```
Opens Storybook at `http://localhost:6006`

### Build for Production
```bash
npm run storybook:build
npm run storybook:serve
```

### Key Features

#### 🔧 Interactive Controls
- **Props Panel**: Modify component props in real-time
- **Actions Panel**: View component events and callbacks
- **Docs Panel**: Auto-generated documentation

#### 🎨 Design System
- **Consistent Theming**: Light/dark mode support
- **Responsive Design**: Mobile, tablet, desktop viewports
- **Color Palette**: Brand colors and semantic colors

#### ♿ Accessibility
- **A11y Checks**: Automated accessibility testing
- **Keyboard Navigation**: Full keyboard support
- **Screen Reader**: ARIA compliance verification

#### 📱 Responsive Testing
- **Device Emulation**: iPhone, iPad, Android devices
- **Viewport Controls**: Custom screen sizes
- **Orientation**: Portrait and landscape modes

#### ⚡ Performance
- **Component Profiling**: Render time monitoring
- **Bundle Analysis**: Import size tracking
- **Memory Usage**: Component lifecycle monitoring

## Component Development Guidelines

### Story Structure
```tsx
import type { Meta, StoryObj } from '@storybook/react';
import { ComponentName } from './ComponentName';

const meta: Meta<typeof ComponentName> = {
  title: 'Category/ComponentName',
  component: ComponentName,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Component description'
      }
    }
  },
  tags: ['autodocs'],
  argTypes: {
    // Define controllable props
  }
};

export default meta;
type Story = StoryObj<typeof ComponentName>;

export const Default: Story = {
  args: {
    // Default props
  }
};

export const Variants: Story = {
  render: () => (
    // Multiple variants in one story
  )
};
```

### Best Practices

#### 1. Comprehensive Examples
- Show all component variants
- Include common use cases
- Demonstrate edge cases

#### 2. Interactive Stories
- Use Storybook controls for dynamic props
- Include action handlers
- Show state changes

#### 3. Documentation
- Write clear component descriptions
- Document all props and their types
- Include usage examples

#### 4. Accessibility
- Test with screen readers
- Ensure keyboard navigation
- Follow ARIA guidelines

#### 5. Responsive Design
- Test on multiple screen sizes
- Show mobile adaptations
- Include touch interactions

## Testing Integration

### Visual Regression
```bash
npm run test:e2e -- --grep="visual"
```

### Component Testing
```bash
npm run test -- --grep="stories"
```

### Accessibility Testing
```bash
npm run test:e2e -- --grep="a11y"
```

## Performance Monitoring

### Component Profiling
- Automatic render time tracking
- Memory usage monitoring
- Bundle size analysis

### Optimization Tips
- Use `React.memo` for stable components
- Implement proper dependency arrays
- Optimize re-renders with `useCallback` and `useMemo`

## Deployment

### CI/CD Integration
- Automatic Storybook builds
- Visual regression testing
- Accessibility audits

### Static Hosting
- GitHub Pages deployment
- Netlify integration
- Vercel deployment

## Contributing

### Adding New Components
1. Create component in `src/components/ui/`
2. Add Storybook story in `src/components/ui/ComponentName.stories.tsx`
3. Update component documentation
4. Test across all viewports and themes
5. Add to component index

### Component Checklist
- [ ] TypeScript types defined
- [ ] Props documented
- [ ] Stories created
- [ ] Accessibility tested
- [ ] Responsive design verified
- [ ] Dark mode support
- [ ] Performance optimized

## Troubleshooting

### Common Issues

#### Story Not Loading
- Check import paths
- Verify component exports
- Check for TypeScript errors

#### Controls Not Working
- Ensure proper `argTypes` definition
- Check prop types
- Verify control mappings

#### Theming Issues
- Confirm theme provider setup
- Check CSS variable definitions
- Verify class name consistency

#### Performance Issues
- Use React DevTools Profiler
- Check for unnecessary re-renders
- Optimize component dependencies

## Resources

- [Storybook Documentation](https://storybook.js.org/docs)
- [React Component Patterns](https://www.patterns.dev)
- [Accessibility Guidelines](https://www.w3.org/WAI/ARIA/apg/)
- [Design System Best Practices](https://www.designsystems.com/)
