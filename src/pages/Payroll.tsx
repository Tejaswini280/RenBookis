import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  DollarSign,
  Download,
  FileText,
  TrendingUp,
  Clock,
  Users,
  AlertCircle,
  CheckCircle,
  Calculator,
  BarChart3,
  MapPin,
  CreditCard,
  Calendar,
  Receipt,
  PieChart,
  Award,
  Building,
  Globe,
  Briefcase,
  Info,
  RefreshCw
} from 'lucide-react';
import jsPDF from 'jspdf';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { createChartData, barChartOptions, lineChartOptions, doughnutChartOptions } from '../lib/chart-theme';
import { useRBAC } from '../hooks/useRBAC';
import { useTabUrlSync } from '../hooks/useTabUrlSync';
import { api } from '../lib/api';
import { format, parseISO, endOfMonth } from 'date-fns';
import { toast } from '../hooks/use-toast';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

interface PayrollRecord {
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

interface WorkTrackingSummary {
  period: string;
  totalSessions: number;
  totalHours: number;
  totalMinutes: number;
  sessions: Array<{
    date: string;
    startTime: string;
    endTime: string | null;
    duration: number | null;
    location: string;
    device: string;
  }>;
}

interface PayrollCalculation {
  baseSalary: number;
  hourlyWage: number;
  overtimePay: number;
  totalEarnings: number;
  workHours: {
    regularHours: number;
    overtimeHours: number;
    totalHours: number;
    workedDays: number;
    averageHoursPerDay: number;
  };
  period: string;
}

export const Payroll: React.FC = () => {
  const { canAction } = useRBAC();

  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(format(new Date(), 'yyyy-MM'));
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [employees, setEmployees] = useState<Array<{id: string, name: string, email: string}>>([]);
  // URL-synchronized tab state
  const { currentTab: activeTab, setTab: setActiveTab } = useTabUrlSync({
    defaultTab: 'records',
    validTabs: ['records', 'approvals', 'calculator', 'reports', 'ytd', 'taxes', 'direct-deposit', 'bulk-ops', 'self-service'],
    tabParam: 'tab'
  });

  // YTD Payroll state
  const [ytdData, setYtdData] = useState<any>(null);
  const [isLoadingYTD, setIsLoadingYTD] = useState(false);

  // Tax Calculations state
  const [taxData, setTaxData] = useState<any>(null);
  const [isLoadingTax, setIsLoadingTax] = useState(false);
  const [taxForm, setTaxForm] = useState({
    annualIncome: '',
    filingStatus: 'single',
    dependents: '0',
    state: '',
    ytdWithheld: '',
  });

  // Direct Deposit state
  const [directDepositData, setDirectDepositData] = useState<any[]>([]);
  const [isLoadingDirectDeposit, setIsLoadingDirectDeposit] = useState(false);
  const [showDirectDepositModal, setShowDirectDepositModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<any>(null);
  const [directDepositForm, setDirectDepositForm] = useState({
    employeeId: '',
    bankName: '',
    routingNumber: '',
    accountNumber: '',
    accountType: 'checking',
    accountHolderName: '',
    isPrimary: false,
  });

  // Bulk Operations state
  const [bulkStatusData, setBulkStatusData] = useState<any>(null);
  const [isLoadingBulkStatus, setIsLoadingBulkStatus] = useState(false);
  const [bulkGenerateForm, setBulkGenerateForm] = useState({
    period: format(new Date(), 'yyyy-MM'),
    employeeIds: [] as string[],
    options: {
      includeTaxes: true,
      includeInsurance: true,
      includeRetirement: true,
      autoApprove: false,
      defaultHourlyRate: '',
      overtimeRate: '1.5',
      maxRegularHours: '40',
    },
  });
  const [bulkApprovalForm, setBulkApprovalForm] = useState({
    payrollIds: [] as string[],
    status: 'Approved',
    notes: '',
  });
  const [bulkOperationResults, setBulkOperationResults] = useState<any>(null);
  const [isProcessingBulk, setIsProcessingBulk] = useState(false);

  // Employee Self-Service state
  const [selfServiceData, setSelfServiceData] = useState<any>(null);
  const [employeePayslips, setEmployeePayslips] = useState<any[]>([]);
  const [employeeTaxInfo, setEmployeeTaxInfo] = useState<any>(null);
  const [employeeDirectDeposit, setEmployeeDirectDeposit] = useState<any>(null);
  const [isLoadingSelfService, setIsLoadingSelfService] = useState(false);
  const [isLoadingPayslips, setIsLoadingPayslips] = useState(false);
  const [isLoadingTaxInfo, setIsLoadingTaxInfo] = useState(false);
  // Modal states
  const [showCalculationModal, setShowCalculationModal] = useState(false);
  const [showWorkSummaryModal, setShowWorkSummaryModal] = useState(false);
  const [calculationData, setCalculationData] = useState<PayrollCalculation | null>(null);
  const [workSummaryData, setWorkSummaryData] = useState<WorkTrackingSummary | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  // Form states for payroll creation
  const [payrollForm, setPayrollForm] = useState({
    employeeId: '',
    period: format(new Date(), 'yyyy-MM'),
    hourlyRate: '',
    overtimeRate: '1.5',
    includeTaxes: true,
    includeInsurance: true,
    includeRetirement: true,
  });

  // Manager approval state
  const [pendingPayroll, setPendingPayroll] = useState<PayrollRecord[]>([]);
  const [isLoadingPending, setIsLoadingPending] = useState(false);
  const [approvingPayrollId, setApprovingPayrollId] = useState<string | null>(null);

  // Request deduplication refs
  const pendingPayrollRequestRef = useRef<Promise<any> | null>(null);
  const isMountedRef = useRef(true);

  // Reports state
  const [payrollReport, setPayrollReport] = useState<any>(null);
  const [payrollAnalytics, setPayrollAnalytics] = useState<any>(null);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [reportFilters, setReportFilters] = useState({
    period: '',
    department: '',
    status: '',
    groupBy: 'employee',
  });

  const isAdmin = canAction('payroll:create');
  const isEmployee = !isAdmin && canAction('payroll:read');

  // Generate period options (last 12 months)
  const getPeriodOptions = () => {
    const options: Array<{ value: string; label: string }> = [];
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const value = format(date, 'yyyy-MM');
      if (seen.has(value)) continue; // ensure unique keys/values
      seen.add(value);
      const label = format(date, 'MMMM yyyy');
      options.push({ value, label });
    }
    return options;
  };

  const loadPayrollRecords = useCallback(async () => {
    setIsLoading(true);
    try {
      // Use back-compat mapped routes under /payroll (server maps to employees router)
      let endpoint = '/payroll/me';
      if (isAdmin) {
        endpoint = `/payroll${selectedEmployeeId ? `?employeeId=${selectedEmployeeId}` : ''}`;
      }

      const response = await api.get(endpoint);
      setPayrollRecords(response.payroll || []);
    } catch (error) {
      console.warn('Failed to load payroll records:', error);
      setPayrollRecords([]);
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, selectedEmployeeId]);

  const loadEmployees = useCallback(async () => {
    if (!isAdmin) return;

    try {
      const response = await api.get('/employees');
      setEmployees(response.employees || []);
    } catch (error) {
      console.warn('Failed to load employees:', error);
      setEmployees([]);
    }
  }, [isAdmin]);

  const loadPendingPayroll = useCallback(async () => {
    if (!canAction('payroll:approve')) return;

    // Prevent duplicate concurrent requests
    if (pendingPayrollRequestRef.current) {
      return;
    }

    setIsLoadingPending(true);
    try {
      const requestPromise = api.get('/payroll/pending-approval');
      pendingPayrollRequestRef.current = requestPromise;

      const response = await requestPromise;
      if (isMountedRef.current) {
        setPendingPayroll(response.payroll || []);
      }
    } catch (error) {
      console.warn('Failed to load pending payroll:', error);
      if (isMountedRef.current) {
        setPendingPayroll([]);
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoadingPending(false);
      }
      pendingPayrollRequestRef.current = null;
    }
  }, [canAction]);

  const loadPayrollReports = useCallback(async () => {
    setIsLoadingReports(true);
    try {
      const params = new URLSearchParams();
      if (reportFilters.period) params.append('period', reportFilters.period);
      if (reportFilters.department) params.append('department', reportFilters.department);
      if (reportFilters.status) params.append('status', reportFilters.status);
      if (reportFilters.groupBy) params.append('groupBy', reportFilters.groupBy);

      const response = await api.get(`/payroll/reports?${params}`);
      setPayrollReport(response);
    } catch (error) {
      console.warn('Failed to load payroll reports:', error);
      setPayrollReport(null);
    } finally {
      setIsLoadingReports(false);
    }
  }, [reportFilters]);

  const loadPayrollAnalytics = useCallback(async () => {
    setIsLoadingReports(true);
    try {
      const response = await api.get('/payroll/analytics');
      setPayrollAnalytics(response);
    } catch (error) {
      console.warn('Failed to load payroll analytics:', error);
      setPayrollAnalytics(null);
    } finally {
      setIsLoadingReports(false);
    }
  }, []);

  const loadYTDData = useCallback(async () => {
    setIsLoadingYTD(true);
    try {
      const year = new Date().getFullYear().toString();
      const employeeId = selectedEmployeeId || 'all';
      const response = await api.get(`/payroll/ytd/${employeeId}?year=${year}`);
      setYtdData(response);
    } catch (error) {
      console.warn('Failed to load YTD data:', error);
      setYtdData(null);
      toast('Failed to load YTD data', 'error');
    } finally {
      setIsLoadingYTD(false);
    }
  }, [selectedEmployeeId]);

  const loadDirectDepositAccounts = useCallback(async () => {
    setIsLoadingDirectDeposit(true);
    try {
      const response = await api.get('/direct-deposit');
      setDirectDepositData(response);
    } catch (error) {
      console.warn('Failed to load direct deposit accounts:', error);
      toast('Failed to load direct deposit accounts', 'error');
    } finally {
      setIsLoadingDirectDeposit(false);
    }
  }, []);

  const loadBulkStatus = useCallback(async () => {
    setIsLoadingBulkStatus(true);
    try {
      const response = await api.get('/payroll/bulk-status');
      setBulkStatusData(response);
    } catch (error) {
      console.warn('Failed to load bulk status:', error);
      toast('Failed to load bulk payroll status', 'error');
    } finally {
      setIsLoadingBulkStatus(false);
    }
  }, []);

  const loadEmployeeDashboard = useCallback(async () => {
    setIsLoadingSelfService(true);
    try {
      const response = await api.get('/payroll/my-dashboard');
      setSelfServiceData(response);
    } catch (error) {
      console.warn('Failed to load employee dashboard:', error);
      toast('Failed to load your payroll dashboard', 'error');
    } finally {
      setIsLoadingSelfService(false);
    }
  }, []);

  const loadEmployeePayslips = useCallback(async () => {
    setIsLoadingPayslips(true);
    try {
      const response = await api.get('/payroll/my-payslips');
      setEmployeePayslips(response.payslips);
    } catch (error) {
      console.warn('Failed to load employee payslips:', error);
      toast('Failed to load your payslips', 'error');
    } finally {
      setIsLoadingPayslips(false);
    }
  }, []);

  const loadEmployeeTaxInfo = useCallback(async () => {
    setIsLoadingTaxInfo(true);
    try {
      const response = await api.get('/payroll/my-tax-info');
      setEmployeeTaxInfo(response);
    } catch (error) {
      console.warn('Failed to load employee tax info:', error);
      toast('Failed to load your tax information', 'error');
    } finally {
      setIsLoadingTaxInfo(false);
    }
  }, []);

  const loadEmployeeDirectDeposit = useCallback(async () => {
    setIsLoadingDirectDeposit(true);
    try {
      const response = await api.get('/payroll/my-direct-deposit');
      setEmployeeDirectDeposit(response);
    } catch (error) {
      console.warn('Failed to load employee direct deposit:', error);
      toast('Failed to load your direct deposit information', 'error');
    } finally {
      setIsLoadingDirectDeposit(false);
    }
  }, []);

  useEffect(() => {
    loadPayrollRecords();
  }, [loadPayrollRecords]);

  useEffect(() => {
    if (isAdmin) {
      loadEmployees();
    }
  }, [isAdmin, loadEmployees]);

  useEffect(() => {
    if (canAction('payroll:approve')) {
      loadPendingPayroll();
    }
  }, [canAction, loadPendingPayroll]);

  // Load direct deposit accounts when component mounts
  useEffect(() => {
    loadDirectDepositAccounts();
    loadBulkStatus();
    if (!isAdmin) {
      loadEmployeeDashboard();
      loadEmployeePayslips();
      loadEmployeeTaxInfo();
      loadEmployeeDirectDeposit();
    }
  }, [loadDirectDepositAccounts, loadBulkStatus, loadEmployeeDashboard, loadEmployeePayslips, loadEmployeeTaxInfo, loadEmployeeDirectDeposit, isAdmin]);

  // Cleanup effect
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleCalculatePayroll = async () => {
    if (!payrollForm.employeeId || !payrollForm.period) {
      toast('Please select an employee and period', 'error');
      return;
    }

    setIsCalculating(true);
    try {
      const response = await api.post('/payroll/calculate', {
        employeeId: payrollForm.employeeId,
        period: payrollForm.period,
        hourlyRate: payrollForm.hourlyRate ? Number(payrollForm.hourlyRate) : undefined,
        overtimeRate: Number(payrollForm.overtimeRate),
      });

      setCalculationData(response);
      setShowCalculationModal(true);
      toast('Payroll calculated successfully', 'success');
    } catch (error: any) {
      console.error('Failed to calculate payroll:', error);
      toast(error.response?.data?.message || 'Failed to calculate payroll', 'error');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleViewWorkSummary = async (employeeId: string, period: string) => {
    try {
      const response = await api.get(`/work-tracking-summary/${employeeId}?period=${period}`);
      setWorkSummaryData(response);
      setShowWorkSummaryModal(true);
    } catch (error: any) {
      console.error('Failed to load work summary:', error);
      toast('Failed to load work tracking summary', 'error');
    }
  };

  const handleCreatePayroll = async () => {
    if (!calculationData) return;

    try {
      console.log(calculationData);
      const payrollData = {
        employeeId: payrollForm.employeeId,
        period: calculationData.period,
        grossPay: calculationData.totalEarnings,
        taxes: payrollForm.includeTaxes ? Math.round(calculationData.totalEarnings * 0.25 * 100) / 100 : 0, // 25% tax estimate
        insurance: payrollForm.includeInsurance ? Math.round(calculationData.totalEarnings * 0.08 * 100) / 100 : 0, // 8% insurance
        retirement: payrollForm.includeRetirement ? Math.round(calculationData.totalEarnings * 0.05 * 100) / 100 : 0, // 5% retirement
        other: 0,
        netPay: calculationData.totalEarnings,
        status: 'Draft',
        payDate: format(endOfMonth(parseISO(calculationData.period + '-01')), 'yyyy-MM-dd'),
      };

      await api.post('/payroll', payrollData);
      toast('Payroll record created successfully', 'success');
      setShowCalculationModal(false);
      loadPayrollRecords();
    } catch (error: any) {
      console.error('Failed to create payroll:', error);
      toast('Failed to create payroll record', 'error');
    }
  };

  const handlePayrollApproval = async (payrollId: string, status: 'Approved' | 'Rejected', notes?: string) => {
    setApprovingPayrollId(payrollId);
    try {
      await api.patch(`/payroll/${payrollId}/status`, { status, notes });
      toast(`Payroll ${status.toLowerCase()} successfully`, 'success');
      loadPendingPayroll();
      if (isAdmin) loadPayrollRecords();
    } catch (error: any) {
      console.error('Failed to update payroll status:', error);
      toast('Failed to update payroll status', 'error');
    } finally {
      setApprovingPayrollId(null);
    }
  };

  const calculateTaxes = useCallback(async () => {
    if (!taxForm.annualIncome) {
      toast('Please enter annual income', 'error');
      return;
    }

    setIsLoadingTax(true);
    try {
      const response = await api.post('/payroll/calculate-taxes', {
        annualIncome: Number(taxForm.annualIncome),
        filingStatus: taxForm.filingStatus,
        dependents: Number(taxForm.dependents),
        state: taxForm.state || undefined,
        ytdWithheld: taxForm.ytdWithheld ? Number(taxForm.ytdWithheld) : undefined,
      });
      setTaxData(response);
      toast('Tax calculation completed', 'success');
    } catch (error: any) {
      console.warn('Failed to calculate taxes:', error);
      toast('Failed to calculate taxes', 'error');
    } finally {
      setIsLoadingTax(false);
    }
  }, [taxForm]);


  const downloadEmployeePayslip = useCallback(async (payrollId: string) => {
    try {
      await handleDownloadPayslip(payrollId);
      toast('Payslip downloaded successfully', 'success');
    } catch (error) {
      console.warn('Failed to download payslip:', error);
      toast('Failed to download payslip', 'error');
    }
  }, []);

  const generateBulkPayroll = useCallback(async () => {
    if (!bulkGenerateForm.period) {
      toast('Please select a period', 'error');
      return;
    }

    setIsProcessingBulk(true);
    try {
      const payload = {
        period: bulkGenerateForm.period,
        employeeIds: bulkGenerateForm.employeeIds.length > 0 ? bulkGenerateForm.employeeIds : undefined,
        options: {
          ...bulkGenerateForm.options,
          defaultHourlyRate: bulkGenerateForm.options.defaultHourlyRate ? Number(bulkGenerateForm.options.defaultHourlyRate) : undefined,
          overtimeRate: Number(bulkGenerateForm.options.overtimeRate),
          maxRegularHours: Number(bulkGenerateForm.options.maxRegularHours),
        },
      };

      const response = await api.post('/payroll/bulk-generate', payload);
      setBulkOperationResults(response);

      toast(`Bulk payroll generation completed: ${response.summary.success} successful, ${response.summary.errors} errors`, 'success');
      loadBulkStatus();
      loadPayrollRecords();
    } catch (error: any) {
      console.warn('Failed to generate bulk payroll:', error);
      toast('Failed to generate bulk payroll', 'error');
    } finally {
      setIsProcessingBulk(false);
    }
  }, [bulkGenerateForm, loadBulkStatus, loadPayrollRecords]);

  const approveBulkPayroll = useCallback(async () => {
    if (bulkApprovalForm.payrollIds.length === 0) {
      toast('Please select payroll records to approve', 'error');
      return;
    }

    setIsProcessingBulk(true);
    try {
      const response = await api.post('/payroll/bulk-approve', {
        payrollIds: bulkApprovalForm.payrollIds,
        status: bulkApprovalForm.status,
        notes: bulkApprovalForm.notes,
      });

      setBulkOperationResults(response);
      toast(`Bulk approval completed: ${response.summary.success} successful, ${response.summary.errors} errors`, 'success');
      loadBulkStatus();
      loadPayrollRecords();
      setBulkApprovalForm({ ...bulkApprovalForm, payrollIds: [] });
    } catch (error: any) {
      console.warn('Failed to approve bulk payroll:', error);
      toast('Failed to approve bulk payroll', 'error');
    } finally {
      setIsProcessingBulk(false);
    }
  }, [bulkApprovalForm, loadBulkStatus, loadPayrollRecords]);

  const selectAllPayrollsForApproval = useCallback((period: string, status: string) => {
    const payrollIds = bulkStatusData?.recentPayrolls
      ?.filter((p: any) => p.period === period && p.status === status)
      ?.map((p: any) => p.id) || [];

    setBulkApprovalForm({ ...bulkApprovalForm, payrollIds });
  }, [bulkStatusData, bulkApprovalForm]);

  const saveDirectDepositAccount = useCallback(async () => {
    if (!directDepositForm.employeeId || !directDepositForm.bankName ||
        !directDepositForm.routingNumber || !directDepositForm.accountNumber ||
        !directDepositForm.accountHolderName) {
      toast('Please fill in all required fields', 'error');
      return;
    }

    try {
      if (editingAccount) {
        // Update existing account
        await api.patch(`/direct-deposit/${editingAccount.id}`, directDepositForm);
        toast('Direct deposit account updated', 'success');
      } else {
        // Create new account
        await api.post('/direct-deposit', directDepositForm);
        toast('Direct deposit account added', 'success');
      }

      setShowDirectDepositModal(false);
      setEditingAccount(null);
      setDirectDepositForm({
        employeeId: '',
        bankName: '',
        routingNumber: '',
        accountNumber: '',
        accountType: 'checking',
        accountHolderName: '',
        isPrimary: false,
      });
      loadDirectDepositAccounts();
    } catch (error: any) {
      console.warn('Failed to save direct deposit account:', error);
      toast('Failed to save direct deposit account', 'error');
    }
  }, [directDepositForm, editingAccount, loadDirectDepositAccounts]);

  const deleteDirectDepositAccount = useCallback(async (accountId: string) => {
    if (!confirm('Are you sure you want to delete this direct deposit account?')) return;

    try {
      await api.delete(`/direct-deposit/${accountId}`);
      toast('Direct deposit account deleted', 'success');
      loadDirectDepositAccounts();
    } catch (error: any) {
      console.warn('Failed to delete direct deposit account:', error);
      toast('Failed to delete direct deposit account', 'error');
    }
  }, [loadDirectDepositAccounts]);

  const editDirectDepositAccount = useCallback((account: any) => {
    setEditingAccount(account);
    setDirectDepositForm({
      employeeId: account.employeeId,
      bankName: account.bankName,
      routingNumber: '', // Don't show the masked value
      accountNumber: '', // Don't show the masked value
      accountType: account.accountType,
      accountHolderName: account.accountHolderName,
      isPrimary: account.isPrimary,
    });
    setShowDirectDepositModal(true);
  }, []);

  const handleDownloadPayslip = async (payrollId: string) => {
    try {
      const response = await api.get(`/payroll/payslip/${payrollId}`);
      const payslipData = response;

      // Generate PDF payslip using jsPDF
      const pdf = new jsPDF();

      // Company Header
      pdf.setFontSize(20);
      pdf.setFont('helvetica', 'bold');
      pdf.text('PAYSLIP', 105, 20, { align: 'center' });

      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.text('RenBooks Inc.', 105, 30, { align: 'center' });
      pdf.text('123 Business Street, Suite 100', 105, 35, { align: 'center' });
      pdf.text('Business City, ST 12345', 105, 40, { align: 'center' });

      // Employee Information
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Employee Information', 20, 60);

      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Name: ${payslipData.employee?.name || 'N/A'}`, 20, 70);
      pdf.text(`Employee ID: ${payslipData.employee?.id || 'N/A'}`, 20, 75);
      pdf.text(`Department: ${payslipData.employee?.department || 'N/A'}`, 20, 80);
      pdf.text(`Position: ${payslipData.employee?.position || 'N/A'}`, 20, 85);
      pdf.text(`Email: ${payslipData.employee?.email || 'N/A'}`, 20, 90);

      // Pay Period Information
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Pay Period Information', 20, 110);

      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Period: ${payslipData.period || 'N/A'}`, 20, 120);
      pdf.text(`Pay Date: ${payslipData.payDate ? format(parseISO(payslipData.payDate), 'MMMM d, yyyy') : 'N/A'}`, 20, 125);
      pdf.text(`Status: ${payslipData.status || 'N/A'}`, 20, 130);

      // Earnings Section
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Earnings', 20, 150);

      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      let yPos = 160;

      if (payslipData.earnings) {
        pdf.text(`Gross Pay: ${formatCurrency(payslipData.earnings.grossPay || 0)}`, 20, yPos);
        yPos += 5;
        pdf.text(`Base Salary: ${formatCurrency(payslipData.earnings.baseSalary || 0)}`, 20, yPos);
        yPos += 5;
        pdf.text(`Overtime: ${formatCurrency(payslipData.earnings.overtime || 0)}`, 20, yPos);
        yPos += 10;
      }

      // Deductions Section
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Deductions', 20, yPos);

      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      yPos += 10;

      if (payslipData.deductions) {
        pdf.text(`Federal Income Tax: ${formatCurrency(payslipData.deductions.taxes || 0)}`, 20, yPos);
        yPos += 5;
        pdf.text(`Social Security: ${formatCurrency((payslipData.deductions.taxes || 0) * 0.062)}`, 20, yPos);
        yPos += 5;
        pdf.text(`Medicare: ${formatCurrency((payslipData.deductions.taxes || 0) * 0.0145)}`, 20, yPos);
        yPos += 5;
        pdf.text(`Insurance: ${formatCurrency(payslipData.deductions.insurance || 0)}`, 20, yPos);
        yPos += 5;
        pdf.text(`Retirement: ${formatCurrency(payslipData.deductions.retirement || 0)}`, 20, yPos);
        yPos += 5;
        pdf.text(`Other: ${formatCurrency(payslipData.deductions.other || 0)}`, 20, yPos);
        yPos += 10;

        pdf.setFont('helvetica', 'bold');
        pdf.text(`Total Deductions: ${formatCurrency(payslipData.deductions.total || 0)}`, 20, yPos);
        yPos += 10;
      }

      // Net Pay
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(0, 128, 0); // Green color
      pdf.text(`NET PAY: ${formatCurrency(payslipData.netPay || 0)}`, 20, yPos);

      // Footer
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(0, 0, 0); // Black color
      const footerY = pdf.internal.pageSize.height - 20;
      pdf.text(`Generated on: ${format(new Date(), 'MMMM d, yyyy HH:mm')}`, 20, footerY);
      pdf.text('This is an official payslip. Please retain for your records.', 20, footerY + 5);
      pdf.text('For questions about your pay, contact HR at hr@renbooks.com', 20, footerY + 10);

      // Download the PDF
      pdf.save(`payslip-${payslipData.employee?.name || 'employee'}-${payslipData.period || 'period'}.pdf`);

      toast('Payslip PDF downloaded successfully', 'success');
    } catch (error: any) {
      console.error('Failed to download payslip:', error);
      toast('Failed to download payslip', 'error');
    }
  };

  const handleExportPayroll = () => {
    const params = new URLSearchParams();
    if (reportFilters.period) params.append('period', reportFilters.period);
    if (reportFilters.department) params.append('department', reportFilters.department);
    if (reportFilters.status) params.append('status', reportFilters.status);

    // For now, just show a message. In production, this would use the actual API endpoint
    toast('Export functionality will be implemented with the API endpoint', 'info');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Chart data preparation functions
  const preparePayrollTrendsChart = () => {
    if (!payrollAnalytics?.monthlyTrends) return null;

    const sortedTrends = [...payrollAnalytics.monthlyTrends].sort((a: any, b: any) => a.period.localeCompare(b.period));

    return createChartData(
      sortedTrends.map(item => item.period),
      [
        {
          label: 'Total Gross Pay',
          data: sortedTrends.map(item => Number(item.totalGrossPay)),
          type: 'line' as const,
          colorIndex: 0,
          fill: true,
          useGradient: true,
        },
        {
          label: 'Total Net Pay',
          data: sortedTrends.map(item => Number(item.totalNetPay)),
          type: 'line' as const,
          colorIndex: 1,
          fill: false,
        }
      ]
    );
  };

  const prepareDepartmentBreakdownChart = () => {
    if (!payrollAnalytics?.departmentComparison) return null;

    return createChartData(
      payrollAnalytics.departmentComparison.map((item: any) => item.department),
      [
        {
          label: 'Average Gross Pay',
          data: payrollAnalytics.departmentComparison.map((item: any) => Number(item.averageGrossPay)),
          type: 'bar' as const,
          colorIndex: 0,
        }
      ]
    );
  };

  const preparePayrollCompositionChart = () => {
    if (!payrollAnalytics?.topEarners) return null;

    const earners = payrollAnalytics.topEarners.slice(0, 10);
    return createChartData(
      earners.map((earner: any) => earner.employeeName),
      [
        {
          label: 'Gross Pay',
          data: earners.map((earner: any) => Number(earner.grossPay)),
          type: 'bar' as const,
          colorIndex: 2,
        }
      ]
    );
  };

  const preparePayrollTypeDistribution = () => {
    // Calculate distribution of payroll components from current records
    const records = payrollRecords.slice(-50); // Last 50 records for analysis

    const totals = records.reduce(
      (acc, record) => {
        acc.grossPay += record.grossPay;
        acc.netPay += record.netPay;
        acc.deductions += (record.taxes + record.insurance + record.retirement + record.other);
        return acc;
      },
      { grossPay: 0, netPay: 0, deductions: 0 }
    );

    const labels = ['Net Pay', 'Taxes & Deductions'];
    const data = [totals.netPay, totals.deductions];

    return {
      labels,
      datasets: [{
        label: 'Payroll Distribution',
        data,
        backgroundColor: ['#10b981', '#ef4444'],
        borderColor: ['#10b981', '#ef4444'],
        borderWidth: 2,
      }]
    };
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      'Draft': { variant: 'secondary' as const, icon: FileText },
      'Pending': { variant: 'secondary' as const, icon: Clock },
      'Approved': { variant: 'success' as const, icon: CheckCircle },
      'Paid': { variant: 'success' as const, icon: CheckCircle },
      'Rejected': { variant: 'danger' as const, icon: AlertCircle },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Draft;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant}>
        <Icon className="h-3 w-3 mr-1" />
        {status}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Payroll</h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
            {isEmployee ? 'View your payslips and earnings' : 'Manage employee payroll and compensation'}
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <Select
              value={selectedEmployeeId}
              onValueChange={setSelectedEmployeeId}
              options={[
                { value: '', label: 'All Employees' },
                ...employees.map(emp => ({ value: emp.id, label: `${emp.name} (${emp.email})` }))
              ]}
              className="w-64"
              placeholder="Select Employee"
            />
            <Select
              value={selectedPeriod}
              onValueChange={setSelectedPeriod}
              options={getPeriodOptions()}
              className="w-40"
            />
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}  className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-1">
          <TabsTrigger value="records" className="text-xs sm:text-sm">
            <FileText className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            Records
          </TabsTrigger>
          {canAction('payroll:approve') && (
            <TabsTrigger value="approvals" className="text-xs sm:text-sm">
              <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              Approvals ({pendingPayroll.length})
            </TabsTrigger>
          )}
          {isAdmin && (
            <TabsTrigger value="calculator" className="text-xs sm:text-sm">
              <Calculator className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              Calculator
            </TabsTrigger>
          )}
          <TabsTrigger value="reports" className="text-xs sm:text-sm">
            <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            Reports
          </TabsTrigger>
          <TabsTrigger value="ytd" className="text-xs sm:text-sm">
            <Calendar className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            YTD
          </TabsTrigger>
          <TabsTrigger value="taxes" className="text-xs sm:text-sm">
            <Receipt className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            Taxes
          </TabsTrigger>
          <TabsTrigger value="direct-deposit" className="text-xs sm:text-sm">
            <CreditCard className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            Direct Deposit
          </TabsTrigger>
          <TabsTrigger value="bulk-ops" className="text-xs sm:text-sm">
            <Briefcase className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            Bulk Ops
          </TabsTrigger>
          {!isAdmin && (
            <TabsTrigger value="self-service" className="text-xs sm:text-sm">
              <Award className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              My Pay
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="records" className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Total Gross Pay
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatCurrency(payrollRecords.reduce((sum, p) => sum + p.grossPay, 0))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Total Net Pay
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(payrollRecords.reduce((sum, p) => sum + p.netPay, 0))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Pending Records
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                  {payrollRecords.filter(p => p.status === 'Pending' || p.status === 'Draft').length}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Total Records
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {payrollRecords.length}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payroll Records Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Payroll Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : payrollRecords.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No payroll records found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {payrollRecords.map((record) => (
                    <div key={record.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="font-medium text-gray-900 dark:text-gray-100">
                            {record.employeeName}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Period: {format(parseISO(record.period + '-01'), 'MMMM yyyy')}
                          </p>
                        </div>
                        <div className="text-right">
                          {getStatusBadge(record.status)}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">Gross Pay</div>
                          <div className="text-gray-600 dark:text-gray-400">
                            {formatCurrency(record.grossPay)}
                          </div>
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">Net Pay</div>
                          <div className="text-green-600 dark:text-green-400 font-medium">
                            {formatCurrency(record.netPay)}
                          </div>
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">Pay Date</div>
                          <div className="text-gray-600 dark:text-gray-400">
                            {format(parseISO(record.payDate), 'MMM d, yyyy')}
                          </div>
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 dark:text-gray-100">Deductions</div>
                          <div className="text-red-600 dark:text-red-400">
                            {formatCurrency(record.taxes + record.insurance + record.retirement + record.other)}
                          </div>
                        </div>
                      </div>

                        {canAction('payroll:read') && (
                          <div className="mt-4 flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewWorkSummary(record.employeeId, record.period)}
                            >
                              <Clock className="h-4 w-4 mr-1" />
                              View Work Summary
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownloadPayslip(record.id)}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Download Payslip
                            </Button>
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {canAction('payroll:approve') && (
          <TabsContent value="approvals" className="space-y-6">
            {/* Pending Approvals Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Pending Approvals
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                    {pendingPayroll.length}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Total Amount Pending
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {formatCurrency(pendingPayroll.reduce((sum, p) => sum + p.netPay, 0))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Employees Awaiting
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {new Set(pendingPayroll.map(p => p.employeeId)).size}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Pending Payroll List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  Payroll Awaiting Approval
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingPending ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : pendingPayroll.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-300" />
                    <p>No payroll records pending approval</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingPayroll.map((record) => (
                      <div key={record.id} className="border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 bg-yellow-50 dark:bg-yellow-900/10">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="font-medium text-gray-900 dark:text-gray-100">
                              {record.employeeName}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Period: {format(parseISO(record.period + '-01'), 'MMMM yyyy')}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Department: {(record as any).employee?.department || 'N/A'}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-green-600 dark:text-green-400">
                              {formatCurrency(record.netPay)}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              Gross: {formatCurrency(record.grossPay)}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">Taxes</div>
                            <div className="text-red-600 dark:text-red-400">
                              {formatCurrency(record.taxes)}
                            </div>
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">Insurance</div>
                            <div className="text-red-600 dark:text-red-400">
                              {formatCurrency(record.insurance)}
                            </div>
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">Retirement</div>
                            <div className="text-red-600 dark:text-red-400">
                              {formatCurrency(record.retirement)}
                            </div>
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">Pay Date</div>
                            <div className="text-gray-600 dark:text-gray-400">
                              {format(parseISO(record.payDate), 'MMM d, yyyy')}
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handlePayrollApproval(record.id, 'Approved')}
                            disabled={approvingPayrollId === record.id}
                            className="bg-green-600 hover:bg-green-700 text-white"
                          >
                            {approvingPayrollId === record.id ? (
                              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                            ) : (
                              <CheckCircle className="h-4 w-4 mr-1" />
                            )}
                            Approve
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => handlePayrollApproval(record.id, 'Rejected')}
                            disabled={approvingPayrollId === record.id}
                          >
                            <AlertCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewWorkSummary(record.employeeId, record.period)}
                          >
                            <Clock className="h-4 w-4 mr-1" />
                            View Work Summary
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="calculator" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Payroll Calculator
                </CardTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Calculate payroll based on work tracking data
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="calcEmployee">Employee</Label>
                    <Select
                      id="calcEmployee"
                      value={payrollForm.employeeId}
                      onValueChange={(value) => setPayrollForm({ ...payrollForm, employeeId: value })}
                      options={employees.map(emp => ({ value: emp.id, label: `${emp.name} (${emp.email})` }))}
                      placeholder="Select employee"
                    />
                  </div>

                  <div>
                    <Label htmlFor="calcPeriod">Period</Label>
                    <Select
                      id="calcPeriod"
                      value={payrollForm.period}
                      onValueChange={(value) => setPayrollForm({ ...payrollForm, period: value })}
                      options={getPeriodOptions()}
                    />
                  </div>

                  <div>
                    <Label htmlFor="hourlyRate">Hourly Rate (optional)</Label>
                    <Input
                      id="hourlyRate"
                      type="number"
                      step="0.01"
                      value={payrollForm.hourlyRate}
                      onChange={(e) => setPayrollForm({ ...payrollForm, hourlyRate: e.target.value })}
                      placeholder="Leave empty to use employee salary"
                    />
                  </div>

                  <div>
                    <Label htmlFor="overtimeRate">Overtime Multiplier</Label>
                    <Input
                      id="overtimeRate"
                      type="number"
                      step="0.1"
                      value={payrollForm.overtimeRate}
                      onChange={(e) => setPayrollForm({ ...payrollForm, overtimeRate: e.target.value })}
                      placeholder="1.5"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={payrollForm.includeTaxes}
                      onChange={(e) => setPayrollForm({ ...payrollForm, includeTaxes: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Include estimated taxes (25%)</span>
                  </label>

                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={payrollForm.includeInsurance}
                      onChange={(e) => setPayrollForm({ ...payrollForm, includeInsurance: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Include insurance (8%)</span>
                  </label>

                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={payrollForm.includeRetirement}
                      onChange={(e) => setPayrollForm({ ...payrollForm, includeRetirement: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Include retirement (5%)</span>
                  </label>
                </div>

                <Button
                  onClick={handleCalculatePayroll}
                  disabled={!payrollForm.employeeId || !payrollForm.period || isCalculating}
                  className="w-full"
                >
                  {isCalculating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                      Calculating...
                    </>
                  ) : (
                    <>
                      <Calculator className="h-4 w-4 mr-2" />
                      Calculate Payroll
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        )}
        {isAdmin && (
        <TabsContent value="reports" className="space-y-6">
          {/* Report Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Payroll Reports & Analytics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <Label htmlFor="reportPeriod">Period</Label>
                  <Select
                    id="reportPeriod"
                    value={reportFilters.period}
                    onValueChange={(value) => setReportFilters({ ...reportFilters, period: value })}
                    options={[{ value: '', label: 'All Periods' }, ...getPeriodOptions()]}
                  />
                </div>

                <div>
                  <Label htmlFor="reportDepartment">Department</Label>
                  <Select
                    id="reportDepartment"
                    value={reportFilters.department}
                    onValueChange={(value) => setReportFilters({ ...reportFilters, department: value })}
                    options={[
                      { value: '', label: 'All Departments' },
                      { value: 'Engineering', label: 'Engineering' },
                      { value: 'Sales', label: 'Sales' },
                      { value: 'Marketing', label: 'Marketing' },
                      { value: 'HR', label: 'HR' },
                      { value: 'Finance', label: 'Finance' },
                    ]}
                  />
                </div>

                <div>
                  <Label htmlFor="reportStatus">Status</Label>
                  <Select
                    id="reportStatus"
                    value={reportFilters.status}
                    onValueChange={(value) => setReportFilters({ ...reportFilters, status: value })}
                    options={[
                      { value: '', label: 'All Statuses' },
                      { value: 'Draft', label: 'Draft' },
                      { value: 'Pending', label: 'Pending' },
                      { value: 'Approved', label: 'Approved' },
                      { value: 'Paid', label: 'Paid' },
                    ]}
                  />
                </div>

                <div>
                  <Label htmlFor="reportGroupBy">Group By</Label>
                  <Select
                    id="reportGroupBy"
                    value={reportFilters.groupBy}
                    onValueChange={(value) => setReportFilters({ ...reportFilters, groupBy: value })}
                    options={[
                      { value: 'employee', label: 'Employee' },
                      { value: 'department', label: 'Department' },
                      { value: 'period', label: 'Period' },
                    ]}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={loadPayrollReports} disabled={isLoadingReports}>
                  {isLoadingReports ? 'Loading...' : 'Generate Report'}
                </Button>
                <Button variant="secondary" onClick={loadPayrollAnalytics} disabled={isLoadingReports}>
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Load Analytics
                </Button>
                <Button variant="secondary" onClick={handleExportPayroll}>
                  <Download className="h-4 w-4 mr-2" />
                  Export to CSV
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Report Results */}
          {payrollReport && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Records</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {payrollReport.summary.totalRecords}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Gross Pay</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {formatCurrency(payrollReport.summary.totalGrossPay)}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Net Pay</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {formatCurrency(payrollReport.summary.totalNetPay)}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Gross Pay</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                      {formatCurrency(payrollReport.summary.averageGrossPay)}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Department Breakdown */}
              {payrollReport.departmentBreakdown && (
                <Card>
                  <CardHeader>
                    <CardTitle>Department Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {payrollReport.departmentBreakdown.map((dept: any) => (
                        <div key={dept.department} className="flex items-center justify-between p-4 border rounded-lg">
                          <div>
                            <h3 className="font-medium">{dept.department}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {dept.count} employees
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="font-medium">{formatCurrency(dept.averageGrossPay)}</div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">avg gross pay</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Analytics */}
          {payrollAnalytics && (
            <div className="space-y-6">
              {/* Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Monthly Trends Chart */}
                {preparePayrollTrendsChart() && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        Monthly Payroll Trends
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-80">
                        <Line
                          data={preparePayrollTrendsChart()!}
                          options={{
                            ...lineChartOptions,
                            plugins: {
                              ...lineChartOptions.plugins,
                              tooltip: {
                                ...lineChartOptions.plugins?.tooltip,
                                callbacks: {
                                  label: (context) => {
                                    return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
                                  }
                                }
                              }
                            }
                          }}
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Payroll Distribution */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <PieChart className="h-5 w-5" />
                      Payroll Distribution
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-80 flex items-center justify-center">
                      <Doughnut
                        data={preparePayrollTypeDistribution()}
                        options={{
                          ...doughnutChartOptions,
                          plugins: {
                            ...doughnutChartOptions.plugins,
                            tooltip: {
                              callbacks: {
                                label: (context) => {
                                  const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
                                  const percentage = ((context.parsed / total) * 100).toFixed(1);
                                  return `${context.label}: ${formatCurrency(context.parsed)} (${percentage}%)`;
                                }
                              }
                            }
                          }
                        }}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Department Breakdown */}
                {prepareDepartmentBreakdownChart() && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Building className="h-5 w-5" />
                        Department Comparison
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-80">
                        <Bar
                          data={prepareDepartmentBreakdownChart()!}
                          options={{
                            ...barChartOptions,
                            plugins: {
                              ...barChartOptions.plugins,
                              tooltip: {
                                callbacks: {
                                  label: (context) => {
                                    return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
                                  }
                                }
                              }
                            }
                          }}
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Top Earners Chart */}
                {preparePayrollCompositionChart() && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Award className="h-5 w-5" />
                        Top Earners (Latest Period)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-80">
                        <Bar
                          data={preparePayrollCompositionChart()!}
                          options={{
                            ...barChartOptions,
                            plugins: {
                              ...barChartOptions.plugins,
                              tooltip: {
                                callbacks: {
                                  label: (context) => {
                                    return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
                                  }
                                }
                              }
                            }
                          }}
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Detailed Analytics Tables */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Monthly Trends Table */}
                <Card>
                  <CardHeader>
                    <CardTitle>Monthly Trends Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {payrollAnalytics.monthlyTrends
                        ?.sort((a: any, b: any) => b.period.localeCompare(a.period))
                        .slice(0, 12)
                        .map((month: any) => (
                        <div key={month.period} className="flex items-center justify-between p-3 border rounded">
                          <div>
                            <div className="font-medium">{month.period}</div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              {month.recordCount} employees
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium">{formatCurrency(month.totalGrossPay)}</div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              Avg: {formatCurrency(month.averageGrossPay)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Top Earners Table */}
                <Card>
                  <CardHeader>
                    <CardTitle>Top Earners Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {payrollAnalytics.topEarners?.slice(0, 10).map((earner: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 border rounded">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center text-sm font-medium">
                              {index + 1}
                            </div>
                            <div>
                              <div className="font-medium">{earner.employeeName}</div>
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                {earner.department} • {earner.position}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium">{formatCurrency(earner.grossPay)}</div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              Net: {formatCurrency(earner.netPay)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </TabsContent>
        )}

        {/* Bulk Operations Tab */}
        <TabsContent value="bulk-ops" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bulk Status Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Payroll Status Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingBulkStatus ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : bulkStatusData ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">{bulkStatusData.summary?.total || 0}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Total Payrolls</div>
                      </div>
                      <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">{bulkStatusData.summary?.Approved || 0}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Approved</div>
                      </div>
                      <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                        <div className="text-2xl font-bold text-yellow-600">{bulkStatusData.summary?.Pending || 0}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Pending</div>
                      </div>
                      <div className="text-center p-4 bg-gray-50 dark:bg-gray-900/20 rounded-lg">
                        <div className="text-2xl font-bold text-gray-600">{bulkStatusData.summary?.Draft || 0}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Draft</div>
                      </div>
                    </div>

                    <Button onClick={loadBulkStatus} variant="secondary" className="w-full">
                      Refresh Status
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Briefcase className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p className="text-gray-500">Unable to load payroll status</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Bulk Generation */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Bulk Payroll Generation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="bulkPeriod">Period</Label>
                    <Select
                      id="bulkPeriod"
                      value={bulkGenerateForm.period}
                      onValueChange={(value) => setBulkGenerateForm({ ...bulkGenerateForm, period: value })}
                      options={getPeriodOptions()}
                    />
                  </div>
                  <div>
                    <Label htmlFor="bulkHourlyRate">Default Hourly Rate (optional)</Label>
                    <Input
                      id="bulkHourlyRate"
                      type="number"
                      step="0.01"
                      value={bulkGenerateForm.options.defaultHourlyRate}
                      onChange={(e) => setBulkGenerateForm({
                        ...bulkGenerateForm,
                        options: { ...bulkGenerateForm.options, defaultHourlyRate: e.target.value }
                      })}
                      placeholder="Leave empty to use employee salary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="bulkOvertimeRate">Overtime Rate</Label>
                    <Input
                      id="bulkOvertimeRate"
                      type="number"
                      step="0.1"
                      value={bulkGenerateForm.options.overtimeRate}
                      onChange={(e) => setBulkGenerateForm({
                        ...bulkGenerateForm,
                        options: { ...bulkGenerateForm.options, overtimeRate: e.target.value }
                      })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="bulkMaxHours">Max Regular Hours/Week</Label>
                    <Input
                      id="bulkMaxHours"
                      type="number"
                      value={bulkGenerateForm.options.maxRegularHours}
                      onChange={(e) => setBulkGenerateForm({
                        ...bulkGenerateForm,
                        options: { ...bulkGenerateForm.options, maxRegularHours: e.target.value }
                      })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={bulkGenerateForm.options.includeTaxes}
                      onChange={(e) => setBulkGenerateForm({
                        ...bulkGenerateForm,
                        options: { ...bulkGenerateForm.options, includeTaxes: e.target.checked }
                      })}
                      className="rounded"
                    />
                    <span className="text-sm">Include estimated taxes (25%)</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={bulkGenerateForm.options.includeInsurance}
                      onChange={(e) => setBulkGenerateForm({
                        ...bulkGenerateForm,
                        options: { ...bulkGenerateForm.options, includeInsurance: e.target.checked }
                      })}
                      className="rounded"
                    />
                    <span className="text-sm">Include insurance (8%)</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={bulkGenerateForm.options.includeRetirement}
                      onChange={(e) => setBulkGenerateForm({
                        ...bulkGenerateForm,
                        options: { ...bulkGenerateForm.options, includeRetirement: e.target.checked }
                      })}
                      className="rounded"
                    />
                    <span className="text-sm">Include retirement (5%)</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={bulkGenerateForm.options.autoApprove}
                      onChange={(e) => setBulkGenerateForm({
                        ...bulkGenerateForm,
                        options: { ...bulkGenerateForm.options, autoApprove: e.target.checked }
                      })}
                      className="rounded"
                    />
                    <span className="text-sm">Auto-approve generated payroll</span>
                  </label>
                </div>

                <Button
                  onClick={generateBulkPayroll}
                  disabled={isProcessingBulk}
                  className="w-full"
                >
                  {isProcessingBulk ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                      Generating Bulk Payroll...
                    </>
                  ) : (
                    <>
                      <Calculator className="h-4 w-4 mr-2" />
                      Generate Bulk Payroll
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Bulk Approval */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Bulk Approval
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <Label>Quick Select by Period & Status:</Label>
                  {bulkStatusData?.periods?.slice(0, 3).map((periodData: any) => (
                    <div key={periodData.period} className="flex gap-2">
                      <span className="text-sm font-medium w-20">{periodData.period}:</span>
                      {periodData.pending > 0 && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => selectAllPayrollsForApproval(periodData.period, 'Pending')}
                        >
                          {periodData.pending} Pending
                        </Button>
                      )}
                      {periodData.draft > 0 && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => selectAllPayrollsForApproval(periodData.period, 'Draft')}
                        >
                          {periodData.draft} Draft
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                <div>
                  <Label htmlFor="bulkApprovalStatus">Approval Action</Label>
                  <Select
                    id="bulkApprovalStatus"
                    value={bulkApprovalForm.status}
                    onValueChange={(value) => setBulkApprovalForm({ ...bulkApprovalForm, status: value })}
                    options={[
                      { value: 'Approved', label: 'Approve Selected' },
                      { value: 'Rejected', label: 'Reject Selected' },
                    ]}
                  />
                </div>

                <div>
                  <Label htmlFor="bulkApprovalNotes">Notes (optional)</Label>
                  <Input
                    id="bulkApprovalNotes"
                    value={bulkApprovalForm.notes}
                    onChange={(e) => setBulkApprovalForm({ ...bulkApprovalForm, notes: e.target.value })}
                    placeholder="Reason for bulk approval/rejection"
                  />
                </div>

                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {bulkApprovalForm.payrollIds.length} payroll records selected
                </div>

                <Button
                  onClick={approveBulkPayroll}
                  disabled={isProcessingBulk || bulkApprovalForm.payrollIds.length === 0}
                  className="w-full"
                  variant={bulkApprovalForm.status === 'Rejected' ? 'danger' : 'secondary'}
                >
                  {isProcessingBulk ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      {bulkApprovalForm.status} {bulkApprovalForm.payrollIds.length} Payroll Records
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Operation Results */}
            {bulkOperationResults && (
              <Card>
                <CardHeader>
                  <CardTitle>Operation Results</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded">
                        <div className="text-lg font-bold text-green-600">{bulkOperationResults.summary?.success || 0}</div>
                        <div className="text-sm">Success</div>
                      </div>
                      <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded">
                        <div className="text-lg font-bold text-red-600">{bulkOperationResults.summary?.errors || 0}</div>
                        <div className="text-sm">Errors</div>
                      </div>
                      <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                        <div className="text-lg font-bold text-yellow-600">{bulkOperationResults.summary?.skipped || 0}</div>
                        <div className="text-sm">Skipped</div>
                      </div>
                    </div>

                    {bulkOperationResults.results && bulkOperationResults.results.length > 0 && (
                      <div className="max-h-48 overflow-y-auto space-y-2">
                        {bulkOperationResults.results.slice(0, 10).map((result: any, index: number) => (
                          <div key={index} className={`p-2 rounded text-sm ${
                            result.status === 'success' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300' :
                            result.status === 'error' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300' :
                            'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300'
                          }`}>
                            <div className="font-medium">{result.employeeName || result.payrollId}</div>
                            <div className="text-xs">
                              {result.status === 'success' ? `✅ ${result.grossPay ? formatCurrency(result.grossPay) : 'Completed'}` :
                               result.status === 'error' ? `❌ ${result.error}` :
                               `⚠️ ${result.reason}`}
                            </div>
                          </div>
                        ))}
                        {bulkOperationResults.results.length > 10 && (
                          <div className="text-center text-sm text-gray-500 py-2">
                            ... and {bulkOperationResults.results.length - 10} more results
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* YTD Payroll Tab */}
        <TabsContent value="ytd" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Year-to-Date Payroll Tracking
              </CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Comprehensive view of employee compensation throughout the current year
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="ytdYear">Year</Label>
                  <Select
                    id="ytdYear"
                    value={new Date().getFullYear().toString()}
                    onValueChange={() => {}}
                    options={[
                      { value: new Date().getFullYear().toString(), label: new Date().getFullYear().toString() },
                      { value: (new Date().getFullYear() - 1).toString(), label: (new Date().getFullYear() - 1).toString() }
                    ]}
                  />
                </div>
                <div>
                  <Label htmlFor="ytdEmployee">Employee</Label>
                  <Select
                    id="ytdEmployee"
                    value={selectedEmployeeId}
                    onValueChange={setSelectedEmployeeId}
                    options={[
                      { value: '', label: 'All Employees' },
                      ...employees.map(emp => ({ value: emp.id, label: `${emp.name} (${emp.email})` }))
                    ]}
                  />
                </div>
                <div className="flex items-end">
                  <Button onClick={loadYTDData} disabled={isLoadingYTD} className="w-full">
                    {isLoadingYTD ? 'Loading...' : 'Load YTD Data'}
                  </Button>
                </div>
              </div>

              {ytdData ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">YTD Gross Pay</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                          {formatCurrency(ytdData.totalGrossPay || 0)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">YTD Net Pay</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                          {formatCurrency(ytdData.totalNetPay || 0)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">YTD Taxes Paid</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                          {formatCurrency(ytdData.totalTaxes || 0)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Pay Periods</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                          {ytdData.payPeriodCount || 0}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle>Monthly Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {ytdData.monthlyBreakdown?.map((month: any) => (
                          <div key={month.period} className="flex items-center justify-between p-4 border rounded-lg">
                            <div>
                              <h3 className="font-medium">{month.period}</h3>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {month.payPeriodCount} pay periods
                              </p>
                            </div>
                            <div className="text-right">
                              <div className="font-medium">{formatCurrency(month.grossPay)}</div>
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                Net: {formatCurrency(month.netPay)}
                              </div>
                            </div>
                          </div>
                        )) || <p className="text-gray-500 text-center py-4">No YTD data available</p>}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="text-center py-12">
                  <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p className="text-gray-500">Select parameters and load YTD payroll data</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Taxes Tab */}
        <TabsContent value="taxes" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                Tax Calculations & Withholding
              </CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Advanced tax calculations, withholding estimates, and tax form generation
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Federal Tax Calculator</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="annualIncome">Annual Gross Income</Label>
                    <Input
                      id="annualIncome"
                      type="number"
                      placeholder="75000"
                      value={taxForm.annualIncome}
                      onChange={(e) => setTaxForm({ ...taxForm, annualIncome: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="filingStatus">Filing Status</Label>
                    <Select
                      id="filingStatus"
                      value={taxForm.filingStatus}
                      onValueChange={(value) => setTaxForm({ ...taxForm, filingStatus: value })}
                      options={[
                        { value: 'single', label: 'Single' },
                        { value: 'married-joint', label: 'Married Filing Jointly' },
                        { value: 'married-separate', label: 'Married Filing Separately' },
                        { value: 'head-household', label: 'Head of Household' }
                      ]}
                    />
                  </div>
                  <div>
                    <Label htmlFor="dependents">Number of Dependents</Label>
                    <Input
                      id="dependents"
                      type="number"
                      placeholder="2"
                      value={taxForm.dependents}
                      onChange={(e) => setTaxForm({ ...taxForm, dependents: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ytdWithheld">YTD Taxes Withheld (optional)</Label>
                    <Input
                      id="ytdWithheld"
                      type="number"
                      placeholder="5000"
                      value={taxForm.ytdWithheld}
                      onChange={(e) => setTaxForm({ ...taxForm, ytdWithheld: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                    <Button
                      className="w-full"
                      onClick={calculateTaxes}
                      disabled={isLoadingTax || !taxForm.annualIncome}
                    >
                      {isLoadingTax ? (
                        <>
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                          Calculating...
                        </>
                      ) : (
                        <>
                          <Calculator className="h-4 w-4 mr-2" />
                          Calculate Taxes
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Tax Withholding Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {taxData ? (
                      <>
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span>Federal Income Tax</span>
                            <span className="font-medium text-red-600">{formatCurrency(taxData.federalIncomeTax)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Social Security (6.2%)</span>
                            <span className="font-medium text-red-600">{formatCurrency(taxData.socialSecurity)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Medicare (1.45%)</span>
                            <span className="font-medium text-red-600">{formatCurrency(taxData.medicare)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>State Tax</span>
                            <span className="font-medium text-red-600">{formatCurrency(taxData.stateTax)}</span>
                          </div>
                          <div className="border-t pt-2 flex justify-between font-bold">
                            <span>Total Tax Withholding</span>
                            <span className="text-red-600">{formatCurrency(taxData.totalTax)}</span>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                            <div>Effective Tax Rate: {(taxData.effectiveRate * 100).toFixed(1)}%</div>
                            <div>Marginal Tax Rate: {(taxData.marginalRate * 100).toFixed(1)}%</div>
                            <div>Taxable Income: {formatCurrency(taxData.breakdown.federal.taxableIncome)}</div>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <h4 className="font-medium">Federal Tax Brackets Used:</h4>
                          {taxData.breakdown.federal.brackets.map((bracket: any, index: number) => (
                            <div key={index} className="text-sm flex justify-between">
                              <span>{bracket.range} ({(bracket.rate * 100).toFixed(1)}%)</span>
                              <span>{formatCurrency(bracket.tax)}</span>
                            </div>
                          ))}
                        </div>
                        <Button variant="secondary" className="w-full">
                          <Download className="h-4 w-4 mr-2" />
                          Generate W-4 Form
                        </Button>
                      </>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Calculator className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>Enter your information and calculate taxes to see results</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Tax Compliance & Forms</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Button variant="ghost" className="h-20 flex flex-col items-center justify-center">
                      <FileText className="h-6 w-6 mb-2" />
                      <span className="text-sm">W-2 Forms</span>
                    </Button>
                    <Button variant="ghost" className="h-20 flex flex-col items-center justify-center">
                      <Receipt className="h-6 w-6 mb-2" />
                      <span className="text-sm">1099 Forms</span>
                    </Button>
                    <Button variant="ghost" className="h-20 flex flex-col items-center justify-center">
                      <Building className="h-6 w-6 mb-2" />
                      <span className="text-sm">941 Quarterly</span>
                    </Button>
                    <Button variant="ghost" className="h-20 flex flex-col items-center justify-center">
                      <Globe className="h-6 w-6 mb-2" />
                      <span className="text-sm">State Filings</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Direct Deposit Tab */}
        <TabsContent value="direct-deposit" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Direct Deposit Management
              </CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Set up and manage employee direct deposit accounts for secure payroll delivery
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {directDepositData.length} direct deposit account{directDepositData.length !== 1 ? 's' : ''} configured
                </div>
                <Button onClick={() => {
                  setEditingAccount(null);
                  setDirectDepositForm({
                    employeeId: '',
                    bankName: '',
                    routingNumber: '',
                    accountNumber: '',
                    accountType: 'checking',
                    accountHolderName: '',
                    isPrimary: false,
                  });
                  setShowDirectDepositModal(true);
                }}>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Add Account
                </Button>
              </div>

              {isLoadingDirectDeposit ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : directDepositData.length === 0 ? (
                <div className="text-center py-12">
                  <CreditCard className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p className="text-gray-500">No direct deposit accounts configured</p>
                  <Button
                    className="mt-4"
                    onClick={() => {
                      setEditingAccount(null);
                      setDirectDepositForm({
                        employeeId: '',
                        bankName: '',
                        routingNumber: '',
                        accountNumber: '',
                        accountType: 'checking',
                        accountHolderName: '',
                        isPrimary: false,
                      });
                      setShowDirectDepositModal(true);
                    }}
                  >
                    Set Up First Account
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4">
                  {directDepositData.map((account: any) => (
                    <Card key={account.id} className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                            <CreditCard className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-medium">{account.employee?.name || 'Unknown Employee'}</h3>
                              {account.isPrimary && <Badge variant="success" size="sm">Primary</Badge>}
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {account.bankName} • {account.accountType} • ****{account.accountNumber}
                            </p>
                            <p className="text-xs text-gray-500">
                              Added {format(new Date(account.createdAt), 'MMM d, yyyy')}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => editDirectDepositAccount(account)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:text-red-800"
                            onClick={() => deleteDirectDepositAccount(account.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>ACH Processing & Compliance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 border rounded-lg">
                      <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
                      <h3 className="font-medium">ACH Authorization</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Employee consent forms</p>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <Clock className="h-8 w-8 mx-auto mb-2 text-blue-500" />
                      <h3 className="font-medium">Processing Schedule</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Next payroll: Dec 31</p>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <AlertCircle className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
                      <h3 className="font-medium">Compliance Status</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">All accounts compliant</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Employee Self-Service Tab */}
        {!isAdmin && (
          <TabsContent value="self-service" className="space-y-6">
            {/* Welcome Header */}
            <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/50 rounded-full flex items-center justify-center">
                    <Award className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                      Welcome to Your Payroll Dashboard
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {selfServiceData?.employee?.name ? `Hello ${selfServiceData.employee.name}!` : 'View your payslips, tax information, and direct deposit details'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Current Pay Period</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoadingSelfService ? (
                    <div className="animate-pulse">
                      <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
                    </div>
                  ) : (
                    <>
                      <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {formatCurrency(selfServiceData?.currentPeriod?.estimatedGross || 0)}
                      </div>
                      <p className="text-xs text-gray-500">
                        {selfServiceData?.currentPeriod?.totalHours ? `${selfServiceData.currentPeriod.totalHours}h worked` : 'Estimated net pay'}
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">YTD Earnings</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoadingSelfService ? (
                    <div className="animate-pulse">
                      <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
                    </div>
                  ) : (
                    <>
                      <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {formatCurrency(selfServiceData?.ytdSummary?.grossPay || 0)}
                      </div>
                      <p className="text-xs text-gray-500">
                        {selfServiceData?.ytdSummary?.payPeriods ? `${selfServiceData.ytdSummary.payPeriods} pay periods` : 'Total gross pay'}
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Next Pay Date</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoadingSelfService ? (
                    <div className="animate-pulse">
                      <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
                    </div>
                  ) : (
                    <>
                      <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                        {selfServiceData?.currentPeriod?.nextPayDate ? format(parseISO(selfServiceData.currentPeriod.nextPayDate), 'MMM d') : 'TBD'}
                      </div>
                      <p className="text-xs text-gray-500">
                        {selfServiceData?.currentPeriod?.daysUntilPay ? `${selfServiceData.currentPeriod.daysUntilPay} days remaining` : 'Next payroll date'}
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Payslips */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Recent Payslips</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={loadEmployeePayslips}
                      disabled={isLoadingPayslips}
                    >
                      <RefreshCw className={`h-4 w-4 ${isLoadingPayslips ? 'animate-spin' : ''}`} />
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoadingPayslips ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="animate-pulse p-3 border rounded">
                          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                        </div>
                      ))}
                    </div>
                  ) : employeePayslips.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No payslips available yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {employeePayslips.map((payslip: any) => (
                        <div key={payslip.id} className="flex items-center justify-between p-3 border rounded hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                          <div>
                            <p className="font-medium">{format(parseISO(payslip.period + '-01'), 'MMMM yyyy')}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Paid: {format(payslip.payDate, 'MMM d, yyyy')}
                            </p>
                            <p className="text-xs text-green-600 dark:text-green-400 font-medium">
                              Net: {formatCurrency(payslip.netPay)}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => downloadEmployeePayslip(payslip.id)}
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Tax Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>YTD Tax Summary</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={loadEmployeeTaxInfo}
                      disabled={isLoadingTaxInfo}
                    >
                      <RefreshCw className={`h-4 w-4 ${isLoadingTaxInfo ? 'animate-spin' : ''}`} />
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoadingTaxInfo ? (
                    <div className="space-y-3">
                      {[1, 2, 3, 4].map(i => (
                        <div key={i} className="animate-pulse flex justify-between">
                          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                        </div>
                      ))}
                    </div>
                  ) : employeeTaxInfo ? (
                    <div className="space-y-4">
                      <div className="flex justify-between">
                        <span>Gross Pay</span>
                        <span className="font-medium">{formatCurrency(employeeTaxInfo.ytdTaxInfo?.grossPay || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Federal Income Tax</span>
                        <span className="font-medium text-red-600">{formatCurrency(employeeTaxInfo.ytdTaxInfo?.federalIncomeTax || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Social Security</span>
                        <span className="font-medium text-red-600">{formatCurrency(employeeTaxInfo.ytdTaxInfo?.socialSecurity || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Medicare</span>
                        <span className="font-medium text-red-600">{formatCurrency(employeeTaxInfo.ytdTaxInfo?.medicare || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Insurance</span>
                        <span className="font-medium text-red-600">{formatCurrency(employeeTaxInfo.ytdTaxInfo?.insurance || 0)}</span>
                      </div>
                      <div className="border-t pt-2 flex justify-between font-bold">
                        <span>Total Withheld</span>
                        <span className="text-red-600">{formatCurrency(employeeTaxInfo.ytdTaxInfo?.totalWithheld || 0)}</span>
                      </div>

                      <div className="pt-4 border-t">
                        <div className="flex justify-between text-sm">
                          <span>Filing Status</span>
                          <span>{employeeTaxInfo.employee?.filingStatus === 'married-joint' ? 'Married Filing Jointly' :
                                  employeeTaxInfo.employee?.filingStatus === 'single' ? 'Single' : 'Not Specified'}</span>
                        </div>
                      </div>

                      <Button variant="secondary" className="w-full mt-4">
                        <FileText className="h-4 w-4 mr-2" />
                        View Tax Documents
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Receipt className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>Tax information will be available after your first payroll</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Direct Deposit Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Direct Deposit Accounts</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={loadEmployeeDirectDeposit}
                    disabled={isLoadingDirectDeposit}
                  >
                    <RefreshCw className={`h-4 w-4 ${isLoadingDirectDeposit ? 'animate-spin' : ''}`} />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingDirectDeposit ? (
                  <div className="animate-pulse space-y-3">
                    <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
                  </div>
                ) : employeeDirectDeposit?.accounts?.length > 0 ? (
                  <div className="space-y-4">
                    {employeeDirectDeposit.accounts.map((account: any) => (
                      <div key={account.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                              <CreditCard className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{account.bankName}</span>
                                {account.isPrimary && <Badge variant="success" size="sm">Primary</Badge>}
                              </div>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {account.accountType} • {account.accountNumber}
                              </p>
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-gray-500">
                          Added {format(new Date(account.createdAt), 'MMM d, yyyy')}
                        </p>
                      </div>
                    ))}

                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                      <div className="flex items-start">
                        <Info className="h-5 w-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                        <div className="text-sm">
                          <p className="font-medium text-blue-800 dark:text-blue-200">Direct Deposit Active</p>
                          <p className="text-blue-700 dark:text-blue-300 mt-1">
                            Your payroll will be automatically deposited to your {employeeDirectDeposit.primaryAccount ? 'primary account' : 'configured account'}.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <CreditCard className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No direct deposit accounts configured</p>
                    <p className="text-sm mt-2">Contact HR to set up direct deposit for faster payroll delivery</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button variant="secondary" className="h-20 flex flex-col items-center justify-center">
                    <Download className="h-6 w-6 mb-2" />
                    <span className="text-sm">Download W-2</span>
                  </Button>
                  <Button variant="secondary" className="h-20 flex flex-col items-center justify-center">
                    <FileText className="h-6 w-6 mb-2" />
                    <span className="text-sm">Update W-4</span>
                  </Button>
                  <Button variant="secondary" className="h-20 flex flex-col items-center justify-center">
                    <CreditCard className="h-6 w-6 mb-2" />
                    <span className="text-sm">Manage Accounts</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

      {/* Calculation Modal */}
      <Modal
        isOpen={showCalculationModal}
        onClose={() => setShowCalculationModal(false)}
        title="Payroll Calculation Results"
        size="lg"
      >
        {calculationData && (
          <div className="space-y-6">
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                Period: {format(parseISO(calculationData.period + '-01'), 'MMMM yyyy')}
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Total Hours:</span>
                  <span className="ml-2 font-medium">{calculationData.workHours.totalHours.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Regular Hours:</span>
                  <span className="ml-2 font-medium">{calculationData.workHours.regularHours.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Overtime Hours:</span>
                  <span className="ml-2 font-medium">{calculationData.workHours.overtimeHours.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Worked Days:</span>
                  <span className="ml-2 font-medium">{calculationData.workHours.workedDays}</span>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-4">Earnings Breakdown</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Base Salary:</span>
                  <span className="font-medium">{formatCurrency(calculationData.baseSalary)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Regular Hours ({formatCurrency(calculationData.hourlyWage / Math.max(calculationData.workHours.regularHours, 1))}/hr):</span>
                  <span className="font-medium">{formatCurrency(calculationData.hourlyWage - calculationData.overtimePay)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Overtime Pay:</span>
                  <span className="font-medium">{formatCurrency(calculationData.overtimePay)}</span>
                </div>
                <div className="border-t pt-2 flex justify-between font-bold text-lg">
                  <span>Total Earnings:</span>
                  <span className="text-green-600 dark:text-green-400">{formatCurrency(calculationData.totalEarnings)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="secondary" onClick={() => setShowCalculationModal(false)}>
                Close
              </Button>
              <Button onClick={handleCreatePayroll}>
                Create Payroll Record
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Work Summary Modal */}
      <Modal
        isOpen={showWorkSummaryModal}
        onClose={() => setShowWorkSummaryModal(false)}
        title="Work Tracking Summary"
        size="lg"
      >
        {workSummaryData && (
          <div className="space-y-6">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                Period Summary: {format(parseISO(workSummaryData.period + '-01'), 'MMMM yyyy')}
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-blue-700 dark:text-blue-300">Total Sessions:</span>
                  <span className="ml-2 font-medium">{workSummaryData.totalSessions}</span>
                </div>
                <div>
                  <span className="text-blue-700 dark:text-blue-300">Total Hours:</span>
                  <span className="ml-2 font-medium">{workSummaryData.totalHours.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-blue-700 dark:text-blue-300">Avg Hours/Day:</span>
                  <span className="ml-2 font-medium">
                    {(workSummaryData.totalHours / Math.max(workSummaryData.totalSessions, 1)).toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-blue-700 dark:text-blue-300">Total Minutes:</span>
                  <span className="ml-2 font-medium">{workSummaryData.totalMinutes}</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-4">Session Details</h4>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {workSummaryData.sessions.map((session, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded">
                    <div className="flex items-center space-x-4">
                      <div className="text-sm font-medium">{session.date}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {session.startTime} - {session.endTime || 'Ongoing'}
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 text-sm">
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{session.duration ? `${Math.round(session.duration / 60 * 100) / 100}h` : '-'}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <MapPin className="h-3 w-3" />
                        <span>{session.location}</span>
                      </div>
                      <Badge variant="secondary" size="sm">
                        {session.device}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Direct Deposit Modal */}
      <Modal
        isOpen={showDirectDepositModal}
        onClose={() => {
          setShowDirectDepositModal(false);
          setEditingAccount(null);
        }}
        title={editingAccount ? 'Edit Direct Deposit Account' : 'Add Direct Deposit Account'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ddEmployee">Employee *</Label>
              <Select
                id="ddEmployee"
                value={directDepositForm.employeeId}
                onValueChange={(value) => setDirectDepositForm({ ...directDepositForm, employeeId: value })}
                options={employees.map(emp => ({ value: emp.id, label: `${emp.name} (${emp.email})` }))}
                placeholder="Select employee"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="accountHolderName">Account Holder Name *</Label>
              <Input
                id="accountHolderName"
                value={directDepositForm.accountHolderName}
                onChange={(e) => setDirectDepositForm({ ...directDepositForm, accountHolderName: e.target.value })}
                placeholder="John Doe"
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="bankName">Bank Name *</Label>
              <Input
                id="bankName"
                value={directDepositForm.bankName}
                onChange={(e) => setDirectDepositForm({ ...directDepositForm, bankName: e.target.value })}
                placeholder="Chase Bank"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="accountType">Account Type *</Label>
              <Select
                id="accountType"
                value={directDepositForm.accountType}
                onValueChange={(value) => setDirectDepositForm({ ...directDepositForm, accountType: value })}
                options={[
                  { value: 'checking', label: 'Checking' },
                  { value: 'savings', label: 'Savings' }
                ]}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="routingNumber">Routing Number *</Label>
              <Input
                id="routingNumber"
                type="text"
                value={directDepositForm.routingNumber}
                onChange={(e) => setDirectDepositForm({ ...directDepositForm, routingNumber: e.target.value.replace(/\D/g, '').slice(0, 9) })}
                placeholder="123456789"
                maxLength={9}
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">9-digit routing number</p>
            </div>
            <div>
              <Label htmlFor="accountNumber">Account Number *</Label>
              <Input
                id="accountNumber"
                type="text"
                value={directDepositForm.accountNumber}
                onChange={(e) => setDirectDepositForm({ ...directDepositForm, accountNumber: e.target.value.replace(/\D/g, '') })}
                placeholder="9876543210"
                className="mt-1"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isPrimary"
              checked={directDepositForm.isPrimary}
              onChange={(e) => setDirectDepositForm({ ...directDepositForm, isPrimary: e.target.checked })}
              className="rounded"
            />
            <Label htmlFor="isPrimary">Set as primary account</Label>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-yellow-800 dark:text-yellow-200">Security Notice</p>
                <p className="text-yellow-700 dark:text-yellow-300 mt-1">
                  Banking information is encrypted and stored securely. Only the last 4 digits of account numbers are displayed for security.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-3 mt-6">
          <Button
            variant="secondary"
            onClick={() => {
              setShowDirectDepositModal(false);
              setEditingAccount(null);
            }}
          >
            Cancel
          </Button>
          <Button onClick={saveDirectDepositAccount}>
            {editingAccount ? 'Update Account' : 'Add Account'}
          </Button>
        </div>
      </Modal>
      </Tabs>
    </div>
  );
};  