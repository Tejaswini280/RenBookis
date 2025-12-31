import { useState, useEffect } from 'react';
import type { Employee, LeaveRequest, Payroll } from '../types';
import { api } from '../lib/api';
import { subscribeEmployees } from '../lib/realtime';
import { useAuth } from './useAuth';
// import { withFallback } from '../lib/apiFallback';

export const useEmployees = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [payroll, setPayroll] = useState<Payroll[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    // Only load data if user is authenticated
    if (!user) {
      setEmployees([]);
      setLeaveRequests([]);
      setPayroll([]);
      setIsLoading(false);
      return;
    }

    const load = async () => {
      try {
        setError(null);
        const data = await api.get('/employees');
        setEmployees(data.employees);
        setLeaveRequests(data.leaveRequests);
        setPayroll(data.payroll);
      } catch (e: any) {
        setError(e.message || 'Failed to load employee data');
        setEmployees([]);
        setLeaveRequests([]);
        setPayroll([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
    const unsub = subscribeEmployees(
      (emp) => setEmployees(prev => prev.map(e => e.id === emp.id ? emp : e)),
      (req) => setLeaveRequests(prev => [req, ...prev]),
      (req) => setLeaveRequests(prev => prev.map(r => r.id === req.id ? req : r)),
      (payload) => setLeaveRequests(prev => prev.filter(r => r.id === payload.id ? false : true))
    );
    return () => unsub();
  }, [user]);

  const addEmployee = async (employee: Omit<Employee, 'id' | 'createdAt'>) => {
    try {
      const created = await api.post('/employees', employee);
      setEmployees(prev => [created, ...prev]);
    } catch (e: any) {
      console.error('Failed to add employee', e);
      alert('Failed to add employee. Please try again.');
    }
  };

  const updateEmployee = async (id: string, updates: Partial<Employee>) => {
    setEmployees(prev => prev.map(emp =>
      emp.id === id ? { ...emp, ...updates } : emp
    ));
    try { await api.patch(`/employees/${id}`, updates); } catch {}
  };

  const deleteEmployee = async (id: string) => {
    try {
      await api.delete(`/employees/${id}`);
      setEmployees(prev => prev.filter(emp => emp.id !== id));
    } catch (e: any) {
      console.error('Failed to delete employee', e);
      throw new Error('Failed to delete employee. Please try again.');
    }
  };

  const addLeaveRequest = async (request: Omit<LeaveRequest, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const created = await api.post('/api/employees/leave', request);
      setLeaveRequests(prev => [created, ...prev]);
    } catch (e: any) {
      console.error('Failed to create leave request', e);
      alert('Failed to create leave request. Please try again.');
    }
  };

  const updateLeaveRequest = async (id: string, updates: Partial<LeaveRequest>) => {
    setLeaveRequests(prev => prev.map(req =>
      req.id === id
        ? { ...req, ...updates, updatedAt: new Date().toISOString() }
        : req
    ));
    try { 
      // FIX: Update path to match backend route
      await api.patch(`/api/employees/leave/${id}`, updates); 
    } catch (error) {
      console.error('Failed to update leave request:', error);
      throw error;
    }
  };

  const deleteLeaveRequest = async (id: string) => {
    try {
      await api.delete(`/api/employees/leave/${id}`);
      setLeaveRequests(prev => prev.filter(req => req.id !== id));
    } catch (e: any) {
      console.error('Failed to delete leave request', e);
      throw new Error('Failed to delete leave request. Please try again.');
    }
  };

  const processPayroll = async (_employeeId: string, payrollData: Omit<Payroll, 'id' | 'createdAt'>) => {
    try {
      const created = await api.post('/employees/payroll', payrollData as any);
      setPayroll(prev => [created, ...prev]);
    } catch (e: any) {
      console.error('Failed to process payroll', e);
      alert('Failed to process payroll. Please try again.');
    }
  };

  const getEmployeeStats = () => {
    const totalEmployees = employees.length;
    const activeEmployees = employees.filter(emp => emp.status === 'Active').length;
    const onLeaveEmployees = employees.filter(emp => emp.status === 'On Leave').length;
    const departments = [...new Set(employees.map(emp => emp.department))].length;
    const pendingLeaveRequests = leaveRequests.filter(req => req.status === 'Pending').length;
    
    // Calculate monthly payroll from employee salaries (annual salary / 12)
    const totalPayroll = employees.reduce((sum, emp) => {
      const annualSalary = Number(emp.salary || 0);
      const monthlySalary = annualSalary / 12;
      return sum + monthlySalary;
    }, 0);

    return {
      totalEmployees,
      activeEmployees,
      onLeaveEmployees,
      departments,
      pendingLeaveRequests,
      totalPayroll
    };
  };

  return {
    employees,
    leaveRequests,
    payroll,
    isLoading,
    error,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    addLeaveRequest,
    updateLeaveRequest,
    deleteLeaveRequest,
    processPayroll,
    getEmployeeStats
  };
};