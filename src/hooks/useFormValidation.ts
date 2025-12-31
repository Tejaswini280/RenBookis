import { useState, useCallback, useRef } from 'react';
import { z } from 'zod';

type ValidationState = 'valid' | 'invalid' | 'pending' | 'default';

interface FieldValidationState {
  [fieldName: string]: ValidationState;
}

interface UseFormValidationOptions {
  debounceMs?: number;
  enableRealTimeValidation?: boolean;
}

interface UseFormValidationReturn {
  fieldStates: FieldValidationState;
  validateField: (fieldName: string, value: any, schema?: z.ZodType) => Promise<void>;
  setFieldState: (fieldName: string, state: ValidationState) => void;
  resetFieldState: (fieldName: string) => void;
  getFieldState: (fieldName: string) => ValidationState;
  validateAllFields: (fields: Record<string, any>, schema?: z.ZodType) => Promise<void>;
  cleanup: () => void;
}

export const useFormValidation = (
  options: UseFormValidationOptions = {}
): UseFormValidationReturn => {
  const { debounceMs = 300, enableRealTimeValidation = true } = options;

  const [fieldStates, setFieldStates] = useState<FieldValidationState>({});
  const debounceTimeoutsRef = useRef<Record<string, NodeJS.Timeout>>({});

  const setFieldState = useCallback((fieldName: string, state: ValidationState) => {
    // Defer state update to prevent setState during render
    setTimeout(() => {
      setFieldStates(prev => ({ ...prev, [fieldName]: state }));
    }, 0);
  }, []);

  const resetFieldState = useCallback((fieldName: string) => {
    // Defer state update to prevent setState during render
    setTimeout(() => {
      setFieldStates(prev => {
        const newStates = { ...prev };
        delete newStates[fieldName];
        return newStates;
      });
    }, 0);

    // Clear any pending debounce timeout
    if (debounceTimeoutsRef.current[fieldName]) {
      clearTimeout(debounceTimeoutsRef.current[fieldName]);
      delete debounceTimeoutsRef.current[fieldName];
    }
  }, []);

  const getFieldState = useCallback((fieldName: string): ValidationState => {
    return fieldStates[fieldName] || 'default';
  }, [fieldStates]);

  const validateField = useCallback(async (
    fieldName: string,
    value: any,
    schema?: z.ZodType
  ): Promise<void> => {
    if (!enableRealTimeValidation) return;

    // Clear existing timeout for this field
    if (debounceTimeoutsRef.current[fieldName]) {
      clearTimeout(debounceTimeoutsRef.current[fieldName]);
    }

    // Set pending state immediately
    setFieldState(fieldName, 'pending');

    // Debounce the actual validation
    const timeoutId = setTimeout(async () => {
      try {
        if (schema) {
          // Create a partial schema for this field only
          const fieldSchema = z.object({ [fieldName]: schema });
          await fieldSchema.parseAsync({ [fieldName]: value });
        } else {
          // Basic validation for common field types
          await performBasicValidation(fieldName, value);
        }

        setFieldState(fieldName, 'valid');
      } catch (error) {
        setFieldState(fieldName, 'invalid');
      }

      // Clean up timeout reference
      delete debounceTimeoutsRef.current[fieldName];
    }, debounceMs);

    debounceTimeoutsRef.current[fieldName] = timeoutId;
  }, [debounceMs, enableRealTimeValidation, setFieldState]);

  const validateAllFields = useCallback(async (
    fields: Record<string, any>,
    schema?: z.ZodType
  ): Promise<void> => {
    if (!schema) return;

    // Set all fields to pending
    const fieldNames = Object.keys(fields);
    fieldNames.forEach(fieldName => setFieldState(fieldName, 'pending'));

    try {
      await schema.parseAsync(fields);

      // Set all fields to valid
      fieldNames.forEach(fieldName => setFieldState(fieldName, 'valid'));
    } catch (error) {
      if (error instanceof z.ZodError) {
        // Set invalid fields
        (error as any).errors.forEach((err: any) => {
          const fieldName = err.path[0] as string;
          setFieldState(fieldName, 'invalid');
        });

        // Set valid fields (those not in errors)
        fieldNames.forEach(fieldName => {
          if (!(error as any).errors.some((err: any) => err.path[0] === fieldName)) {
            setFieldState(fieldName, 'valid');
          }
        });
      }
    }
  }, [setFieldState]);

  // Cleanup timeouts on unmount
  const cleanup = useCallback(() => {
    Object.values(debounceTimeoutsRef.current).forEach((timeout: NodeJS.Timeout) => clearTimeout(timeout));
    debounceTimeoutsRef.current = {};
  }, []);

  // Return cleanup function for useEffect cleanup
  return {
    fieldStates,
    validateField,
    setFieldState,
    resetFieldState,
    getFieldState,
    validateAllFields,
    cleanup
  };
};

// Basic validation for common field types when no schema is provided
const performBasicValidation = async (fieldName: string, value: any): Promise<void> => {
  // Required field validation
  if (value === '' || value === null || value === undefined) {
    throw new Error(`${fieldName} is required`);
  }

  // Type-specific validation
  if (fieldName.toLowerCase().includes('email')) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      throw new Error('Invalid email format');
    }
  }

  if (fieldName.toLowerCase().includes('amount') || fieldName.toLowerCase().includes('price')) {
    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue <= 0) {
      throw new Error('Must be a positive number');
    }
  }

  if (fieldName.toLowerCase().includes('date')) {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      throw new Error('Invalid date format');
    }
  }

  // String length validation for common fields
  if (typeof value === 'string') {
    if (fieldName.toLowerCase().includes('description') && value.length > 1000) {
      throw new Error('Description must be less than 1000 characters');
    }
    if (fieldName.toLowerCase().includes('name') && value.length > 100) {
      throw new Error('Name must be less than 100 characters');
    }
  }
};
