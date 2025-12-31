# RedAIssa Theme Guide

## Overview

The RedAIssa theme is a strict 3-color design system that uses only White, Black, and Red throughout the UI. This guide provides information on how to use the theme, its design tokens, and best practices for implementation.

## Core Colors

The RedAIssa theme uses only three core colors:

- **White**: `#FFFFFF`
- **Black**: `#000000`
- **Red**: `#E50914`

All other colors in the UI are derived from these three colors using opacity/alpha variations.

## Design Tokens

### Core Tokens

```css
--rs-color-white: #FFFFFF;
--rs-color-black: #000000;
--rs-color-red: #E50914;
```

### Light Mode

```css
--rs-bg: var(--rs-color-white);
--rs-surface: rgba(0, 0, 0, 0.02);
--rs-text: var(--rs-color-black);
--rs-primary: var(--rs-color-red);
--rs-border: rgba(0, 0, 0, 0.12);
--rs-focus: rgba(229, 9, 20, 0.40);
--rs-hover: rgba(0, 0, 0, 0.04);
--rs-disabled-text: rgba(0, 0, 0, 0.38);
--rs-disabled-bg: rgba(0, 0, 0, 0.12);
```

### Dark Mode

```css
--rs-bg: var(--rs-color-black);
--rs-surface: rgba(255, 255, 255, 0.06);
--rs-text: var(--rs-color-white);
--rs-primary: var(--rs-color-red);
--rs-border: rgba(255, 255, 255, 0.16);
--rs-focus: rgba(229, 9, 20, 0.50);
--rs-hover: rgba(255, 255, 255, 0.08);
--rs-disabled-text: rgba(255, 255, 255, 0.38);
--rs-disabled-bg: rgba(255, 255, 255, 0.12);
```

### Typography

The RedAIssa theme uses the SF Pro font family with robust system fallbacks:

```css
--font-family-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", sans-serif;
```

## Usage

### Applying the Theme

The RedAIssa theme is applied using the `data-theme="RedAIssa"` attribute on the root element. The theme can be toggled between light and dark modes using the `dark` class.

```html
<!-- Light mode -->
<html data-theme="RedAIssa">
  <!-- content -->
</html>

<!-- Dark mode -->
<html data-theme="RedAIssa" class="dark">
  <!-- content -->
</html>
```

### Using Theme Tokens

Always use the theme tokens instead of hard-coded colors:

```css
/* DO */
.my-element {
  color: var(--rs-text);
  background-color: var(--rs-bg);
  border: 1px solid var(--rs-border);
}

/* DON'T */
.my-element {
  color: #000000;
  background-color: #FFFFFF;
  border: 1px solid #CCCCCC;
}
```

### Component Examples

#### Buttons

```css
.button-primary {
  background-color: var(--rs-primary);
  color: var(--rs-color-white);
  border: none;
}

.button-secondary {
  background-color: var(--rs-surface);
  color: var(--rs-text);
  border: 1px solid var(--rs-border);
}

.button-ghost {
  background-color: transparent;
  color: var(--rs-text);
  border: 1px solid var(--rs-border);
}
```

#### Cards

```css
.card {
  background-color: var(--rs-bg);
  border: 1px solid var(--rs-border);
  color: var(--rs-text);
}
```

#### Interactive States

```css
.element {
  background-color: var(--rs-surface);
}

.element:hover {
  background-color: var(--rs-hover);
}

.element:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--rs-focus);
}

.element:disabled {
  color: var(--rs-disabled-text);
  background-color: var(--rs-disabled-bg);
}
```

## Do's and Don'ts

### Do's

- ✅ Use the provided design tokens for all colors
- ✅ Use opacity/alpha variations for different states
- ✅ Use the SF Pro font family for typography
- ✅ Run the color-lint script to verify compliance
- ✅ Use semantic tokens like `--rs-primary` instead of direct color references

### Don'ts

- ❌ Use additional colors (especially blue, green, yellow)
- ❌ Use hard-coded hex values
- ❌ Create new color variations with different hues
- ❌ Use the default theme's color tokens in RedAIssa components

## Adding New Components

When adding new components to the RedAIssa theme:

1. Use the RedAIssa design tokens for all colors
2. Use opacity/alpha variations for different states
3. Use the SF Pro font family for typography
4. Run the color-lint script to verify compliance
5. Test in both light and dark modes

## Verifying Compliance

Use the color-lint script to verify that your components comply with the RedAIssa theme's 3-color rule:

```bash
npm run lint:colors
```

## Charts Exception

Charts are exempt from the 3-color rule and may continue to use their existing multi-color palettes. However, chart labels, axes, and legends should use the RedAIssa theme tokens for typography and colors.

## Accessibility

The RedAIssa theme is designed to meet WCAG AA contrast requirements. When using opacity variations, ensure that text remains readable against its background.

## Theme Switching

The theme can be switched using the `ThemeProvider` component:

```jsx
import { useTheme } from './components/ui/ThemeProvider';

function MyComponent() {
  const { setTheme } = useTheme();
  
  return (
    <button onClick={() => setTheme('RedAIssa')}>
      Switch to RedAIssa
    </button>
  );
}
```

## Conclusion

The RedAIssa theme provides a clean, focused design using only White, Black, and Red. By following this guide, you can ensure that your components are consistent with the theme's design principles and constraints.
