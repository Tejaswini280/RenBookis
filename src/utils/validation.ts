import { z } from 'zod';

// Common validation schemas
export const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .email('Invalid email format')
  .max(255, 'Email is too long');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one uppercase letter, one lowercase letter, and one number');

export const nameSchema = z
  .string()
  .min(1, 'Name is required')
  .max(100, 'Name is too long')
  .regex(/^[a-zA-Z\s]+$/, 'Name can only contain letters and spaces');

export const amountSchema = z
  .number()
  .positive('Amount must be positive')
  .max(999999999.99, 'Amount is too large');

export const currencySchema = z
  .string()
  .min(3, 'Currency code is required')
  .max(3, 'Currency code must be 3 characters')
  .regex(/^[A-Z]{3}$/, 'Invalid currency code');

export const dateSchema = z
  .date()
  .min(new Date('1900-01-01'), 'Date is too far in the past')
  .max(new Date('2100-12-31'), 'Date is too far in the future');

export const phoneSchema = z
  .string()
  .regex(/^\+?[\d\s\-\(\)]+$/, 'Invalid phone number format')
  .min(10, 'Phone number is too short')
  .max(20, 'Phone number is too long');

// Form schemas
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required')
});

export const registerSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  role: z.enum(['Admin', 'Manager', 'Employee', 'Accountant']),
  companyName: z.string().min(1, 'Company name is required').max(100, 'Company name is too long')
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
});

export const expenseSchema = z.object({
  amount: amountSchema,
  currency: currencySchema,
  category: z.string().min(1, 'Category is required').max(50, 'Category is too long'),
  description: z.string().min(1, 'Description is required').max(500, 'Description is too long'),
  date: dateSchema,
  merchant: z.string().max(100, 'Merchant name is too long').optional(),
  notes: z.string().max(1000, 'Notes are too long').optional(),
  receiptUrl: z.string().url('Invalid URL').optional(),
  projectId: z.string().cuid('Invalid project ID').optional()
});

export const employeeSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  role: z.enum(['Admin', 'Manager', 'Employee', 'Accountant']),
  department: z.string().min(1, 'Department is required').max(50, 'Department is too long'),
  position: z.string().min(1, 'Position is required').max(50, 'Position is too long'),
  salary: z.number().positive('Salary must be positive').max(999999999.99, 'Salary is too large'),
  hireDate: dateSchema,
  phone: phoneSchema.optional(),
  address: z.string().max(200, 'Address is too long').optional(),
  managerId: z.string().cuid('Invalid manager ID').optional()
});

export const projectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(100, 'Project name is too long'),
  description: z.string().max(500, 'Description is too long').optional(),
  startDate: dateSchema,
  endDate: dateSchema.optional(),
  budget: z.number().positive('Budget must be positive').max(999999999.99, 'Budget is too large').optional(),
  clientId: z.string().cuid('Invalid client ID').optional(),
  managerId: z.string().cuid('Invalid manager ID').optional()
});

export const timeEntrySchema = z.object({
  employeeId: z.string().cuid('Invalid employee ID'),
  projectId: z.string().cuid('Invalid project ID').optional(),
  date: dateSchema,
  startTime: dateSchema,
  endTime: dateSchema.optional(),
  hours: z.number().positive('Hours must be positive').max(24, 'Hours cannot exceed 24'),
  description: z.string().max(500, 'Description is too long').optional(),
  category: z.string().max(50, 'Category is too long').optional(),
  billable: z.boolean()
});

// Validation helper functions
export function validateField<T>(
  schema: z.ZodSchema<T>,
  value: unknown
): { success: true; data: T } | { success: false; error: string } {
  try {
    const data = schema.parse(value);
    return { success: true, data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: (error as any).errors[0]?.message || 'Validation failed' };
    }
    return { success: false, error: 'Validation failed' };
  }
}

export function validateForm<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: Record<string, string> } {
  try {
    const validatedData = schema.parse(data);
    return { success: true, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      (error as any).errors.forEach((err: any) => {
        const path = err.path.join('.');
        errors[path] = err.message;
      });
      return { success: false, errors };
    }
    return { success: false, errors: { _form: 'Validation failed' } };
  }
}

// Custom validation functions
export function validateFileSize(file: File, maxSizeMB: number): boolean {
  return file.size <= maxSizeMB * 1024 * 1024;
}

export function validateFileType(file: File, allowedTypes: string[]): boolean {
  return allowedTypes.includes(file.type);
}

export function validateUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function validatePhoneNumber(phone: string): boolean {
  const phoneRegex = /^\+?[\d\s\-\(\)]{10,20}$/;
  return phoneRegex.test(phone);
}

export function validateCreditCard(cardNumber: string): boolean {
  // Luhn algorithm for credit card validation
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  
  let sum = 0;
  let isEven = false;
  
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i]);
    
    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    
    sum += digit;
    isEven = !isEven;
  }
  
  return sum % 10 === 0;
}

// Type exports
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type ExpenseFormData = z.infer<typeof expenseSchema>;
export type EmployeeFormData = z.infer<typeof employeeSchema>;
export type ProjectFormData = z.infer<typeof projectSchema>;
export type TimeEntryFormData = z.infer<typeof timeEntrySchema>;
