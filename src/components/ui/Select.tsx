import React, { forwardRef, useId, useState, useEffect, useRef, createContext, useContext, ReactNode } from 'react';
import { clsx } from 'clsx';
import { ChevronDown, Check, CheckCircle, X, AlertCircle } from 'lucide-react';

type ValidationState = 'valid' | 'invalid' | 'pending' | 'default';

interface SelectContextType {
  selectedValue: string;
  onValueChange: (value: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const SelectContext = createContext<SelectContextType | undefined>(undefined);

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string;
  error?: string;
  options?: Array<{ value: string; label: string }>;
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  validationState?: ValidationState;
  children?: React.ReactNode;
  'data-testid'?: string;
}

// Enhanced Select Component that supports both simple and advanced modes
export const Select = forwardRef<HTMLSelectElement, SelectProps>(({
  label,
  error,
  options = [],
  className,
  onValueChange,
  validationState = 'default',
  children,
  value,
  ...props
}, ref) => {
  const generatedId = useId();
  const selectId = (props as any).id || generatedId;
  const errorId = `${selectId}-error`;

  // If children are provided, use advanced dropdown mode
  if (children) {
    return (
      <SelectRoot
        label={label}
        error={error}
        validationState={validationState}
        selectId={selectId}
        errorId={errorId}
        className={className}
        value={value}
        onValueChange={onValueChange}
        {...props}
      >
        {children}
      </SelectRoot>
    );
  }

  // Otherwise, use simple select mode
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (onValueChange) {
      console.log('onValueChange', e.target.value);
      onValueChange(e.target.value);
    }
    if (props.onChange) { 
      props.onChange(e);
    }
  };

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
      return <CheckCircle className="h-4 w-4 text-green-500" aria-hidden="true" />;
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
    <div className="space-y-2">
      {label && (
        <label
          htmlFor={selectId}
          className={clsx(
            "block text-sm font-medium flex items-center justify-between",
            styles.label
          )}
        >
          <span>
            {label}
            {props.required && (
              <span aria-hidden="true" className="text-red-600 ml-0.5">*</span>
            )}
          </span>
          {getValidationIcon()}
        </label>
      )}
      <select
        id={selectId}
        className={clsx(
          'block w-full h-10 px-3 py-2 rounded-lg border bg-white text-sm text-gray-900',
          'dark:bg-slate-800 dark:text-gray-100',
          'focus:outline-none focus:ring-2 focus:border-transparent',
          'disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed dark:disabled:bg-slate-900',
          'transition-colors duration-200',
          // Apply validation state styles
          styles.input,
          // Override with error styles if there's an error
          error ? "border-red-300 focus:ring-red-500 focus:border-red-500" : "",
          className
        )}
        aria-invalid={!!error}
        aria-required={props.required ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        ref={ref}
        onChange={handleChange}
        value={value}
        {...props}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
});
Select.displayName = 'Select';

// Select Root Component for Advanced Mode
interface SelectRootProps {
  label?: string;
  error?: string;
  validationState?: ValidationState;
  selectId: string;
  errorId: string;
  className?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
  placeholder?: string;
}

const SelectRoot: React.FC<SelectRootProps> = ({
  label,
  error,
  validationState = 'default',
  selectId,
  errorId,
  className,
  value,
  onValueChange,
  children,
  placeholder
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedValue, setSelectedValue] = useState(value || '');
  const selectRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedValue(value || '');
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleValueChange = (newValue: string) => {
    setSelectedValue(newValue);
    onValueChange?.(newValue);
    setIsOpen(false);
  };

  const contextValue: SelectContextType = {
    selectedValue,
    onValueChange: handleValueChange,
    isOpen,
    setIsOpen
  };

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
      return <CheckCircle className="h-4 w-4 text-green-500" aria-hidden="true" />;
    }
    if (validationState === 'invalid') {
      return <X className="h-4 w-4 text-red-500" aria-hidden="true" />;
    }
    if (validationState === 'pending') {
      return <AlertCircle className="h-4 w-4 text-yellow-500 animate-pulse" aria-hidden="true" />;
    }
    return null;
  };

  const getSelectedLabel = () => {
    if (!children) return undefined;

    const childrenArray = React.Children.toArray(children);
    const selectedChild = childrenArray.find((child) =>
      React.isValidElement(child) && (child.props as any).value === selectedValue
    );

    return React.isValidElement(selectedChild) ? selectedChild.props.children : undefined;
  };

  return (
    <div className="space-y-2">
      {label && (
        <label
          htmlFor={selectId}
          className={clsx(
            "block text-sm font-medium flex items-center justify-between",
            styles.label
          )}
        >
          <span>
            {label}
          </span>
          {getValidationIcon()}
        </label>
      )}
      <div ref={selectRef} className="relative">
        <button
          type="button"
          id={selectId}
          className={clsx(
            'flex h-10 w-full items-center justify-between rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900',
            'dark:bg-slate-800 dark:text-gray-100 dark:border-slate-700',
            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
            'hover:bg-gray-50 dark:hover:bg-slate-700',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'transition-colors duration-200',
            // Apply validation state styles
            styles.input,
            // Override with error styles if there's an error
            error ? "border-red-300 focus:ring-red-500 focus:border-red-500" : "",
            className
          )}
          aria-invalid={!!error}
          aria-required={false}
          aria-describedby={error ? errorId : undefined}
          onClick={() => setIsOpen(!isOpen)}
        >
          <SelectValue placeholder={placeholder} value={selectedValue} selectedLabel={getSelectedLabel()} />
          <ChevronDown className="h-4 w-4 opacity-50" />
        </button>
        {isOpen && (
          <SelectContent>
            {React.Children.map(children, (child) =>
              React.isValidElement(child) ? React.cloneElement(child as React.ReactElement<any>, {
                onSelect: handleValueChange,
                isSelected: (child.props as any).value === selectedValue
              } as any) : child
            )}
          </SelectContent>
        )}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
};

// Advanced Select Components (Dropdown style)
interface SelectTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
}

export const SelectTrigger = forwardRef<HTMLButtonElement, SelectTriggerProps>(({
  className,
  children,
  ...props
}, ref) => {
  return (
    <button
      type="button"
      className={clsx(
        'flex h-10 w-full items-center justify-between rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900',
        'dark:bg-slate-800 dark:text-gray-100 dark:border-slate-700',
        'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
        'hover:bg-gray-50 dark:hover:bg-slate-700',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
      ref={ref}
      {...props}
    >
      {children}
      <ChevronDown className="h-4 w-4 opacity-50" />
    </button>
  );
});
SelectTrigger.displayName = 'SelectTrigger';

interface SelectValueProps {
  placeholder?: string;
  children?: React.ReactNode;
  value?: string;
  selectedLabel?: string;
}

export const SelectValue: React.FC<SelectValueProps> = ({ placeholder, children, value, selectedLabel }) => {
  if (children) return <>{children}</>;
  if (selectedLabel) return <span>{selectedLabel}</span>;
  if (value) return <span>{value}</span>;
  if (placeholder) return <span className="text-gray-500">{placeholder}</span>;
  return null;
};

interface SelectContentProps {
  children: React.ReactNode;
  className?: string;
}

export const SelectContent: React.FC<SelectContentProps> = ({ children, className }) => {
  return (
    <div className={clsx(
      'absolute top-full z-50 mt-1 max-h-60 min-w-[8rem] overflow-auto rounded-lg border border-gray-200 bg-white p-1 shadow-lg',
      'dark:bg-slate-800 dark:border-slate-700',
      className
    )}>
      {children}
    </div>
  );
};

interface SelectItemProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onSelect'> {
  value: string;
  children: React.ReactNode;
  onSelect: (value: string) => void;
  isSelected?: boolean;
}

export const SelectItem = forwardRef<HTMLButtonElement, SelectItemProps>(({
  className,
  children,
  value,
  onSelect,
  isSelected = false,
  ...props
}, ref) => {
  const handleClick = () => {
    onSelect?.(value);
  };

  return (
    <button
      type="button"
      className={clsx(
        'relative flex w-full cursor-default select-none items-center rounded-md px-2 py-1.5 text-sm outline-none',
        'focus:bg-blue-100 focus:text-blue-900',
        'dark:focus:bg-blue-900 dark:focus:text-blue-100',
        'hover:bg-gray-100 dark:hover:bg-slate-700',
        isSelected && 'bg-blue-50 text-blue-900 dark:bg-blue-900/50 dark:text-blue-100',
        className
      )}
      ref={ref}
      onClick={handleClick}
      {...props}
    >
      <Check className={clsx("mr-2 h-4 w-4", isSelected ? "opacity-100" : "opacity-0")} />
      <span className="flex-1 text-left">{children}</span>
    </button>
  );
});
SelectItem.displayName = 'SelectItem';