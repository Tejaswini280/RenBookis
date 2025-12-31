import { useEffect, useRef, RefObject } from 'react';

// Accessibility utility functions and hooks

export interface AriaProps {
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-expanded'?: boolean;
  'aria-selected'?: boolean;
  'aria-current'?: boolean | 'page' | 'step' | 'location' | 'date' | 'time';
  'aria-disabled'?: boolean;
  'aria-required'?: boolean;
  'aria-invalid'?: boolean;
  'aria-errormessage'?: string;
  role?: string;
  tabIndex?: number;
}

// Generate unique IDs for ARIA relationships
let idCounter = 0;
export const generateId = (prefix = 'id'): string => {
  return `${prefix}-${++idCounter}`;
};

// Focus management utilities
export const focusElement = (element: HTMLElement | null): void => {
  if (element) {
    element.focus();
    // Scroll into view if needed
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
};

export const trapFocus = (container: HTMLElement): (() => void) => {
  const focusableElements = container.querySelectorAll(
    'a[href], button, textarea, input[type="text"], input[type="radio"], input[type="checkbox"], select, [tabindex]:not([tabindex="-1"])'
  );

  const firstElement = focusableElements[0] as HTMLElement;
  const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

  const handleTabKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Tab') return;

    if (e.shiftKey) {
      if (document.activeElement === firstElement) {
        lastElement.focus();
        e.preventDefault();
      }
    } else {
      if (document.activeElement === lastElement) {
        firstElement.focus();
        e.preventDefault();
      }
    }
  };

  const handleEscapeKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      // Find and focus the trigger element or close button
      const trigger = document.querySelector('[aria-expanded="true"]') as HTMLElement;
      if (trigger) {
        trigger.focus();
        trigger.click(); // This will close the modal/dropdown
      }
    }
  };

  container.addEventListener('keydown', handleTabKey);
  container.addEventListener('keydown', handleEscapeKey);

  // Focus first element
  if (firstElement) {
    firstElement.focus();
  }

  // Return cleanup function
  return () => {
    container.removeEventListener('keydown', handleTabKey);
    container.removeEventListener('keydown', handleEscapeKey);
  };
};

// Skip link functionality
export const useSkipLinks = (): void => {
  useEffect(() => {
    const handleSkipLink = (e: KeyboardEvent): void => {
      if (e.key === 'Enter' && e.target instanceof HTMLAnchorElement && e.target.hash) {
        const target = document.querySelector(e.target.hash) as HTMLElement;
        if (target) {
          e.preventDefault();
          focusElement(target);
        }
      }
    };

    document.addEventListener('keydown', handleSkipLink);
    return () => document.removeEventListener('keydown', handleSkipLink);
  }, []);
};

// Keyboard navigation for custom components
export const useKeyboardNavigation = (
  items: any[],
  onSelect: (item: any, index: number) => void,
  loop = true
): {
  handleKeyDown: (e: React.KeyboardEvent) => void;
  focusedIndex: number;
  setFocusedIndex: (index: number) => void;
} => {
  const [focusedIndex, setFocusedIndex] = React.useState(-1);

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex(prev => {
          const next = prev + 1;
          return loop ? next % items.length : Math.min(next, items.length - 1);
        });
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex(prev => {
          const next = prev - 1;
          return loop ? (next + items.length) % items.length : Math.max(next, 0);
        });
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < items.length) {
          onSelect(items[focusedIndex], focusedIndex);
        }
        break;
      case 'Home':
        e.preventDefault();
        setFocusedIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setFocusedIndex(items.length - 1);
        break;
      case 'Escape':
        e.preventDefault();
        setFocusedIndex(-1);
        break;
    }
  };

  return { handleKeyDown, focusedIndex, setFocusedIndex };
};

// Screen reader announcements
export const announceToScreenReader = (message: string, priority: 'polite' | 'assertive' = 'polite'): void => {
  const announcement = document.createElement('div');
  announcement.setAttribute('aria-live', priority);
  announcement.setAttribute('aria-atomic', 'true');
  announcement.style.position = 'absolute';
  announcement.style.left = '-10000px';
  announcement.style.width = '1px';
  announcement.style.height = '1px';
  announcement.style.overflow = 'hidden';

  document.body.appendChild(announcement);
  announcement.textContent = message;

  // Remove after announcement
  setTimeout(() => {
    if (announcement.parentNode) {
      announcement.parentNode.removeChild(announcement);
    }
  }, 1000);
};

// Color contrast utilities
export const getContrastRatio = (color1: string, color2: string): number => {
  // Convert hex to RGB
  const getRGB = (color: string): [number, number, number] => {
    const hex = color.replace('#', '');
    return [
      parseInt(hex.substr(0, 2), 16),
      parseInt(hex.substr(2, 2), 16),
      parseInt(hex.substr(4, 2), 16)
    ];
  };

  const rgb1 = getRGB(color1);
  const rgb2 = getRGB(color2);

  // Calculate relative luminance
  const getLuminance = (rgb: [number, number, number]): number => {
    const [r, g, b] = rgb.map(c => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  const lum1 = getLuminance(rgb1);
  const lum2 = getLuminance(rgb2);

  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);

  return (lighter + 0.05) / (darker + 0.05);
};

export const hasGoodContrast = (foreground: string, background: string, level: 'AA' | 'AAA' = 'AA'): boolean => {
  const ratio = getContrastRatio(foreground, background);
  return level === 'AAA' ? ratio >= 7 : ratio >= 4.5;
};

// Form accessibility helpers
export const getFormFieldProps = (
  id: string,
  label: string,
  error?: string,
  required = false,
  describedBy?: string
): AriaProps & { id: string; 'aria-required': boolean; 'aria-invalid': boolean; 'aria-describedby'?: string } => {
  const errorId = error ? `${id}-error` : undefined;
  const describedByIds = [describedBy, errorId].filter(Boolean).join(' ');

  return {
    id,
    'aria-label': label,
    'aria-required': required,
    'aria-invalid': !!error,
    'aria-describedby': describedByIds || undefined,
  };
};

// Modal accessibility
export const useModalAccessibility = (
  isOpen: boolean,
  onClose: () => void,
  modalRef: RefObject<HTMLElement>
): void => {
  useEffect(() => {
    if (!isOpen) return;

    // Store the previously focused element
    const previouslyFocused = document.activeElement as HTMLElement;

    // Focus the modal
    if (modalRef.current) {
      focusElement(modalRef.current);
    }

    // Trap focus within modal
    const cleanup = modalRef.current ? trapFocus(modalRef.current) : () => {};

    // Handle escape key
    const handleEscape = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);

    // Prevent body scroll
    document.body.style.overflow = 'hidden';

    // Cleanup
    return () => {
      cleanup();
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';

      // Restore focus
      if (previouslyFocused) {
        focusElement(previouslyFocused);
      }
    };
  }, [isOpen, onClose, modalRef]);
};

// Table accessibility
export const getTableProps = (caption?: string): {
  'aria-label'?: string;
  'aria-describedby'?: string;
} => {
  return {
    'aria-label': caption || 'Data table',
  };
};

export const getTableHeaderProps = (sortable = false, sorted = false, direction?: 'asc' | 'desc'): AriaProps => {
  return {
    'aria-sort': sortable ? (sorted ? (direction === 'desc' ? 'descending' : 'ascending') : 'none') : undefined,
  };
};

export const getTableCellProps = (headerId?: string): AriaProps => {
  return {
    'aria-describedby': headerId,
  };
};

// Navigation accessibility
export const getNavigationProps = (label: string): AriaProps => {
  return {
    role: 'navigation',
    'aria-label': label,
  };
};

export const getBreadcrumbProps = (): AriaProps => {
  return {
    role: 'navigation',
    'aria-label': 'Breadcrumb navigation',
  };
};

export const getBreadcrumbItemProps = (isCurrent = false): AriaProps => {
  return {
    'aria-current': isCurrent ? 'page' : undefined,
  };
};

// Progress and loading states
export const getProgressProps = (value: number, max: number, label: string): AriaProps => {
  return {
    role: 'progressbar',
    'aria-valuenow': value,
    'aria-valuemin': 0,
    'aria-valuemax': max,
    'aria-label': label,
  };
};

export const getLoadingProps = (label = 'Loading content'): AriaProps => {
  return {
    'aria-live': 'polite',
    'aria-label': label,
    role: 'status',
  };
};

// Error announcements
export const announceError = (message: string): void => {
  announceToScreenReader(`Error: ${message}`, 'assertive');
};

export const announceSuccess = (message: string): void => {
  announceToScreenReader(`Success: ${message}`, 'polite');
};

// High contrast mode detection
export const useHighContrastMode = (): boolean => {
  const [isHighContrast, setIsHighContrast] = React.useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-contrast: high)');
    setIsHighContrast(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent): void => {
      setIsHighContrast(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return isHighContrast;
};

// Reduced motion preference
export const useReducedMotion = (): boolean => {
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent): void => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReducedMotion;
};

// Focus visible utility for custom focus indicators
export const useFocusVisible = (): { focusVisible: boolean; focusProps: any } => {
  const [focusVisible, setFocusVisible] = React.useState(false);

  const focusProps = {
    onFocus: (e: React.FocusEvent): void => {
      if (e.target.matches(':focus-visible')) {
        setFocusVisible(true);
      }
    },
    onBlur: (): void => {
      setFocusVisible(false);
    },
  };

  return { focusVisible, focusProps };
};

// Import React for hooks
import React from 'react';
