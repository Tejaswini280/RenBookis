import type { PrismaClient } from '@prisma/client';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, parseISO, differenceInMinutes } from 'date-fns';

interface PayrollCalculationOptions {
  employeeId: string;
  companyId: string;
  period: string; // Format: "YYYY-MM"
  hourlyRate?: number;
  overtimeRate?: number; // Multiplier for overtime hours (default 1.5)
  maxRegularHours?: number; // Hours per week before overtime (default 40)
}

interface WorkHoursCalculation {
  regularHours: number;
  overtimeHours: number;
  totalHours: number;
  workedDays: number;
  averageHoursPerDay: number;
}

interface PayrollBreakdown {
  baseSalary: number;
  hourlyWage: number;
  overtimePay: number;
  totalEarnings: number;
  workHours: WorkHoursCalculation;
  period: string;
}

class PayrollCalculationService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Calculate payroll based on work tracking sessions
   */
  async calculatePayrollFromWorkTracking(options: PayrollCalculationOptions): Promise<PayrollBreakdown> {
    const {
      employeeId,
      companyId,
      period,
      hourlyRate,
      overtimeRate = 1.5,
      maxRegularHours = 40
    } = options;

    // Parse period to get date range
    const [year, month] = period.split('-').map(Number);
    const periodStart = startOfMonth(new Date(year, month - 1));
    const periodEnd = endOfMonth(new Date(year, month - 1));

    // Get employee details
    const employee = await this.prisma.employee.findFirst({
      where: { id: employeeId, companyId },
      select: {
        salary: true,
        hireDate: true,
        status: true,
      },
    });

    if (!employee) {
      throw new Error('Employee not found');
    }

    if (employee.status !== 'Active') {
      throw new Error('Cannot calculate payroll for inactive employee');
    }

    // Get all completed sessions for the period
    const sessions = await this.prisma.userSession.findMany({
      where: {
        user: {
          employeeId,
          companyId,
        },
        loginTime: {
          gte: periodStart,
          lte: periodEnd,
        },
        logoutTime: { not: null }, // Only completed sessions
        duration: { not: null },
      },
      select: {
        loginTime: true,
        logoutTime: true,
        duration: true,
      },
      orderBy: { loginTime: 'asc' },
    });

    // Calculate work hours
    const workHours = this.calculateWorkHours(sessions, maxRegularHours);

    // Determine pay rate - use hourlyRate if provided, otherwise calculate from salary
    let effectiveHourlyRate = hourlyRate;
    if (!effectiveHourlyRate && employee.salary) {
      // Assume 40 hours/week, 52 weeks/year for salary calculation
      effectiveHourlyRate = Number(employee.salary) / (40 * 52);
    }

    if (!effectiveHourlyRate) {
      throw new Error('Unable to determine hourly rate. Please provide hourlyRate or ensure employee has salary set.');
    }

    // Calculate earnings
    const regularPay = workHours.regularHours * effectiveHourlyRate;
    const overtimePay = workHours.overtimeHours * effectiveHourlyRate * overtimeRate;
    const totalEarnings = regularPay + overtimePay;

    // For employees with base salary, calculate accordingly
    let baseSalary = 0;
    let hourlyWage = totalEarnings;

    if (employee.salary && !hourlyRate) {
      // This employee has a base salary, work hours are for additional compensation
      baseSalary = Number(employee.salary);
      hourlyWage = totalEarnings;
    }

    return {
      baseSalary,
      hourlyWage,
      overtimePay,
      totalEarnings: baseSalary + hourlyWage,
      workHours,
      period,
    };
  }

  /**
   * Calculate work hours from sessions, accounting for overtime
   */
  private calculateWorkHours(
    sessions: Array<{ loginTime: Date; logoutTime: Date | null; duration: number | null }>,
    maxRegularHoursPerWeek: number
  ): WorkHoursCalculation {
    // Group sessions by week
    const weeklyHours: { [weekKey: string]: number } = {};

    sessions.forEach(session => {
      if (!session.duration) return;

      const weekStart = startOfMonth(session.loginTime); // Simplified - using month start for week grouping
      const weekKey = format(weekStart, 'yyyy-MM-dd');

      weeklyHours[weekKey] = (weeklyHours[weekKey] || 0) + (session.duration / 60); // Convert to hours
    });

    // Calculate regular vs overtime hours
    let totalRegularHours = 0;
    let totalOvertimeHours = 0;

    Object.values(weeklyHours).forEach(weekHours => {
      if (weekHours <= maxRegularHoursPerWeek) {
        totalRegularHours += weekHours;
      } else {
        totalRegularHours += maxRegularHoursPerWeek;
        totalOvertimeHours += (weekHours - maxRegularHoursPerWeek);
      }
    });

    const totalHours = totalRegularHours + totalOvertimeHours;
    const workedDays = sessions.length;
    const averageHoursPerDay = workedDays > 0 ? totalHours / workedDays : 0;

    return {
      regularHours: Math.round(totalRegularHours * 100) / 100,
      overtimeHours: Math.round(totalOvertimeHours * 100) / 100,
      totalHours: Math.round(totalHours * 100) / 100,
      workedDays,
      averageHoursPerDay: Math.round(averageHoursPerDay * 100) / 100,
    };
  }

  /**
   * Auto-generate payroll entries for all employees in a company for a given period
   */
  async autoGeneratePayrollForCompany(
    companyId: string,
    period: string,
    options: {
      includeInactive?: boolean;
      defaultHourlyRate?: number;
      overtimeRate?: number;
    } = {}
  ): Promise<Array<{ employeeId: string; payroll: any; error?: string }>> {
    const {
      includeInactive = false,
      defaultHourlyRate,
      overtimeRate = 1.5,
    } = options;

    // Get all active employees (or all if includeInactive is true)
    const employees = await this.prisma.employee.findMany({
      where: {
        companyId,
        ...(includeInactive ? {} : { status: 'Active' }),
      },
      select: {
        id: true,
        name: true,
        salary: true,
        user: {
          select: { id: true },
        },
      },
    });

    const results = [];

    for (const employee of employees) {
      try {
        // Check if payroll already exists for this period
        const existingPayroll = await this.prisma.payroll.findFirst({
          where: {
            employeeId: employee.id,
            period,
            companyId,
          },
        });

        if (existingPayroll) {
          results.push({
            employeeId: employee.id,
            payroll: existingPayroll,
            error: 'Payroll already exists for this period',
          });
          continue;
        }

        // Calculate payroll from work tracking
        const calculation = await this.calculatePayrollFromWorkTracking({
          employeeId: employee.id,
          companyId,
          period,
          hourlyRate: defaultHourlyRate,
          overtimeRate,
        });

        // Create payroll entry
        const payrollData = {
          employeeId: employee.id,
          employeeName: employee.name,
          companyId,
          period,
          grossPay: calculation.totalEarnings,
          taxes: 0, // To be calculated separately
          insurance: 0, // To be calculated separately
          retirement: 0, // To be calculated separately
          other: 0,
          netPay: calculation.totalEarnings, // Will be adjusted after deductions
          status: 'Draft',
          payDate: endOfMonth(parseISO(`${period}-01`)),
        };

        const payroll = await this.prisma.payroll.create({
          data: payrollData,
        });

        results.push({
          employeeId: employee.id,
          payroll,
        });
      } catch (error) {
        results.push({
          employeeId: employee.id,
          payroll: null,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return results;
  }

  /**
   * Get work tracking summary for an employee in a period
   */
  async getWorkTrackingSummary(employeeId: string, companyId: string, period: string) {
    const [year, month] = period.split('-').map(Number);
    const periodStart = startOfMonth(new Date(year, month - 1));
    const periodEnd = endOfMonth(new Date(year, month - 1));

    const sessions = await this.prisma.userSession.findMany({
      where: {
        user: {
          employeeId,
          companyId,
        },
        loginTime: {
          gte: periodStart,
          lte: periodEnd,
        },
        logoutTime: { not: null },
      },
      select: {
        loginTime: true,
        logoutTime: true,
        duration: true,
        geoLocation: true,
        deviceInfo: true,
      },
      orderBy: { loginTime: 'asc' },
    });

    const totalMinutes = sessions.reduce((sum: number, session: { duration: number | null }) => sum + (session.duration || 0), 0);
    const totalHours = Math.round((totalMinutes / 60) * 100) / 100;

    return {
      period,
      totalSessions: sessions.length,
      totalHours,
      totalMinutes,
      sessions: sessions.map((session: any) => ({
        date: format(session.loginTime, 'yyyy-MM-dd'),
        startTime: format(session.loginTime, 'HH:mm'),
        endTime: session.logoutTime ? format(session.logoutTime, 'HH:mm') : null,
        duration: session.duration,
        location: session.geoLocation?.city || 'Unknown',
        device: session.deviceInfo?.device || 'Unknown',
      })),
    };
  }
}

interface TaxBracket {
  min: number;
  max: number | null;
  rate: number;
}

interface TaxCalculationOptions {
  annualIncome: number;
  filingStatus: 'single' | 'married-joint' | 'married-separate' | 'head-household';
  dependents: number;
  state?: string;
  ytdWithheld?: number;
}

interface TaxCalculationResult {
  federalIncomeTax: number;
  socialSecurity: number;
  medicare: number;
  stateTax: number;
  totalTax: number;
  effectiveRate: number;
  marginalRate: number;
  breakdown: {
    federal: {
      taxableIncome: number;
      tax: number;
      brackets: Array<{
        range: string;
        taxable: number;
        rate: number;
        tax: number;
      }>;
    };
    socialSecurity: number;
    medicare: number;
    state: number;
  };
}

export class TaxCalculationService {
  // 2024 Federal Income Tax Brackets (Single Filer)
  private federalBrackets: Record<string, TaxBracket[]> = {
    'single': [
      { min: 0, max: 11000, rate: 0.10 },
      { min: 11000, max: 44725, rate: 0.12 },
      { min: 44725, max: 95375, rate: 0.22 },
      { min: 95375, max: 182100, rate: 0.24 },
      { min: 182100, max: 231250, rate: 0.32 },
      { min: 231250, max: 578125, rate: 0.35 },
      { min: 578125, max: null, rate: 0.37 },
    ],
    'married-joint': [
      { min: 0, max: 22000, rate: 0.10 },
      { min: 22000, max: 89450, rate: 0.12 },
      { min: 89450, max: 190750, rate: 0.22 },
      { min: 190750, max: 364200, rate: 0.24 },
      { min: 364200, max: 462500, rate: 0.32 },
      { min: 462500, max: 693750, rate: 0.35 },
      { min: 693750, max: null, rate: 0.37 },
    ],
    'married-separate': [
      { min: 0, max: 11000, rate: 0.10 },
      { min: 11000, max: 44725, rate: 0.12 },
      { min: 44725, max: 95375, rate: 0.22 },
      { min: 95375, max: 182100, rate: 0.24 },
      { min: 182100, max: 231250, rate: 0.32 },
      { min: 231250, max: 346875, rate: 0.35 },
      { min: 346875, max: null, rate: 0.37 },
    ],
    'head-household': [
      { min: 0, max: 15700, rate: 0.10 },
      { min: 15700, max: 59850, rate: 0.12 },
      { min: 59850, max: 95350, rate: 0.22 },
      { min: 95350, max: 182100, rate: 0.24 },
      { min: 182100, max: 231250, rate: 0.32 },
      { min: 231250, max: 578125, rate: 0.35 },
      { min: 578125, max: null, rate: 0.37 },
    ],
  };

  // Standard Deductions (2024)
  private standardDeductions: Record<string, number> = {
    'single': 13850,
    'married-joint': 27700,
    'married-separate': 13850,
    'head-household': 20800,
  };

  // Personal Exemption (repealed in TCJA, but keeping for calculation)
  private personalExemption = 0;

  // Dependent Exemption
  private dependentExemption = 4000;

  /**
   * Calculate federal income tax
   */
  calculateFederalIncomeTax(taxableIncome: number, filingStatus: string): { tax: number; brackets: any[] } {
    const brackets = this.federalBrackets[filingStatus] || this.federalBrackets['single'];
    let remainingIncome = taxableIncome;
    let totalTax = 0;
    const bracketBreakdown = [];

    for (const bracket of brackets) {
      if (remainingIncome <= 0) break;

      const bracketMax = bracket.max || remainingIncome;
      const taxableInBracket = Math.min(remainingIncome, bracketMax - bracket.min);
      const taxInBracket = taxableInBracket * bracket.rate;

      totalTax += taxInBracket;

      bracketBreakdown.push({
        range: bracket.max ? `$${bracket.min.toLocaleString()} - $${bracket.max.toLocaleString()}` : `$${bracket.min.toLocaleString()}+`,
        taxable: taxableInBracket,
        rate: bracket.rate,
        tax: taxInBracket,
      });

      remainingIncome -= taxableInBracket;
    }

    return { tax: totalTax, brackets: bracketBreakdown };
  }

  /**
   * Calculate Social Security tax (6.2% up to wage base)
   */
  calculateSocialSecurity(grossPay: number): number {
    const wageBase = 168600; // 2024 wage base
    const taxableAmount = Math.min(grossPay, wageBase);
    return taxableAmount * 0.062;
  }

  /**
   * Calculate Medicare tax (1.45%)
   */
  calculateMedicare(grossPay: number): number {
    return grossPay * 0.0145;
  }

  /**
   * Calculate state income tax (simplified - using average state rate)
   */
  calculateStateTax(taxableIncome: number, state?: string): number {
    // Simplified calculation - in production, this would be more complex
    // Average US state income tax rate is about 5.5%
    const stateRate = 0.055;
    return taxableIncome * stateRate;
  }

  /**
   * Main tax calculation method
   */
  calculateTaxes(options: TaxCalculationOptions): TaxCalculationResult {
    const {
      annualIncome,
      filingStatus,
      dependents,
      state,
      ytdWithheld = 0,
    } = options;

    // Calculate taxable income
    const standardDeduction = this.standardDeductions[filingStatus] || this.standardDeductions['single'];
    const dependentDeduction = dependents * this.dependentExemption;
    const totalDeductions = standardDeduction + dependentDeduction;
    const taxableIncome = Math.max(0, annualIncome - totalDeductions);

    // Calculate federal income tax
    const federalResult = this.calculateFederalIncomeTax(taxableIncome, filingStatus);

    // Calculate FICA taxes
    const socialSecurity = this.calculateSocialSecurity(annualIncome);
    const medicare = this.calculateMedicare(annualIncome);

    // Calculate state tax
    const stateTax = this.calculateStateTax(taxableIncome, state);

    // Total tax
    const totalTax = federalResult.tax + socialSecurity + medicare + stateTax;

    // Calculate effective and marginal rates
    const effectiveRate = annualIncome > 0 ? totalTax / annualIncome : 0;

    // Marginal rate (simplified - using highest bracket rate)
    const highestBracket = this.federalBrackets[filingStatus]?.[this.federalBrackets[filingStatus].length - 1];
    const marginalRate = highestBracket?.rate || 0.37;

    return {
      federalIncomeTax: federalResult.tax,
      socialSecurity,
      medicare,
      stateTax,
      totalTax,
      effectiveRate,
      marginalRate,
      breakdown: {
        federal: {
          taxableIncome,
          tax: federalResult.tax,
          brackets: federalResult.brackets,
        },
        socialSecurity,
        medicare,
        state: stateTax,
      },
    };
  }
}

export default PayrollCalculationService;
