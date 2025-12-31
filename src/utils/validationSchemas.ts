import { z } from 'zod';

// Validation utility functions for form schemas
// These implement the validation functions referenced in INPUT_TO_DB_MAPPING.csv

// Date validation functions
export const isValidDate = (dateString: string): boolean => {
  if (!dateString || typeof dateString !== 'string') return false;

  // Check basic format YYYY-MM-DD
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateString)) return false;

  const [yearStr, monthStr, dayStr] = dateString.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);

  // Basic range checks
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  // Month-specific day validation
  const daysInMonth = new Date(year, month, 0).getDate();
  if (day > daysInMonth) return false;

  // Additional validation using Date constructor
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
         date.getMonth() === month - 1 &&
         date.getDate() === day;
};

export const isPastDate = (dateString: string): boolean => {
  if (!isValidDate(dateString)) return false;
  const date = new Date(dateString + 'T23:59:59.999Z');
  const today = new Date();
  return date < today;
};

export const isFutureDate = (dateString: string): boolean => {
  if (!isValidDate(dateString)) return false;
  const date = new Date(dateString + 'T00:00:00.000Z');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date > today;
};

export const isAfterDate = (dateString: string, referenceDate: string): boolean => {
  if (!isValidDate(dateString) || !isValidDate(referenceDate)) return false;
  return new Date(dateString) > new Date(referenceDate);
};

// Tax ID validation utility (enhanced)
export const isValidTaxId = (taxId: string): boolean => {
  if (!taxId || typeof taxId !== 'string') return false;

  // Remove all non-alphanumeric characters
  const cleanTaxId = taxId.replace(/[^a-zA-Z0-9]/g, '');

  // EIN format: XX-XXXXXXX (9 digits, first 2 are valid EIN prefix)
  const einRegex = /^\d{9}$/;
  if (einRegex.test(cleanTaxId)) {
    // Valid EIN prefixes (first 2 digits)
    const validPrefixes = [
      '01','02','03','04','05','06','10','11','12','13','14','15','16',
      '20','21','22','23','24','25','26','27','30','31','32','33','34',
      '35','36','37','38','39','40','41','42','43','44','45','46','47',
      '48','50','51','52','53','54','55','56','57','58','59','60','61',
      '62','63','64','65','66','67','68','69','70','71','72','73','74',
      '75','76','77','78','79','80','81','82','83','84','85','86','87',
      '88','90','91','92','93','94','95','96','97','98','99'
    ];
    const prefix = cleanTaxId.substring(0, 2);
    return validPrefixes.includes(prefix);
  }

  // SSN format: XXX-XX-XXXX (9 digits)
  const ssnRegex = /^\d{9}$/;
  if (ssnRegex.test(cleanTaxId)) {
    // Additional SSN validation (no all zeros in any group)
    const groups = [cleanTaxId.substring(0, 3), cleanTaxId.substring(3, 5), cleanTaxId.substring(5, 9)];
    return !groups.some(group => group === '000');
  }

  // VAT format (various international formats)
  // For now, accept any alphanumeric string of 8-15 characters
  const vatRegex = /^[A-Z0-9]{8,15}$/i;
  if (vatRegex.test(cleanTaxId)) {
    return true;
  }

  return false;
};

// Phone number validation (E.164 international format)
export const phonePattern = /^\+?[1-9]\d{1,14}$/;

// Name validation (allows letters, spaces, hyphens, apostrophes)
export const namePattern = /^[a-zA-Z\s\-']{2,100}$/;

// Time validation (HH:MM format, 24-hour, requires leading zeros)
export const timePattern = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

// Domain validation
export const domainPattern = /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/;

// Timezone validation (IANA timezone identifiers)
export const timezonePattern = /^([A-Za-z_]+)\/([A-Za-z_]+)$/;

// Age validation (between 18 and 100 years old)
export const isValidAge = (dateOfBirth: string): boolean => {
  if (!isValidDate(dateOfBirth)) return false;

  const birthDate = new Date(dateOfBirth);
  const today = new Date();
  const age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    return age - 1 >= 18 && age - 1 <= 100;
  }

  return age >= 18 && age <= 100;
};

// Password strength validation
export const isStrongPassword = (password: string): boolean => {
  if (!password || password.length < 8) return false;

  // Check for at least one uppercase, one lowercase, one number, one special character
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  return hasUppercase && hasLowercase && hasNumber && hasSpecial;
};

// Invoice number validation (alphanumeric with hyphens)
export const isValidInvoiceNumber = (invoiceNumber: string): boolean => {
  return /^[A-Z0-9\-]{1,50}$/i.test(invoiceNumber);
};

// Project budget validation
export const isValidBudgetAmount = (amount: number): boolean => {
  return amount >= 0 && amount <= 99999999.99;
};

// Time entry validation (no overlaps, reasonable hours)
export const isValidTimeEntry = (
  startTime: string,
  endTime: string | null,
  hours: number
): boolean => {
  if (endTime) {
    const start = new Date(`1970-01-01T${startTime}:00`);
    const end = new Date(`1970-01-01T${endTime}:00`);
    if (start >= end) return false;
    const calculatedHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    return Math.abs(calculatedHours - hours) < 0.01; // Allow small rounding differences
  }

  return hours >= 0.25 && hours <= 24; // Manual entry validation
};

// Zod refinement functions for use in schemas
export const validDate = (date: string) => isValidDate(date);
export const validPastDate = (date: string) => isPastDate(date);
export const validFutureDate = (date: string) => isFutureDate(date);
export const validTaxId = (taxId: string) => isValidTaxId(taxId);
export const validAge = (dateOfBirth: string) => isValidAge(dateOfBirth);
export const validInvoiceNumber = (number: string) => isValidInvoiceNumber(number);
export const validBudgetAmount = (amount: number) => isValidBudgetAmount(amount);

// Cross-field validation helpers
export const endDateAfterStartDate = (startDate: string, endDate: string) => {
  return isAfterDate(endDate, startDate);
};

export const timeEntryValid = (data: {
  startTime?: string;
  endTime?: string;
  hours?: number;
}) => {
  if (!data.startTime || !data.hours) return false;
  return isValidTimeEntry(data.startTime, data.endTime || null, data.hours);
};

// Expense validation schema aligned with database constraints
export const expenseSchema = z.object({
  // Required fields
  amount: z.number()
    .positive('Amount must be greater than 0')
    .max(999999.99, 'Amount cannot exceed $999,999.99'),

  category: z.string()
    .min(1, 'Category is required')
    .max(100, 'Category name too long'),

  description: z.string()
    .min(1, 'Description is required')
    .max(255, 'Description cannot exceed 255 characters'),

  date: z.string()
    .min(1, 'Date is required')
    .refine((date) => {
      const parsedDate = new Date(date);
      return !isNaN(parsedDate.getTime()) && parsedDate <= new Date();
    }, 'Date must be valid and not in the future'),

  paymentMethod: z.string()
    .min(1, 'Payment method is required')
    .max(50, 'Payment method name too long'),

  // Optional fields with constraints
  merchant: z.string()
    .max(100, 'Merchant name too long')
    .optional()
    .or(z.literal('')),

  notes: z.string()
    .max(500, 'Notes cannot exceed 500 characters')
    .optional()
    .or(z.literal('')),

  // Currency and FX fields
  currency: z.enum(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'])
    .default('USD'),

  fxRate: z.number()
    .positive('FX rate must be positive')
    .max(1000, 'FX rate seems unreasonably high')
    .default(1),
});

// Employee validation schema
export const employeeSchema = z.object({
  // Basic Information
  name: z.string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'Name contains invalid characters'),

  email: z.string()
    .email('Invalid email format')
    .max(255, 'Email too long'),

  // Employment Details
  position: z.string()
    .min(1, 'Position is required')
    .max(100, 'Position title too long'),

  department: z.string()
    .min(1, 'Department is required')
    .max(50, 'Department name too long'),

  salary: z.number()
    .positive('Salary must be positive')
    .max(999999.99, 'Salary cannot exceed $999,999.99'),

  hireDate: z.string()
    .refine((date) => {
      const parsedDate = new Date(date);
      return !isNaN(parsedDate.getTime()) && parsedDate <= new Date();
    }, 'Hire date must be valid and not in the future'),

  // Status and Employment
  status: z.enum(['Active', 'Inactive', 'Terminated', 'On Leave'])
    .default('Active'),

  // Contact Information
  phone: z.string()
    .regex(/^\+?[\d\s\-\(\)]+$/, 'Invalid phone number format')
    .max(20, 'Phone number too long')
    .optional()
    .or(z.literal('')),

  // Address Information
  address: z.string()
    .max(255, 'Address too long')
    .optional()
    .or(z.literal('')),

  city: z.string()
    .max(50, 'City name too long')
    .optional()
    .or(z.literal('')),

  state: z.string()
    .max(50, 'State name too long')
    .optional()
    .or(z.literal('')),

  zipCode: z.string()
    .regex(/^\d{5}(-\d{4})?$/, 'Invalid ZIP code format')
    .max(10, 'ZIP code too long')
    .optional()
    .or(z.literal('')),

  country: z.string()
    .max(50, 'Country name too long')
    .optional()
    .or(z.literal('')),

  // Personal Information
  dateOfBirth: z.string()
    .refine((date) => {
      const parsedDate = new Date(date);
      const age = new Date().getFullYear() - parsedDate.getFullYear();
      return age >= 18 && age <= 100;
    }, 'Employee must be between 18 and 100 years old')
    .optional(),

  maritalStatus: z.enum(['Single', 'Married', 'Divorced', 'Widowed'])
    .optional(),

  nationality: z.string()
    .max(50, 'Nationality too long')
    .optional()
    .or(z.literal('')),

  // Benefits and Compensation
  healthInsurance: z.boolean().default(false),
  retirement401k: z.boolean().default(false),
  paidTimeOff: z.number()
    .min(0, 'PTO cannot be negative')
    .max(365, 'PTO cannot exceed 365 days')
    .default(0),

  // Emergency Contact
  emergencyContactName: z.string()
    .min(2, 'Emergency contact name required')
    .max(100, 'Emergency contact name too long')
    .optional()
    .or(z.literal('')),

  emergencyContactPhone: z.string()
    .regex(/^\+?[\d\s\-\(\)]+$/, 'Invalid emergency contact phone format')
    .max(20, 'Emergency contact phone too long')
    .optional()
    .or(z.literal('')),

  emergencyContactRelationship: z.string()
    .max(50, 'Relationship description too long')
    .optional()
    .or(z.literal('')),
});

// Project validation schema
export const projectSchema = z.object({
  name: z.string()
    .min(1, 'Project name is required')
    .max(100, 'Project name too long'),

  description: z.string()
    .max(500, 'Description too long')
    .optional()
    .or(z.literal('')),

  startDate: z.string()
    .refine((date) => {
      const parsedDate = new Date(date);
      return !isNaN(parsedDate.getTime());
    }, 'Start date must be valid'),

  endDate: z.string()
    .refine((date) => {
      if (!date) return true; // Optional field
      const parsedDate = new Date(date);
      return !isNaN(parsedDate.getTime());
    }, 'End date must be valid')
    .optional(),

  budget: z.number()
    .positive('Budget must be positive')
    .max(99999999.99, 'Budget cannot exceed $99,999,999.99')
    .optional(),

  status: z.enum(['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'])
    .default('Planning'),

  clientId: z.string()
    .cuid('Invalid client ID')
    .optional(),

  managerId: z.string()
    .cuid('Invalid manager ID')
    .optional(),
})
.refine((data) => {
  // Cross-field validation: endDate must be after startDate
  if (data.startDate && data.endDate) {
    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);
    return endDate > startDate;
  }
  return true;
}, {
  message: 'End date must be after start date',
  path: ['endDate'], // This will show the error on the endDate field
});

// Time Entry validation schema
export const timeEntrySchema = z.object({
  date: z.string()
    .refine((date) => {
      const parsedDate = new Date(date);
      return !isNaN(parsedDate.getTime()) && parsedDate <= new Date();
    }, 'Date must be valid and not in the future'),

  startTime: z.string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid start time format')
    .optional(),

  endTime: z.string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid end time format')
    .optional(),

  hours: z.number()
    .positive('Hours must be positive')
    .max(24, 'Hours cannot exceed 24 per day'),

  description: z.string()
    .min(1, 'Description is required')
    .max(500, 'Description too long'),

  category: z.enum(['Development', 'Design', 'Meeting', 'Planning', 'Testing', 'Documentation', 'Other'])
    .default('Development'),

  billable: z.boolean().default(true),
});

// Invoice validation schema
export const invoiceSchema = z.object({
  invoiceNumber: z.string()
    .min(1, 'Invoice number is required')
    .max(50, 'Invoice number too long')
    .regex(/^[A-Z0-9\-]+$/, 'Invoice number format invalid'),

  clientId: z.string()
    .min(1, 'Client is required')
    .uuid('Invalid client ID'),

  issueDate: z.string()
    .refine((date) => {
      const parsedDate = new Date(date);
      return !isNaN(parsedDate.getTime()) && parsedDate <= new Date();
    }, 'Issue date must be valid and not in the future'),

  dueDate: z.string()
    .refine((date) => {
      const parsedDate = new Date(date);
      return !isNaN(parsedDate.getTime());
    }, 'Due date must be valid'),

  taxRate: z.number()
    .min(0, 'Tax rate cannot be negative')
    .max(100, 'Tax rate cannot exceed 100%')
    .default(0),

  paymentMethod: z.string()
    .max(50, 'Payment method too long')
    .optional()
    .or(z.literal('')),

  notes: z.string()
    .max(500, 'Notes too long')
    .optional()
    .or(z.literal('')),

  status: z.enum(['Draft', 'Sent', 'Paid', 'Overdue', 'Cancelled'])
    .default('Draft'),
})
.refine((data) => {
  // Cross-field validation: dueDate must be after issueDate
  if (data.issueDate && data.dueDate) {
    const issueDate = new Date(data.issueDate);
    const dueDate = new Date(data.dueDate);
    return dueDate > issueDate;
  }
  return true;
}, {
  message: 'Due date must be after issue date',
  path: ['dueDate'], // This will show the error on the dueDate field
});

// Invoice Item validation schema
export const invoiceItemSchema = z.object({
  description: z.string()
    .min(1, 'Description is required')
    .max(255, 'Description too long'),

  quantity: z.number()
    .positive('Quantity must be positive')
    .max(999999, 'Quantity too large'),

  rate: z.number()
    .positive('Rate must be positive')
    .max(999999.99, 'Rate too high'),
});

// Client validation schema
export const clientSchema = z.object({
  name: z.string()
    .min(1, 'Client name is required')
    .max(100, 'Client name too long'),

  email: z.string()
    .email('Invalid email format')
    .max(255, 'Email too long'),

  phone: z.string()
    .regex(/^\+?[\d\s\-\(\)]+$/, 'Invalid phone number format')
    .max(20, 'Phone number too long')
    .optional()
    .or(z.literal('')),

  address: z.string()
    .max(255, 'Address too long')
    .optional()
    .or(z.literal('')),

  taxId: z.string()
    .max(20, 'Tax ID too long')
    .refine((val) => {
      if (!val || val.trim() === '') return true; // Allow empty values
      return isValidTaxId(val);
    }, 'Invalid Tax ID format (EIN: XX-XXXXXXX, SSN: XXX-XX-XXXX, or VAT ID)')
    .optional()
    .or(z.literal('')),

  paymentTerms: z.number()
    .min(0, 'Payment terms must be non-negative')
    .max(365, 'Payment terms cannot exceed 365 days'),

  status: z.enum(['Active', 'Inactive', 'Archived'])
    .default('Active'),
});

// Leave Request validation schema
export const leaveRequestSchema = z.object({
  type: z.enum(['Vacation', 'Sick', 'Personal', 'Maternity', 'Paternity', 'Bereavement', 'Other']),

  startDate: z.string()
    .refine((date) => {
      const parsedDate = new Date(date);
      return !isNaN(parsedDate.getTime()) && parsedDate >= new Date();
    }, 'Start date must be today or in the future'),

  endDate: z.string()
    .refine((date) => {
      const parsedDate = new Date(date);
      return !isNaN(parsedDate.getTime());
    }, 'End date must be valid'),

  reason: z.string()
    .min(10, 'Reason must be at least 10 characters')
    .max(500, 'Reason too long'),

  days: z.number()
    .positive('Days must be positive')
    .max(365, 'Leave cannot exceed 365 days')
    .optional(), // Auto-calculated
});

// Company validation schema
export const companySchema = z.object({
  name: z.string()
    .min(1, 'Company name is required')
    .max(100, 'Company name too long'),

  domain: z.string()
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9\-]*[a-zA-Z0-9]*\.[a-zA-Z]{2,}$/, 'Invalid domain format')
    .max(255, 'Domain too long')
    .optional()
    .or(z.literal('')),

  taxId: z.string()
    .max(20, 'Tax ID too long')
    .refine((val) => {
      if (!val || val.trim() === '') return true; // Allow empty values
      return isValidTaxId(val);
    }, 'Invalid Tax ID format (EIN: XX-XXXXXXX, SSN: XXX-XX-XXXX, or VAT ID)')
    .optional()
    .or(z.literal('')),

  gstNumber: z.string()
    .max(15, 'GST number too long')
    .optional()
    .or(z.literal('')),

  address: z.string()
    .max(255, 'Address too long')
    .optional()
    .or(z.literal('')),

  currency: z.enum(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'])
    .default('USD'),

  timezone: z.string()
    .regex(/^[\w\/]+$/, 'Invalid timezone format')
    .default('America/Los_Angeles'),

  industry: z.string()
    .max(50, 'Industry name too long')
    .optional()
    .or(z.literal('')),

  foundedYear: z.number()
    .min(1800, 'Founded year too old')
    .max(new Date().getFullYear(), 'Founded year cannot be in the future')
    .optional(),

  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING', 'ARCHIVED'])
    .default('ACTIVE'),
});

// Export all schemas for use in components
export const validationSchemas = {
  expense: expenseSchema,
  employee: employeeSchema,
  project: projectSchema,
  timeEntry: timeEntrySchema,
  invoice: invoiceSchema,
  invoiceItem: invoiceItemSchema,
  client: clientSchema,
  leaveRequest: leaveRequestSchema,
  company: companySchema,
} as const;
