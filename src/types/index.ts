export interface User {
  id: string;
  email: string;
  name: string;
  role: 'SuperAdmin' | 'Super Administrator' | 'Admin' | 'Administrator' | 'Accountant' | 'Employee' | 'Manager' | 'Finance Manager' | 'HR Manager' | 'Project Manager' | 'Viewer' | 'Auditor';
  companyId: string;
  avatar?: string;
  mfaEnabled?: boolean;
  isSuperAdmin?: boolean;
  permissions?: string[];
}

export interface Company {
  id: string;
  name: string;
  taxId: string;
  address: string;
  industry?: string;
  foundedYear?: number;
  currency?: string;
  fiscalYearStart?: string;
  timezone?: string;
  requireApproval?: boolean;
  autoApproveUnder?: boolean;
  requireReceipts?: boolean;
}

export interface Expense {
  id: string;
  amount: number;
  amountBase?: number;
  currency?: string;
  fxRate?: number;
  category: string;
  subcategory?: string;
  description: string;
  date: string;
  merchant?: string;
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected';
  receiptUrl?: string;
  employeeId: string;
  employeeName: string;
  paymentMethod?: string;
  notes?: string;

  // OCR-related fields
  ocrData?: {
    amount?: number;
    date?: string;
    merchant?: string;
    category?: string;
    confidence?: Record<string, number>;
  };
  ocrConfidence?: {
    amount: number;
    date: number;
    merchant: number;
    category: number;
  };

  createdAt: string;
  updatedAt: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  type: 'Travel' | 'Office Supplies' | 'Marketing' | 'Equipment' | 'Software' | 'Other';
  budgetLimit?: number;
  companyId: string;
}

export interface DashboardStats {
  totalExpenses: number;
  monthlyExpenses: number;
  pendingExpenses: number;
  approvedExpenses: number;
  expensesByCategory: Array<{ category: string; amount: number; count: number }>;
  monthlyTrend: Array<{ month: string; expenses: number; revenue: number }>;
  recentExpenses: Expense[];
}

// Phase 2: Employee Management
export interface Employee {
  id: string;
  name: string;
  email: string;
  role: 'SuperAdmin' | 'Admin' | 'FinanceManager' | 'HRManager' | 'ProjectManager' | 'Accountant' | 'Manager' | 'Employee' | 'Viewer' | 'Auditor';
  department: string;
  position: string;
  salary: number;
  hireDate: string;
  status: 'Active' | 'On Leave' | 'Terminated';
  avatar?: string;
  phone?: string;
  address?: string;
  
  // Emergency Contact Information (now as direct fields)
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelationship?: string;
  emergencyContactEmail?: string;
  emergencyContactAddress?: string;
  
  // Benefits Information (now as direct fields)
  healthInsurance?: boolean;
  retirement401k?: boolean;
  paidTimeOff?: number;
  
  // Personal Information (now as direct fields)
  dateOfBirth?: string;
  nationality?: string;
  maritalStatus?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  
  // Manager hierarchy
  managerId?: string;
  manager?: Employee;
  directReports?: Employee[];
  
  // Performance Reviews (keep as flexible JSON)
  performanceReviews?: Array<{
    date: string;
    rating: number;
    comments: string;
    reviewer: string;
  }>;
  
  // Resume files
  resumes?: EmployeeResume[];
  
  // Professional & Educational Information
  education?: EmployeeEducation[];
  professional?: EmployeeProfessional[];
  hobbies?: EmployeeHobby[];
  
  // Related data
  timeEntries?: TimeEntry[];
  projectAssignments?: ProjectAssignment[];
  managedProjects?: Project[];
  expenses?: Expense[];
  leaveRequests?: LeaveRequest[];
  payrolls?: Payroll[];
  createdAt: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  type: 'Vacation' | 'Sick' | 'Personal' | 'Maternity' | 'Paternity';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payroll {
  id: string;
  employeeId: string;
  employeeName: string;
  period: string;
  grossPay: number;
  taxes: number;
  insurance: number;
  retirement: number;
  other: number;
  netPay: number;
  status: string;
  payDate: string;
  createdAt: string;
}

// Project Management
export interface Project {
  id: string;
  name: string;
  description?: string;
  startDate: string;
  endDate?: string;
  status: 'Active' | 'Completed' | 'On Hold' | 'Cancelled';
  budget?: number;
  clientId?: string;
  client?: Client;
  managerId?: string;
  manager?: Employee;
  companyId: string;
  assignments: ProjectAssignment[];
  _count?: {
    expenses: number;
    timeEntries: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ProjectAssignment {
  id: string;
  projectId: string;
  employeeId: string;
  employee: Employee;
  role: string;
  startDate: string;
  endDate?: string;
  allocation: number;
  hourlyRate?: number;
  createdAt: string;
}

// Time Tracking
export interface TimeEntry {
  id: string;
  employeeId: string;
  employee: Employee;
  projectId?: string;
  project?: Project;
  companyId: string;
  date: string;
  startTime: string;
  endTime?: string;
  hours: number;
  description?: string;
  category?: string;
  billable: boolean;
  approved: boolean;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
  // Location and device tracking for manual entries
  ipAddress?: string;
  geoLocation?: {
    country?: string;
    city?: string;
    region?: string;
    timezone?: string;
    latitude?: number;
    longitude?: number;
    source?: string;
  };
  deviceInfo?: {
    browser?: string;
    os?: string;
    device?: string;
    screenResolution?: string;
    userAgent?: string;
  };
}



// Phase 3: Billing & Invoice Management
export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  status: 'Draft' | 'Sent' | 'Paid' | 'Overdue' | 'Cancelled';
  paymentMethod?: string;
  paidDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  taxId?: string;
  paymentTerms: number; // days
  status: 'Active' | 'Inactive';
  totalBilled: number;
  totalPaid: number;
  createdAt: string;
}

export interface Vendor {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  taxId?: string;
  paymentTerms: number; // days
  status: 'Active' | 'Inactive';
  services: string[];
  payoutTerms?: string;
  bankDetails?: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    bills: number;
  };
}

export interface Bill {
  id: string;
  billNumber: string;
  vendorId: string;
  vendor?: Vendor;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  amount?: number; // For backward compatibility
  description: string;
  category: string;
  status: 'Draft' | 'Sent' | 'Approved' | 'Paid' | 'Overdue' | 'Cancelled' | 'Pending';
  paymentDate?: string;
  paymentMethod?: string;
  notes?: string;
  items?: Array<{
    description: string;
    quantity: number;
    rate: number;
    amount: number;
  }>;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  companyId: string;
  payments?: BillPayment[];
}

export interface BillPayment {
  id: string;
  billId: string;
  bill?: Bill;
  vendorId: string;
  vendor?: Vendor;
  amount: number;
  paymentDate: string;
  paymentMethod: 'Check' | 'Wire Transfer' | 'ACH' | 'Credit Card' | 'Cash' | 'Other';
  reference?: string;
  notes?: string;
  createdAt: string;
  createdBy: string;
  companyId: string;
}

// Phase 4: Advanced Analytics & Forecasting
export interface CashFlowForecast {
  month: string;
  projectedIncome: number;
  projectedExpenses: number;
  netCashFlow: number;
  cumulativeCash: number;
}

export interface BudgetItem {
  id: string;
  category: string;
  budgetedAmount: number;
  actualAmount: number;
  variance: number;
  variancePercent: number;
  period: string;
}

export interface FinancialKPI {
  name: string;
  value: number;
  target: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  change: number;
}

// V2: Mileage Tracking
export interface MileageEntry {
  id: string;
  employeeId: string;
  date: string;
  distanceKm: number;
  ratePerKm: number;
  amount: number;
  purpose?: string;
  projectId?: string;
  approved?: boolean;
  createdAt: string;
}

export interface Integration {
  id: string;
  name: string;
  type: 'Banking' | 'Accounting' | 'Payment' | 'CRM' | 'Payroll';
  status: 'Connected' | 'Disconnected' | 'Error';
  lastSync?: string;
  settings?: Record<string, any>;
}

export interface CustomDashboard {
  id: string;
  companyId: string;
  name: string;
  description?: string;
  layout: any; // Dashboard layout configuration
  widgets: any[]; // Widget configurations
  filters?: any; // Default filters
  permissions: any; // Who can view/edit this dashboard
  isPublic: boolean;
  createdBy: string;
  category?: string;
  createdAt: string;
  updatedAt: string;
}

// New models for complete schema alignment
export interface EmployeeResume {
  id: string;
  employeeId: string;
  fileName: string;
  fileUrl: string;
  fileSize?: number;
  contentType?: string;
  uploadedAt: string;
  version: number;
  companyId: string;
}

// Professional & Educational Information
export interface EmployeeEducation {
  id: string;
  employeeId: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate?: string;
  gpa?: string;
  honors?: string;
  description?: string;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeProfessional {
  id: string;
  employeeId: string;
  company: string;
  position: string;
  startDate: string;
  endDate?: string;
  description: string;
  achievements: string[];
  skills: string[];
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeHobby {
  id: string;
  employeeId: string;
  name: string;
  category: string;
  description?: string;
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDocument {
  id: string;
  projectId: string;
  fileName: string;
  fileUrl: string;
  documentType: string; // 'specification', 'contract', 'design', 'other'
  fileSize?: number;
  contentType?: string;
  uploadedAt: string;
  version: number;
  companyId: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  type: 'Vacation' | 'Sick' | 'Personal' | 'Maternity' | 'Paternity';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  approvedBy?: string;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payroll {
  id: string;
  employeeId: string;
  employeeName: string;
  period: string;
  grossPay: number;
  taxes: number;
  insurance: number;
  retirement: number;
  other: number;
  netPay: number;
  status: string;
  payDate: string;
  companyId: string;
  createdAt: string;
}