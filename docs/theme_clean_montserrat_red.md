# Clean Montserrat Red Theme Documentation

## Overview

The **Clean Montserrat Red** theme is a modern, professional theme designed for RenBooks that emphasizes clean typography, subtle accents, and excellent accessibility. This theme provides a fresh alternative to the default blue-themed interface while maintaining full compatibility and consistency.

## Theme Specifications

### Color Palette
- **Background**: Pure white (#FFFFFF)
- **Foreground/Text**: Pure black (#000000)
- **Primary Brand**: Red (#E11900)
  - Base: #E11900
  - Hover: #C91400 (darkened by ~10%)
  - Focus ring: rgba(225, 25, 0, 0.4) (40% alpha)
- **Accents**: Subtle grays using design tokens (no pure black borders)

### Typography
- **Font Family**: Montserrat (Google Fonts)
- **Fallbacks**: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Open Sans', 'Helvetica Neue', sans-serif
- **Weights**: 100-900 (full range available)

### Motion & Animations
- **Duration**: 180-220ms (0.18s-0.22s)
- **Easing**: cubic-bezier(0.2, 0, 0, 1) (ease-out)
- **Hover Effects**: translateY(-1px) + shadow elevation
- **Reduced Motion**: Respects `prefers-reduced-motion: reduce`

### Button Specifications

#### Single-Line Guarantee
Buttons are designed to never wrap text, ensuring consistent single-line layout:
- **Base Class**: `inline-flex items-center gap-2 whitespace-nowrap`
- **Min Height**: 40px (`min-h-[40px]`)
- **Padding**: 16px horizontal (`px-4`)
- **Icon Sizing**: Enforced `size-4` (16px)
- **Text Overflow**: `truncate` for long labels

#### Button Variants
```css
.btn--primary    /* Red background, white text */
.btn--ghost      /* Transparent with border, hover effects */
.btn--danger     /* Red danger variant */
```

## Implementation Details

### Theme Activation
The theme is activated via the `data-theme` attribute:
```html
<html data-theme="clean-montserrat-red">
```

### Dark Mode Support
The theme includes a dark variant that automatically activates with the `.dark` class:
```html
<html data-theme="clean-montserrat-red" class="dark">
```

### Design Tokens Integration
All theme values are defined as CSS custom properties in `src/styles/tokens.css`:

#### Color Tokens
```css
--bg-primary: #FFFFFF;           /* White background */
--bg-secondary: #F8F9FA;         /* Light gray backgrounds */
--fg-primary: #000000;           /* Black text */
--interactive-primary: #E11900;  /* Red brand color */
```

#### Typography Tokens
```css
--font-family-sans: 'Montserrat', -apple-system, ...;
```

#### Animation Tokens
```css
--button-transition: background-color 0.2s cubic-bezier(0.2, 0, 0, 1), ...;
```

## Usage Guide

### Theme Switching
Users can switch themes using the enhanced ThemeToggle component:
1. Click the palette icon in the UI
2. Select "Clean Red" from the dropdown
3. Toggle between light/dark variants

### Component Integration
Components automatically inherit theme styles when using design tokens:

```tsx
// ✅ Correct: Uses design tokens
<button className="btn--primary">Action</button>

// ❌ Avoid: Hard-coded colors
<button className="bg-red-600 text-white">Action</button>
```

### CSS Class Usage
```css
/* Theme-specific button styles */
[data-theme="clean-montserrat-red"] .btn--primary {
  background-color: var(--interactive-primary);
  color: #FFFFFF;
}

/* Hover effects with motion */
[data-theme="clean-montserrat-red"] .btn--primary:hover {
  background-color: var(--interactive-primary-hover);
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}
```

## Accessibility Features

### Contrast Compliance
- **AA Compliance**: Primary buttons meet WCAG AA contrast ratios
- **Focus Indicators**: Red focus rings with 2px width and proper offset
- **Reduced Motion**: Animation disabled when `prefers-reduced-motion: reduce`

### Keyboard Navigation
- Full keyboard accessibility for theme switching
- Proper ARIA labels and roles
- Focus management in dropdown menus

## Browser Support
- **Modern Browsers**: Full support for CSS custom properties
- **Fallbacks**: Graceful degradation for older browsers
- **Font Loading**: Preconnects for optimal Montserrat loading

## Performance Considerations

### Font Loading
- Preconnect headers for Google Fonts
- Font-display: swap for optimal loading
- Full font weight range for flexibility

### CSS Optimization
- CSS custom properties for runtime theme switching
- Minimal CSS bundle impact
- Efficient selector specificity

## Testing & Verification

### Visual Tests
- Button single-line guarantee across breakpoints (320px+)
- Theme consistency across components
- Dark/light mode parity

### Accessibility Tests
- Contrast ratio validation
- Focus indicator visibility
- Keyboard navigation testing

### Cross-browser Tests
- Theme switching functionality
- Font loading and fallbacks
- CSS custom property support

## Do's and Don'ts

### ✅ Do's
- Use design tokens for all theming
- Test buttons at minimum 320px width
- Respect reduced motion preferences
- Maintain consistent spacing and sizing

### ❌ Don'ts
- Hard-code colors in component styles
- Override theme tokens without documentation
- Create buttons that can wrap text
- Ignore accessibility contrast requirements

## Migration Guide

### From Default Theme
1. Update components to use design tokens
2. Test button layouts for single-line guarantee
3. Verify contrast ratios in red theme
4. Test focus indicators

### Component Updates Required
- Replace hardcoded Tailwind colors with design tokens
- Update button implementations to use semantic classes
- Verify icon sizing and spacing

## Future Enhancements

### Potential Additions
- Additional accent colors
- Extended typography scales
- Component-specific theme variants
- Theme customization options

### Maintenance
- Regular contrast ratio audits
- Performance monitoring for font loading
- Cross-browser compatibility testing

---

**Last Updated**: September 27, 2025
**Theme Version**: 1.0.0
**Compatibility**: RenBooks v2.x+
