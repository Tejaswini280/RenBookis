import React, { useEffect, useMemo, useState } from 'react';
import { Users, Plus, Mail, Calendar, DollarSign, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { EmployeeForm } from '../components/employees/EmployeeForm';
import { LeaveRequestForm } from '../components/employees/LeaveRequestForm';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useEmployees } from '../hooks/useEmployees';
import type { Employee } from '../types';
import { format } from 'date-fns';
import { useRBAC } from '../hooks/useRBAC';
import { useAuth } from '../hooks/useAuth';
import { recordAuditEvent } from '../utils/audit';
import { api } from '../lib/api';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { EmployeeProfile } from '../components/employees/EmployeeProfile';
import { OrganizationChart } from '../components/employees/OrganizationChart';

export const Employees: React.FC = () => {
  const [isEmployeeFormOpen, setIsEmployeeFormOpen] = useState(false);
  const [isLeaveFormOpen, setIsLeaveFormOpen] = useState(false);
  const [isPayrollViewOpen, setPayrollViewOpen] = useState(false);
  const [isBenefitsOpen, setBenefitsOpen] = useState(false);
  const [isOrgOpen, setOrgOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | undefined>();
  const [benefitsDraft, setBenefitsDraft] = useState<Record<string, { healthInsurance?: boolean; retirement?: number; paidTimeOff?: number }>>({});
  const [org, setOrg] = useState<OrgNode[]>([]);
  const [deleteEmployeeId, setDeleteEmployeeId] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  const { employees, leaveRequests, payroll, getEmployeeStats, isLoading, updateEmployee, updateLeaveRequest, deleteEmployee } = useEmployees();
  const { can } = useRBAC();
  const { user } = useAuth();

  // Org chart data interface
  interface OrgNode {
    id: string;
    name: string;
    email?: string;
    role?: string;
    department?: string;
    position?: string;
    directReports?: OrgNode[];
  }

  useEffect(() => {
    if (!isOrgOpen) return;
    (async () => {
      try { 
        const data = await api.get('/employees/hierarchy'); 
        // Enhance the org data with employee information
        const enhancedData = data?.map((node: any) => {
          const employee = employees.find(emp => emp.id === node.id);
          return {
            ...node,
            email: employee?.email,
            phone: employee?.phone,
            avatar: employee?.avatar,
            status: employee?.status,
            position: employee?.position,
            department: employee?.department,
            role: employee?.role
          };
        }) || [];
        setOrg(enhancedData); 
      } catch { 
        // Fallback: create a simple hierarchy from employees
        const hierarchy = employees.reduce((acc: any[], emp) => {
          if (emp.role === 'Admin' || emp.role === 'Manager') {
            acc.push({
              id: emp.id,
              name: emp.name,
              email: emp.email,
              phone: emp.phone,
              avatar: emp.avatar,
              status: emp.status,
              position: emp.position,
              department: emp.department,
              role: emp.role,
              directReports: employees
                .filter(report => report.id !== emp.id && report.department === emp.department)
                .map(report => ({
                  id: report.id,
                  name: report.name,
                  email: report.email,
                  phone: report.phone,
                  avatar: report.avatar,
                  status: report.status,
                  position: report.position,
                  department: report.department,
                  role: report.role
                }))
            });
          }
          return acc;
        }, []);
        setOrg(hierarchy);
      }
    })();
  }, [isOrgOpen, employees]);

  // Benefits admin draft state - moved useMemo before early return
  const hasBenefitsChanges = useMemo(() => Object.keys(benefitsDraft).length > 0, [benefitsDraft]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const stats = getEmployeeStats();

  // Benefits admin draft state
  const getBenefitsFor = (emp: Employee) => {
    const base = (emp as any).benefits || {};
    const draft = benefitsDraft[emp.id] || {};
    return {
      healthInsurance: draft.healthInsurance ?? base.healthInsurance ?? false,
      retirement: draft.retirement ?? base.retirement ?? 0,
      paidTimeOff: draft.paidTimeOff ?? base.paidTimeOff ?? 0,
    } as { healthInsurance?: boolean; retirement?: number; paidTimeOff?: number };
  };
  const saveBenefits = async () => {
    const entries = Object.entries(benefitsDraft);
    for (const [empId, ben] of entries) {
      try { await updateEmployee(empId, { benefits: ben } as any); } catch {}
    }
    setBenefitsDraft({});
    setBenefitsOpen(false);
  };

  const DepartmentCards = () => {
    const byDept = employees.reduce<Record<string, { count: number; totalSalary: number }>>((acc, e) => {
      const key = e.department || 'Unassigned';
      if (!acc[key]) acc[key] = { count: 0, totalSalary: 0 };
      acc[key].count += 1;
      acc[key].totalSalary += Number(e.salary || 0);
      return acc;
    }, {});
    const entries = Object.entries(byDept);
    if (entries.length === 0) return null;
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Departments</h3>
          <Button variant="secondary" onClick={() => setOrgOpen(true)}>Org Chart</Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {entries.map(([name, val]) => (
            <Card key={name}>
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-gray-500 dark:text-gray-400">Department</div>
                  <div className="text-lg font-medium text-gray-900 dark:text-gray-100 truncate">{name}</div>
                </div>
                <Badge variant="secondary">{val.count} employees</Badge>
              </div>
              <div className="mt-3 text-sm text-gray-600 dark:text-gray-300 break-words">
                Payroll Cost: ${val.totalSalary.toLocaleString()}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  const handleEditEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsEmployeeFormOpen(true);
  };

  const handleViewProfile = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsProfileOpen(true);
  };

  const handleDeleteEmployee = async (employeeId: string) => {
    setDeleteEmployeeId(employeeId);
    setShowDeleteDialog(true);
  };

  const confirmDeleteEmployee = async () => {
    if (!deleteEmployeeId) return;

    try {
      await deleteEmployee(deleteEmployeeId);
      if (user) {
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'employee:deleted',
          entityType: 'employee',
          entityId: deleteEmployeeId,
        });
      }
      setShowDeleteDialog(false);
      setDeleteEmployeeId(null);
    } catch (error) {
      console.error('Failed to delete employee:', error);
      alert('Failed to delete employee. Please try again.');
    }
  };

  const processPayroll = async () => {
    try {
      const period = new Date().toISOString().slice(0, 7); // YYYY-MM
      
      for (const emp of employees) {
        // Calculate gross pay: Σ(hourly_rate × hours) + fixed_allowances
        const baseSalary = Number(emp.salary || 0);

        // Get employee's hourly rate from project assignments or use default
        const projectAssignments = emp.projectAssignments || [];
        const hourlyRate = projectAssignments.length > 0 
          ? Number(projectAssignments[0].hourlyRate || 0)
          : baseSalary / (40 * 52); // Default: annual salary / (40 hours * 52 weeks)
        
        // Calculate hours worked from time entries for this period
        const timeEntries = emp.timeEntries || [];
        const periodStart = new Date(`${period  }-01`);
        const periodEnd = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 0);
        
        const periodHours = timeEntries
          .filter(entry => {
            const entryDate = new Date(entry.date);
            return entryDate >= periodStart && entryDate <= periodEnd;
          })
          .reduce((total, entry) => total + Number(entry.hours || 0), 0);
        
        // Calculate gross pay with overtime
        const regularHours = Math.min(periodHours, 160); // 160 hours per month (40/week)
        const overtimeHours = Math.max(0, periodHours - 160);
        const overtimeRate = hourlyRate * 1.5;
        
        const regularPay = regularHours * hourlyRate;
        const overtimePay = overtimeHours * overtimeRate;
        
        // Fixed allowances from employee benefits
        const fixedAllowances = 0; // No fixed allowances field in current schema

        const grossPay = regularPay + overtimePay + fixedAllowances;

        // Calculate taxes (simplified tax calculation)
        const taxRate = 0.2; // 20% tax rate
        const taxes = Math.round(grossPay * taxRate * 100) / 100;

        // Calculate benefits deductions
        const hasHealth = !!(emp.healthInsurance);
        const retirementPct = emp.retirement401k ? 0.05 : 0; // 5% if enrolled
        
        const insurance = hasHealth ? 200 : 0; // Monthly health insurance premium
        const retirement = Math.round((grossPay * (retirementPct / 100)) * 100) / 100;
        const other = 0; // No other deductions field in current schema
        
        // Calculate total deductions
        const totalDeductions = taxes + insurance + retirement + other;
        
        // Calculate benefits adjustments (employer contributions)
        const employerRetirement = Math.round((grossPay * (retirementPct / 100)) * 100) / 100; // Employer match
        const employerBenefits = 0; // No employer benefits field in current schema
        const benefitsAdjustments = employerRetirement + employerBenefits;
        
        // Calculate net pay: gross - deductions + benefits_adjustments
        const netPay = Math.round((grossPay - totalDeductions + benefitsAdjustments) * 100) / 100;
        
        // Validate net pay is not negative
        if (netPay < 0) {
          console.warn(`Warning: Net pay for ${emp.name} is negative: $${netPay}`);
        }
        
        await api.post('/employees/payroll', {
          employeeId: emp.id,
          employeeName: emp.name,
          period,
          grossPay: Math.round(grossPay * 100) / 100,
          taxes,
          insurance,
          retirement,
          other,
          netPay: Math.max(0, netPay), // Ensure net pay is not negative
          status: 'Processed',
          payDate: new Date().toISOString(),
        });
      }
      alert('Payroll processed for current period');
    } catch (e) {
      console.error('Payroll processing error:', e);
      alert('Failed to process payroll. Please check the console for details.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Employees</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage your team and employee information</p>
        </div>
        <div className="flex space-x-3">
          <Button
            variant="secondary"
            onClick={() => setIsLeaveFormOpen(true)}
            leftIcon={<Calendar className="h-4 w-4" />}
            data-testid="request-leave-btn"
          >
            Request Leave
          </Button>
          <Button
            onClick={() => { setSelectedEmployee(undefined); setIsEmployeeFormOpen(true); }}
            leftIcon={<Plus className="h-4 w-4" />}
            data-testid="add-employee-btn"
          >
            Add Employee
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <Card>
          <div className="flex items-center">
            <Users className="h-8 w-8 text-blue-600 flex-shrink-0" />
            <div className="ml-3 min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-600">Total Employees</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 break-words">
                {Number(stats.totalEmployees || 0)}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center">
            <Users className="h-8 w-8 text-green-600 flex-shrink-0" />
            <div className="ml-3 min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-600">Active</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 break-words">
                {Number(stats.activeEmployees || 0)}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center">
            <Calendar className="h-8 w-8 text-yellow-600 flex-shrink-0" />
            <div className="ml-3 min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-600">Pending Leave</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 break-words">
                {Number(stats.pendingLeaveRequests || 0)}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-purple-600 flex-shrink-0" />
            <div className="ml-3 min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-600">Monthly Payroll</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 break-words">
                ${Number(stats.totalPayroll || 0).toLocaleString()}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Departments Overview */}
      <DepartmentCards />

      {/* Employee List */}
      <Card padding="none">
        <div className="p-6 border-b border-gray-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">All Employees</h3>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-slate-700">
          {employees.map((employee) => (
            <div key={employee.id} className="p-6 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <img
                    src={employee.avatar}
                    alt={employee.name}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                  <div className="ml-4">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                      {employee.name}
                    </h4>
                    <div className="flex items-center mt-1 text-sm text-gray-500 dark:text-gray-400">
                      <Mail className="h-4 w-4 mr-1" />
                      {employee.email}
                    </div>
                    <div className="flex items-center mt-1 text-sm text-gray-500 dark:text-gray-400">
                      <span>{employee.position} • {employee.department}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-6">
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">${employee.salary.toLocaleString()}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Annual Salary</p>
                  </div>
                  
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{format(new Date(employee.hireDate), 'MMM yyyy')}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Hire Date</p>
                  </div>
                  
                  <Badge 
                    variant={employee.status === 'Active' ? 'success' : 'warning'}
                  >
                    {employee.status}
                  </Badge>
                  
                  <div className="flex space-x-2">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleViewProfile(employee)}
                    >
                      Profile
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditEmployee(employee)}
                      data-testid="edit-employee"
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteEmployee(employee.id)}
                      data-testid="delete-employee"
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Delete
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => {
                        const nextStatus = employee.status === 'Active' ? 'On Leave' : 'Active';
                        updateEmployee(employee.id, { status: nextStatus });
                        if (user) {
                          recordAuditEvent({
                            actorId: user.id,
                            actorName: user.name,
                            action: 'employee:status_changed',
                            entityType: 'employee',
                            entityId: employee.id,
                            details: { from: employee.status, to: nextStatus }
                          });
                        }
                      }}
                    >
                      {employee.status === 'Active' ? 'Set Leave' : 'Activate'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Recent Leave Requests */}
      <Card data-testid="leave-requests-table">
        <div className="border-b border-gray-200 dark:border-slate-700 pb-4 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent Leave Requests</h3>
        </div>
        <div className="space-y-4">
          {leaveRequests.slice(0, 5).map((request) => (
            <div key={request.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800 rounded-lg" data-testid="leave-request-row">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-gray-100">{request.employeeName}</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {request.type} • {format(new Date(request.startDate), 'MMM d')} - {format(new Date(request.endDate), 'MMM d, yyyy')} ({request.days} days)
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{request.reason}</p>
              </div>
              <div className="flex items-center space-x-3">
                <Badge 
                  variant={
                    request.status === 'Approved' ? 'success' : 
                    request.status === 'Rejected' ? 'danger' : 'warning'
                  }
                >
                  {request.status}
                </Badge>
                {request.status === 'Pending' && can('leave:approve') && (
                  <div className="flex space-x-2">
                    <Button variant="ghost" size="sm" onClick={() => {
                      updateLeaveRequest(request.id, { status: 'Approved' });
                      if (user) {
                        recordAuditEvent({
                          actorId: user.id,
                          actorName: user.name,
                          action: 'leave:approved',
                          entityType: 'leaveRequest',
                          entityId: request.id,
                        });
                      }
                    }} data-testid="approve-leave">
                      Approve
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => {
                      updateLeaveRequest(request.id, { status: 'Rejected' });
                      if (user) {
                        recordAuditEvent({
                          actorId: user.id,
                          actorName: user.name,
                          action: 'leave:rejected',
                          entityType: 'leaveRequest',
                          entityId: request.id,
                        });
                      }
                    }} data-testid="reject-leave">
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Payroll Overview */}
      <Card>
        <div className="border-b border-gray-200 dark:border-slate-700 pb-4 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Payroll Overview</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          <div className="text-center p-4 bg-blue-50 dark:bg-slate-800 rounded-lg">
            <DollarSign className="h-8 w-8 text-blue-600 mx-auto mb-2" />
            <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-gray-100 break-words">
              ${employees.reduce((sum, emp) => sum + Number(emp.salary || 0), 0).toLocaleString()}
            </p>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Total Annual Salaries</p>
          </div>
          <div className="text-center p-4 bg-green-50 dark:bg-slate-800 rounded-lg">
            <Users className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-gray-100">
              {employees.filter(emp => emp.healthInsurance).length}
            </p>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Health Insurance Enrolled</p>
          </div>
          <div className="text-center p-4 bg-purple-50 dark:bg-slate-800 rounded-lg">
            <Calendar className="h-8 w-8 text-purple-600 mx-auto mb-2" />
            <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-gray-100">
              {employees.reduce((sum, emp) => sum + (emp.paidTimeOff || 0), 0)}
            </p>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Total PTO Days</p>
          </div>
        </div>
      </Card>

      {/* Upcoming Features */}
      <Card>
        <div className="text-center py-8">
          <Users className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-gray-100">Advanced Payroll Processing</h3>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
            Coming soon: Automated payroll processing, tax calculations, direct deposit, and benefits administration.
          </p>
          <div className="mt-4 flex justify-center space-x-3">
            <Button variant="secondary" onClick={processPayroll}>
              Process Payroll
            </Button>
            <Button variant="secondary" onClick={() => setPayrollViewOpen(true)}>
              View
            </Button>
            <Button variant="secondary" onClick={() => setBenefitsOpen(true)}>
              Benefits Admin
            </Button>
                  </div>
        </div>
      </Card>

      {/* Forms */}
      <EmployeeForm
        isOpen={isEmployeeFormOpen}
        onClose={() => {
          setIsEmployeeFormOpen(false);
          setSelectedEmployee(undefined);
        }}
        employee={selectedEmployee}
        employees={employees}
      />

      {/* Employee Profile Modal */}
      {selectedEmployee && (
        <EmployeeProfile
          employee={selectedEmployee}
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          onUpdate={updateEmployee}
        />
      )}

      <LeaveRequestForm
        isOpen={isLeaveFormOpen}
        onClose={() => setIsLeaveFormOpen(false)}
      />

      {/* Payroll View Modal */}
      <Modal isOpen={isPayrollViewOpen} onClose={() => setPayrollViewOpen(false)} title="Payroll">
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
              <thead className="bg-gray-50 dark:bg-slate-800">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Employee</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Period</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Gross</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Taxes</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Benefits</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Net</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Pay Date</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
                {payroll.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{p.employeeName}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{p.period}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">${Number(p.grossPay || 0).toFixed(2)}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 text-right">${Number(p.taxes || 0).toFixed(2)}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 text-right">${((Number(p.insurance) || 0) + (Number(p.retirement) || 0) + (Number(p.other) || 0)).toFixed(2)}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">${Number(p.netPay || 0).toFixed(2)}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{p.status}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{new Date(p.payDate).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      {/* Benefits Admin Modal */}
      <Modal isOpen={isBenefitsOpen} onClose={() => setBenefitsOpen(false)} title="Benefits Administration" size="xl">
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
              <thead className="bg-gray-50 dark:bg-slate-800">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Employee</th>
                  <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Health Ins.</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Retirement %</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">PTO Days</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-700">
                {employees.map(emp => {
                  const ben = getBenefitsFor(emp);
                  return (
                    <tr key={emp.id}>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{emp.name}</td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 text-center">
                        <input
                          type="checkbox"
                          checked={!!ben.healthInsurance}
                          onChange={(e) => setBenefitsDraft(prev => ({ ...prev, [emp.id]: { ...ben, healthInsurance: e.target.checked } }))}
                        />
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 text-right">
                        <Input type="number" value={String(ben.retirement ?? 0)} onChange={(e) => setBenefitsDraft(prev => ({ ...prev, [emp.id]: { ...ben, retirement: Number(e.target.value) || 0 } }))} />
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 text-right">
                        <Input type="number" value={String(ben.paidTimeOff ?? 0)} onChange={(e) => setBenefitsDraft(prev => ({ ...prev, [emp.id]: { ...ben, paidTimeOff: Number(e.target.value) || 0 } }))} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end space-x-3">
            <Button variant="secondary" onClick={() => setBenefitsOpen(false)}>Close</Button>
            <Button onClick={saveBenefits} disabled={!hasBenefitsChanges}>Save Changes</Button>
          </div>
        </div>
      </Modal>

      {/* Org Chart Modal */}
      <Modal isOpen={isOrgOpen} onClose={() => setOrgOpen(false)} title="Organization Chart" size="xl">
        <div className="max-h-[80vh] overflow-auto">
          <OrganizationChart
            data={org}
            onNodeClick={(node) => {
              // Find the employee and open their profile
              const employee = employees.find(emp => emp.id === node.id);
              if (employee) {
                setSelectedEmployee(employee);
                setIsProfileOpen(true);
                setOrgOpen(false);
              }
            }}
            onEditNode={(node) => {
              // Find the employee and open edit form
              const employee = employees.find(emp => emp.id === node.id);
              if (employee) {
                setSelectedEmployee(employee);
                setIsEmployeeFormOpen(true);
                setOrgOpen(false);
              }
            }}
            onViewProfile={(node) => {
              // Find the employee and open their profile
              const employee = employees.find(emp => emp.id === node.id);
              if (employee) {
                setSelectedEmployee(employee);
                setIsProfileOpen(true);
                setOrgOpen(false);
              }
            }}
          />
        </div>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={showDeleteDialog}
        title="Delete Employee"
        description="Are you sure you want to delete this employee? This action cannot be undone and will permanently remove all associated data including time entries, expenses, and assignments."
        variant="danger"
        onConfirm={confirmDeleteEmployee}
        onCancel={() => {
          setShowDeleteDialog(false);
          setDeleteEmployeeId(null);
        }}
      />
    </div>
  );
};

