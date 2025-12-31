import React, { forwardRef } from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

// Simple className utility function
function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    className,
    variant = 'primary',
    size = 'md',
    isLoading = false,
    loadingText,
    leftIcon,
    rightIcon,
    children,
    disabled,
    type,
    ...props
  }, ref) => {
    const isDisabled = disabled || isLoading;

    // Base classes using design tokens
    const baseClasses = "btn-base inline-flex items-center justify-center font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-slate-900 [data-theme='RedAIssa']:focus:ring-[#E50914] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap flex-shrink-0 flex-nowrap";

    // Size classes using design tokens
    const sizeClasses = {
      sm: "btn-sm",
      md: "", // Default size uses base token values
      lg: "btn-lg"
    };

    // Variant classes - using semantic class names that map to CSS custom properties
    const variantClasses = {
      primary: "btn--primary",
      secondary: "btn--secondary",
      danger: "btn--danger",
      ghost: "btn--ghost"
    };

    return (
      <button
        ref={ref}
        className={cn(
          baseClasses,
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        disabled={isDisabled}
        aria-disabled={isDisabled}
        aria-busy={isLoading}
        // Default to non-submit to prevent accidental form submits causing jumps
        type={type ?? 'button'}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 flex-shrink-0"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}

        {!isLoading && leftIcon && (
          <span className="mr-2 flex-shrink-0 flex items-center justify-center" aria-hidden="true">
            {leftIcon}
          </span>
        )}

        <span className="inline-flex items-center gap-2 truncate flex-nowrap">
          {isLoading && loadingText ? loadingText : children}
        </span>

        {!isLoading && rightIcon && (
          <span className="ml-2 flex-shrink-0 flex items-center justify-center" aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';