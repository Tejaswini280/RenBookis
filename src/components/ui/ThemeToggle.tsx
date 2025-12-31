import React, { useState, useEffect } from 'react';
import { Sun, Moon, Palette, ChevronDown } from 'lucide-react';
import { useTheme, Theme, ThemeVariant } from './ThemeProvider';

interface ThemeToggleProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className = '',
  size = 'md'
}) => {
  const { theme, variant, setTheme, toggleVariant } = useTheme();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Handle responsive sizing
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    // Set initial value
    checkMobile();

    // Add resize listener
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Only close if the click is outside the ThemeToggle component
      if (!(event.target as Element)?.closest('[data-theme-toggle]')) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isDropdownOpen]);

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);
    setIsDropdownOpen(false);
  };

  // Responsive sizing: smaller on mobile, larger on desktop
  const effectiveSize = isMobile ? 'sm' : size;

  const themeOptions: { value: Theme; label: string; description: string }[] = [
    { value: 'default', label: 'Default', description: 'Inter font, blue accents' },
    { value: 'RedAIssa', label: 'RedAIssa', description: 'SF Pro font, red accents' }
  ];

  const currentThemeOption = themeOptions.find(option => option.value === theme);

  return (
    <div className={`relative ${className}`} data-theme-toggle>
      {/* Main button - Theme selector */}
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className={`
          inline-flex items-center gap-2 px-3 py-2 rounded-lg
          border border-gray-300 dark:border-slate-600
          bg-white dark:bg-slate-800
          hover:bg-gray-50 dark:hover:bg-slate-700
          focus:outline-none focus:ring-2 focus:ring-offset-2
          dark:focus:ring-offset-slate-900
          data-theme="RedAIssa":focus:ring-[#E50914]
          transition-all duration-200
          text-sm font-medium
          ${isMobile ? 'theme-toggle-mobile' : ''}
        `}
        aria-label="Select theme"
        aria-expanded={isDropdownOpen}
        aria-haspopup="listbox"
      >
        <Palette className="w-4 h-4" />
        <span className="hidden sm:inline">{currentThemeOption?.label}</span>
        <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown menu */}
      {isDropdownOpen && (
        <div
          className="
            absolute top-full mt-1 right-0 z-50
            w-64 bg-white dark:bg-slate-800
            border border-gray-200 dark:border-slate-600
            rounded-lg shadow-lg
            py-1
          "
          onClick={(e) => e.stopPropagation()}
        >
          {themeOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => handleThemeChange(option.value)}
              className={`
                w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-slate-700
                transition-colors duration-150
                ${theme === option.value 
                  ? theme === 'RedAIssa' 
                    ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300' 
                    : 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' 
                  : ''}
              `}
              role="option"
              aria-selected={theme === option.value}
            >
              <div className="font-medium text-sm">{option.label}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{option.description}</div>
            </button>
          ))}

          {/* Divider */}
          <div className="border-t border-gray-200 dark:border-slate-600 my-1"></div>

          {/* Light/Dark toggle */}
          <button
            onClick={() => {
              toggleVariant();
              setIsDropdownOpen(false);
            }}
            className="
              w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-slate-700
              transition-colors duration-150 flex items-center gap-3
            "
            aria-label={`Switch to ${variant === 'light' ? 'dark' : 'light'} mode`}
          >
            {variant === 'light' ? (
              <>
                <Moon className="w-4 h-4" />
                <span className="text-sm font-medium">Dark Mode</span>
              </>
            ) : (
              <>
                <Sun className="w-4 h-4" />
                <span className="text-sm font-medium">Light Mode</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
