import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Theme = 'default' | 'RedAIssa';
export type ThemeVariant = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  variant: ThemeVariant;
  setTheme: (theme: Theme) => void;
  setVariant: (variant: ThemeVariant) => void;
  toggleVariant: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>('default');
  const [variant, setVariantState] = useState<ThemeVariant>('light');

  // Initialize theme and variant from localStorage or system preferences
  useEffect(() => {
    const savedTheme = localStorage.getItem('renbooks_theme') as Theme;
    const savedVariant = localStorage.getItem('renbooks_variant') as ThemeVariant;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    // Set theme - default to 'default' if not saved
    const initialTheme = savedTheme && ['default', 'RedAIssa'].includes(savedTheme)
      ? savedTheme
      : 'default';
    setThemeState(initialTheme);

    // Set variant - default to system preference if not saved
    const initialVariant = savedVariant && ['light', 'dark'].includes(savedVariant)
      ? savedVariant
      : (prefersDark ? 'dark' : 'light');
    setVariantState(initialVariant);
  }, []);

  // Apply theme and variant to document when they change
  useEffect(() => {
    const root = document.documentElement;

    // Remove all existing theme attributes and classes
    root.removeAttribute('data-theme');
    root.classList.remove('dark');

    // Apply theme
    if (theme !== 'default') {
      root.setAttribute('data-theme', theme);
    }

    // Apply variant
    if (variant === 'dark') {
      root.classList.add('dark');
    }

    // Save to localStorage
    localStorage.setItem('renbooks_theme', theme);
    localStorage.setItem('renbooks_variant', variant);
  }, [theme, variant]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
  };

  const setVariant = (newVariant: ThemeVariant) => {
    setVariantState(newVariant);
  };

  const toggleVariant = () => {
    setVariantState(current => current === 'light' ? 'dark' : 'light');
  };

  const value: ThemeContextType = {
    theme,
    variant,
    setTheme,
    setVariant,
    toggleVariant,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
