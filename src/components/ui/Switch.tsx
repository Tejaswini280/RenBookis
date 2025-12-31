import React, { forwardRef } from 'react';

interface SwitchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
  size?: 'sm' | 'md';
}

// Accessible toggle switch built with a button. Uses ARIA role="switch".
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(
  ({ checked, disabled, onChange, className, size = 'md', ...props }, ref) => {
    const sizes = {
      sm: {
        track: 'w-8 h-4',
        knob: 'w-3 h-3',
        translate: 'translate-x-5',
      },
      md: {
        track: 'w-10 h-5',
        knob: 'w-4 h-4',
        translate: 'translate-x-6',
      },
    } as const;

    const s = sizes[size];

    return (
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-disabled={disabled}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={[
          'relative inline-flex flex-shrink-0 cursor-pointer rounded-full transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-slate-900',
          checked ? 'bg-emerald-500 dark:bg-emerald-500' : 'bg-gray-300 dark:bg-slate-600',
          disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-opacity-80',
          s.track,
          className || '',
        ].join(' ')}
        {...props}
      >
        <span
          className={[
            'pointer-events-none inline-block transform rounded-full bg-white dark:bg-slate-100 shadow-sm ring-0 transition-all duration-200 ease-in-out',
            checked ? s.translate : 'translate-x-1',
            s.knob,
          ].join(' ')}
        />
      </button>
    );
  }
);

Switch.displayName = 'Switch';


