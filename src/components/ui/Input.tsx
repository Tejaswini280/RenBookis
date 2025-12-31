import React, { forwardRef } from 'react';
import { useId } from 'react';
import { Check, X, AlertCircle } from 'lucide-react';

type ValidationState = 'valid' | 'invalid' | 'pending' | 'default';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  helperText?: string;
  required?: boolean;
  validationState?: ValidationState;
}

// Simple className utility function
function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}


export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, icon, helperText, required, id, validationState = 'default', ...props }, ref) => {
    const inputId = id || `input-${useId()}`;
    const errorId = error ? `${inputId}-error` : undefined;
    const helperId = helperText ? `${inputId}-helper` : undefined;
    const describedBy = [errorId, helperId].filter(Boolean).join(' ');

    // Validation state styling
    const getValidationStyles = () => {
      switch (validationState) {
        case 'valid':
          return {
            input: "border-green-300 focus:ring-green-500 focus:border-green-500",
            label: "text-green-700 dark:text-green-300"
          };
        case 'invalid':
          return {
            input: "border-red-300 focus:ring-red-500 focus:border-red-500",
            label: "text-red-700 dark:text-red-300"
          };
        case 'pending':
          return {
            input: "border-yellow-300 focus:ring-yellow-500 focus:border-yellow-500",
            label: "text-yellow-700 dark:text-yellow-300"
          };
        default:
          return {
            input: "border-gray-300 dark:border-slate-700",
            label: "text-gray-700 dark:text-gray-200"
          };
      }
    };

    const styles = getValidationStyles();

    // Validation indicator icon
    const getValidationIcon = () => {
      if (validationState === 'valid') {
        return <Check className="h-4 w-4 text-green-500" aria-hidden="true" />;
      }
      if (validationState === 'invalid') {
        return <X className="h-4 w-4 text-red-500" aria-hidden="true" />;
      }
      if (validationState === 'pending') {
        return <AlertCircle className="h-4 w-4 text-yellow-500 animate-pulse" aria-hidden="true" />;
      }
      return null;
    };

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              "block text-sm font-medium mb-2 flex items-center justify-between",
              styles.label
            )}
          >
            <span>
              {label}
              {required && <span className="text-red-500 ml-1" aria-label="required">*</span>}
            </span>
            {getValidationIcon()}
          </label>
        )}

        <div className="relative">
          {icon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <div className="h-5 w-5 text-gray-400" aria-hidden="true">
                {icon}
              </div>
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            className={cn(
              "block w-full h-10 px-3 py-2 rounded-lg border bg-white text-sm text-gray-900 placeholder-gray-500",
              "dark:bg-slate-800 dark:text-gray-100 dark:placeholder-gray-400",
              "focus:outline-none focus:ring-2 focus:border-transparent [data-theme='RedAIssa']:focus:ring-[#E50914]",
              "disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed dark:disabled:bg-slate-900 dark:disabled:text-gray-500",
              "transition-colors duration-200",
              icon ? "pl-10" : "",
              // Apply validation state styles
              styles.input,
              // Override with error styles if there's an error
              error ? "border-red-300 focus:ring-red-500 focus:border-red-500" : "",
              className
            )}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={describedBy || undefined}
            aria-required={required}
            {...props}
          />
        </div>
        
        {error && (
          <p 
            id={errorId}
            className="mt-1 text-sm text-red-600 dark:text-red-400"
            role="alert"
            aria-live="polite"
          >
            {error}
          </p>
        )}
        
        {helperText && !error && (
          <p 
            id={helperId}
            className="mt-1 text-sm text-gray-500 dark:text-gray-400"
          >
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';