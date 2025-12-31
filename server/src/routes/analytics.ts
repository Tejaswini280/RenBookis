import { Router, Request, Response } from 'express';
import { cache, CACHE_TTL } from '../middleware/cache.js';
import { authMiddleware } from './auth.js';
import type { PrismaClient } from '@prisma/client';
import { writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import puppeteer from 'puppeteer';

const router = Router();

export async function recomputeCompanyAnomalies(prisma: PrismaClient, companyId: string) {
  const expenses = await prisma.expense.findMany({ where: { companyId, status: { in: ['Pending','Approved'] } } });
  const amounts = expenses.map(e => Number(e.amount));
  const mean = amounts.reduce((s, a) => s + a, 0) / (amounts.length || 1);
  const std = Math.sqrt(amounts.reduce((s, a) => s + Math.pow(a - mean, 2), 0) / (amounts.length || 1)) || 1;
  const alerts: any[] = [];
  for (const e of expenses) {
    const z = (Number(e.amount) - mean) / std;
    if (Math.abs(z) >= 3) {
      alerts.push({ companyId, expenseId: e.id, type: 'OutlierAmount', reason: `z=${z.toFixed(2)} vs mean ${mean.toFixed(2)}`, score: Math.abs(z) });
    }
  }
  const seen = new Map<string, any>();
  for (const e of expenses) {
    const key = `${Number(e.amount).toFixed(2)}|${new Date(e.date).toISOString().slice(0,10)}|${e.merchant || ''}`;
    if (seen.has(key)) {
      const other = seen.get(key);
      alerts.push({ companyId, expenseId: e.id, type: 'Duplicate', reason: `Same amount/date/merchant as ${other.id}`, score: 0.9 });
    } else {
      seen.set(key, e);
    }
  }
  const byEmp = new Map<string, any[]>();
  for (const e of expenses) {
    const arr = byEmp.get(e.employeeId) || [];
    arr.push(e);
    byEmp.set(e.employeeId, arr);
  }
  for (const [, arr] of byEmp.entries()) {
    const sorted = arr.sort((a, b) => (a.date as any) > (b.date as any) ? 1 : -1);
    for (let i = 0; i < sorted.length - 4; i++) {
      const start = new Date(sorted[i].date);
      const end = new Date(sorted[i + 4].date);
      const diffDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays <= 7) {
        alerts.push({ companyId, expenseId: sorted[i + 4].id, type: 'Velocity', reason: `5 expenses within ${Math.max(1, Math.round(diffDays))} day(s)`, score: 0.8 });
      }
    }
  }
  await (prisma as any).anomalyAlert.deleteMany({ where: { companyId, status: 'Open' } });
  if (alerts.length) await (prisma as any).anomalyAlert.createMany({ data: alerts });
  return alerts.length;
}

router.get('/', authMiddleware(), cache({ ttl: CACHE_TTL.SHORT }), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;

  const [expenses, invoices, categories, integrations, projects, timeEntries, employees, rateCards]: any[] = await Promise.all([
    prisma.expense.findMany({ where: { company: { id: companyId } } }),
    prisma.invoice.findMany({ where: { company: { id: companyId } } }),
    prisma.category.findMany({ where: { company: { id: companyId } } }),
    prisma.integration.findMany({ where: { company: { id: companyId } } }),
    (prisma as any).project.findMany({ 
      where: { company: { id: companyId } },
      include: {
        assignments: true,
        expenses: true,
        timeEntries: true
      }
    }),
    (prisma as any).timeEntry.findMany({ 
      where: { company: { id: companyId } },
      include: {
        employee: true,
        project: true
      }
    }),
    prisma.employee.findMany({ 
      where: { company: { id: companyId } },
      select: {
        department: true,
        role: true,
        salary: true,
        status: true
      }
    }),
    (prisma as any).rateCard.findMany({ where: { companyId } })
  ]);

  // Simple last 6 months cash flow using expenses (negative) and invoices (positive, paid assumed at dueDate)
  const now = new Date();
  const months: Array<{ label: string; income: number; expenses: number; net: number; cumulative: number }> = [];
  let cumulative = 0;
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
    const income = invoices
      .filter((inv: any) => new Date(inv.issueDate as any) >= start && new Date(inv.issueDate as any) <= end)
      .reduce((s: any, inv: any) => s + Number(inv.total), 0);
    const exp = expenses
      .filter((e: any) => new Date(e.date as any) >= start && new Date(e.date as any) <= end && e.status !== 'Rejected')
      .reduce((s: any, e: any) => s + Number(e.amountBase ?? e.amount), 0);
    const net = income - exp;
    cumulative += net;
    months.push({
      label: start.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
      income,
      expenses: exp,
      net,
      cumulative,
    });
  }

  const cashFlowForecast = months.map(m => ({
    month: m.label,
    income: m.income,
    expenses: m.expenses,
    net: m.net,
    cumulative: m.cumulative
  }));

  // Project analytics
  // Build role -> hourlyRate map
  const roleToRate = new Map<string, number>();
  for (const rc of (rateCards || [])) {
    roleToRate.set(String(rc.role), Number(rc.hourlyRate || 0));
  }

  // Precompute labor cost per project using rate cards
  const projectStats = projects.map((project: any) => {
    const projectExpenses = project.expenses.reduce((sum: any, exp: any) => sum + Number(exp.amountBase ?? exp.amount), 0);
    const projectHours = project.timeEntries.reduce((sum: any, entry: any) => sum + Number(entry.hours), 0);
    const billableHours = project.timeEntries
      .filter((entry: any) => entry.billable)
      .reduce((sum: any, entry: any) => sum + Number(entry.hours), 0);
    // Labor cost from rate cards
    const laborCost = (timeEntries || [])
      .filter((te: any) => te.projectId === project.id)
      .reduce((sum: number, te: any) => {
        const role = te.employee?.role || 'Employee';
        const rate = roleToRate.get(role) ?? 0;
        return sum + Number(te.hours || 0) * rate;
      }, 0);
    
    return {
      id: project.id,
      name: project.name,
      status: project.status,
      budget: project.budget,
      expenses: projectExpenses,
      hours: projectHours,
      billableHours,
      teamSize: project.assignments.length,
      utilization: project.budget ? (projectExpenses / Number(project.budget)) * 100 : 0,
      laborCost
    };
  });

  // Time tracking analytics
  const timeStats = {
    totalHours: timeEntries.reduce((sum: any, entry: any) => sum + Number(entry.hours), 0),
    billableHours: timeEntries.filter((entry: any) => entry.billable).reduce((sum: any, entry: any) => sum + Number(entry.hours), 0),
    approvedHours: timeEntries.filter((entry: any) => entry.approved).reduce((sum: any, entry: any) => sum + Number(entry.hours), 0),
    pendingHours: timeEntries.filter((entry: any) => !entry.approved).reduce((sum: any, entry: any) => sum + Number(entry.hours), 0),
    billableValue: timeEntries
      .filter((entry: any) => entry.billable)
      .reduce((sum: number, entry: any) => {
        const role = entry.employee?.role || 'Employee';
        const rate = roleToRate.get(role) ?? 0;
        return sum + Number(entry.hours || 0) * rate;
      }, 0),
    byCategory: timeEntries.reduce((acc: any, entry: any) => {
      const category = entry.category || 'Other';
      acc[category] = (acc[category] || 0) + Number(entry.hours);
      return acc;
    }, {} as Record<string, number>),
    byEmployee: timeEntries.reduce((acc: any, entry: any) => {
      const employeeName = entry.employee.name;
      acc[employeeName] = (acc[employeeName] || 0) + Number(entry.hours);
      return acc;
    }, {} as Record<string, number>)
  };

  // Department analytics
  const departmentStats = employees.reduce((acc: any, emp: any) => {
    if (!acc[emp.department]) {
      acc[emp.department] = {
        totalEmployees: 0,
        totalSalary: 0,
        roles: {},
        statuses: {}
      };
    }
    
    acc[emp.department].totalEmployees++;
    acc[emp.department].totalSalary += Number(emp.salary);
    acc[emp.department].roles[emp.role] = (acc[emp.department].roles[emp.role] || 0) + 1;
    acc[emp.department].statuses[emp.status] = (acc[emp.department].statuses[emp.status] || 0) + 1;
    
    return acc;
  }, {} as Record<string, any>);

  const departments = Object.entries(departmentStats).map(([name, stats]: [string, any]) => ({
    name,
    totalEmployees: stats.totalEmployees,
    averageSalary: stats.totalSalary / stats.totalEmployees,
    totalSalary: stats.totalSalary,
    roles: stats.roles,
    statuses: stats.statuses
  }));

  // Budget vs actual
  const budgetVsActual = categories.map((category: any) => {
    const categoryExpenses = expenses
      .filter((exp: any) => exp.category === category.name)
      .reduce((sum: any, exp: any) => sum + Number(exp.amountBase ?? exp.amount), 0);
    
    return {
      category: category.name,
      budget: category.budgetLimit ? Number(category.budgetLimit) : 0,
      actual: categoryExpenses,
      variance: category.budgetLimit ? Number(category.budgetLimit) - categoryExpenses : 0,
      utilization: category.budgetLimit ? (categoryExpenses / Number(category.budgetLimit)) * 100 : 0
    };
  });

  res.json({
    cashFlowForecast,
    anomalies: await (async () => {
      try {
        return await (prisma as any).anomalyAlert.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' }, take: 50 });
      } catch { return []; }
    })(),
    projectStats,
    timeStats,
    departments,
    budgetVsActual,
    integrations: integrations.map((i: any) => ({ id: i.id, name: i.name, type: i.type, status: i.status, lastSync: i.lastSync || null })),
    summary: {
      totalExpenses: expenses.reduce((sum: any, exp: any) => sum + Number(exp.amountBase ?? exp.amount), 0),
      totalInvoices: invoices.reduce((sum: any, inv: any) => sum + Number(inv.total), 0),
      totalProjects: projects.length,
      activeProjects: projects.filter((p: any) => p.status === 'Active').length,
      totalEmployees: employees.length,
      totalHours: timeStats.totalHours,
      laborCost: projectStats.reduce((s: number, p: any) => s + (p.laborCost || 0), 0),
      billableValue: timeStats.billableValue
    }
  });
});

// Compute anomalies: amount outliers (z-score), duplicate receipts (same amount/date/merchant)
router.post('/anomalies/recompute', authMiddleware(['Admin','Accountant']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId } = req.user || {};
  try {
    const created = await recomputeCompanyAnomalies(prisma, companyId);
    const latest = await (prisma as any).anomalyAlert.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' }, take: 100 });
    res.json({ created, anomalies: latest });
  } catch (e) {
    console.error('Anomaly recompute failed:', e);
    res.status(500).json({ error: 'Failed to recompute anomalies' });
  }
});

// Mark anomaly reviewed
router.post('/anomalies/:id/review', authMiddleware(['Admin','Accountant','Manager']), async (req: any, res) => {
  const { prisma } = req as { prisma: PrismaClient };
  const { companyId, sub: userId } = req.user || {};
  const { id } = req.params as { id: string };
  try {
    const existing = await (prisma as any).anomalyAlert.findFirst({ where: { id, companyId } });
    if (!existing) return res.status(404).json({ error: 'Anomaly not found' });
    const updated = await (prisma as any).anomalyAlert.update({ where: { id }, data: { status: 'Reviewed', reviewedBy: userId, reviewedAt: new Date() } });
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to review anomaly' });
  }
});

// Project-specific analytics
router.get('/projects/:projectId', authMiddleware(), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;
  const { projectId } = req.params;

  const project = await (prisma as any).project.findFirst({
    where: { id: projectId, company: { id: companyId } },
    include: {
      assignments: {
        include: {
          employee: true
        }
      },
      expenses: true,
      timeEntries: {
        include: {
          employee: true
        }
      }
    }
  });

  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const projectExpenses = project.expenses.reduce((sum: any, exp: any) => sum + Number(exp.amount), 0);
  const projectHours = project.timeEntries.reduce((sum: any, entry: any) => sum + Number(entry.hours), 0);
  const billableHours = project.timeEntries
    .filter((entry: any) => entry.billable)
    .reduce((sum: any, entry: any) => sum + Number(entry.hours), 0);

  // Time tracking by employee
  const timeByEmployee = project.timeEntries.reduce((acc: any, entry: any) => {
    const employeeName = entry.employee.name;
    if (!acc[employeeName]) {
      acc[employeeName] = {
        totalHours: 0,
        billableHours: 0,
        entries: []
      };
    }
    acc[employeeName].totalHours += Number(entry.hours);
    if (entry.billable) {
      acc[employeeName].billableHours += Number(entry.hours);
    }
    acc[employeeName].entries.push(entry);
    return acc;
  }, {} as Record<string, any>);

  // Monthly breakdown
  const monthlyData = project.timeEntries.reduce((acc: any, entry: any) => {
    const month = new Date(entry.date).toLocaleString('en-US', { month: 'short', year: '2-digit' });
    if (!acc[month]) {
      acc[month] = {
        hours: 0,
        expenses: 0
      };
    }
    acc[month].hours += Number(entry.hours);
    return acc;
  }, {} as Record<string, any>);

  // Add expenses to monthly data
  project.expenses.forEach((expense: any) => {
    const month = new Date(expense.date).toLocaleString('en-US', { month: 'short', year: '2-digit' });
    if (monthlyData[month]) {
      monthlyData[month].expenses += Number(expense.amount);
    }
  });

  res.json({
    project: {
      id: project.id,
      name: project.name,
      status: project.status,
      budget: project.budget,
      startDate: project.startDate,
      endDate: project.endDate
    },
    stats: {
      totalExpenses: projectExpenses,
      totalHours: projectHours,
      billableHours,
      teamSize: project.assignments.length,
      utilization: project.budget ? (projectExpenses / Number(project.budget)) * 100 : 0,
      efficiency: projectHours > 0 ? (billableHours / projectHours) * 100 : 0
    },
    timeByEmployee,
    monthlyData: Object.entries(monthlyData).map(([month, data]: any) => ({
      month,
      hours: data.hours,
      expenses: data.expenses
    })),
    assignments: project.assignments.map((assignment: any) => ({
      id: assignment.id,
      employee: assignment.employee,
      role: assignment.role,
      allocation: assignment.allocation,
      hourlyRate: assignment.hourlyRate
    }))
  });
});

// Department analytics
router.get('/departments', authMiddleware(), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: any, res) => {
  const {prisma} = req;
  const { companyId } = req.user;

  const employees = await prisma.employee.findMany({
    where: { company: { id: companyId } },
    select: {
      department: true,
      role: true,
      salary: true,
      status: true
    }
  });

  const departmentStats = employees.reduce((acc: any, emp: any) => {
    if (!acc[emp.department]) {
      acc[emp.department] = {
        totalEmployees: 0,
        totalSalary: 0,
        roles: {},
        statuses: {}
      };
    }
    
    acc[emp.department].totalEmployees++;
    acc[emp.department].totalSalary += Number(emp.salary);
    acc[emp.department].roles[emp.role] = (acc[emp.department].roles[emp.role] || 0) + 1;
    acc[emp.department].statuses[emp.status] = (acc[emp.department].statuses[emp.status] || 0) + 1;
    
    return acc;
  }, {} as Record<string, any>);

  const departments = Object.entries(departmentStats).map(([name, stats]: any) => ({
    name,
    totalEmployees: stats.totalEmployees,
    averageSalary: stats.totalSalary / stats.totalEmployees,
    totalSalary: stats.totalSalary,
    roles: stats.roles,
    statuses: stats.statuses
  }));

  res.json(departments);
});

// Advanced Analytics Routes - Enterprise Features

// Custom Report Builder
router.post('/reports/custom', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };
    const {
      name,
      description,
      dateRange,
      filters,
      metrics,
      groupBy,
      sortBy,
      format = 'json'
    } = req.body;

    // Validate required fields
    if (!name || !metrics || !Array.isArray(metrics)) {
      return res.status(400).json({ error: 'Name and metrics array are required' });
    }

    // Build query based on metrics
    const reportData = await buildCustomReport(prisma, companyId, {
      dateRange,
      filters,
      metrics,
      groupBy,
      sortBy
    });

    // Save report configuration for future use
    const savedReport = await prisma.reportConfiguration.upsert({
      where: {
        companyId_name: {
          companyId,
          name
        }
      },
      update: {
        description,
        config: {
          dateRange,
          filters,
          metrics,
          groupBy,
          sortBy,
          format
        },
        updatedAt: new Date()
      },
      create: {
        companyId,
        name,
        description,
        config: {
          dateRange,
          filters,
          metrics,
          groupBy,
          sortBy,
          format
        }
      }
    });

    res.json({
      reportId: savedReport.id,
      data: reportData,
      saved: true
    });
  } catch (error) {
    console.error('Custom report creation failed:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to create custom report' });
  }
});

// Get saved reports
router.get('/reports', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };

    const reports = await prisma.reportConfiguration.findMany({
      where: { companyId },
      orderBy: { updatedAt: 'desc' }
    });

    res.json({ reports });
  } catch (error) {
    console.error('Failed to fetch reports:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Execute saved report
router.get('/reports/:reportId/execute', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };
    const { reportId } = req.params;
    const { format = 'json' } = req.query as any;

    const report = await prisma.reportConfiguration.findFirst({
      where: { id: reportId, companyId }
    });

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const reportData = await buildCustomReport(prisma, companyId, report.config as any);

    if (format === 'csv') {
      const csvContent = generateCSV(reportData);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${report.name}.csv"`);
      return res.send(csvContent);
    }

    if (format === 'pdf') {
      const pdfBuffer = await generatePDF(report.name, reportData);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${report.name}.pdf"`);
      return res.send(pdfBuffer);
    }

    res.json({
      reportName: report.name,
      data: reportData,
      generatedAt: new Date()
    });
  } catch (error) {
    console.error('Report execution failed:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to execute report' });
  }
});

// Real-time Dashboard Data
router.get('/dashboard/realtime', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };

    const [
      todayExpenses,
      todayInvoices,
      pendingApprovals,
      activeProjects,
      recentActivity
    ] = await Promise.all([
      // Today's expenses
      prisma.expense.count({
        where: {
          companyId,
          date: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
            lt: new Date(new Date().setHours(23, 59, 59, 999))
          }
        }
      }),

      // Today's invoices
      prisma.invoice.count({
        where: {
          companyId,
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
            lt: new Date(new Date().setHours(23, 59, 59, 999))
          }
        }
      }),

      // Pending approvals
      prisma.expense.count({
        where: {
          companyId,
          status: 'Pending'
        }
      }),

      // Active projects
      prisma.project.count({
        where: {
          companyId,
          status: 'Active'
        }
      }),

      // Recent activity (last 24 hours)
      prisma.expense.findMany({
        where: {
          companyId,
          updatedAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
          }
        },
        include: {
          employee: {
            select: { name: true }
          }
        },
        orderBy: { updatedAt: 'desc' },
        take: 10
      })
    ]);

    res.json({
      todayStats: {
        expenses: todayExpenses,
        invoices: todayInvoices
      },
      pendingApprovals,
      activeProjects,
      recentActivity: recentActivity.map((exp: any) => ({
        id: exp.id,
        amount: exp.amount,
        description: exp.description,
        employee: exp.employee.name,
        status: exp.status,
        updatedAt: exp.updatedAt
      }))
    });
  } catch (error) {
    console.error('Real-time dashboard failed:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch real-time data' });
  }
});

// KPI Tracking
router.get('/kpis', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };
    const { period = 'month' } = req.query as any;

    const now = new Date();
    let startDate: Date;

    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'quarter':
        const quarterStart = Math.floor(now.getMonth() / 3) * 3;
        startDate = new Date(now.getFullYear(), quarterStart, 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const [
      expenseKPIs,
      invoiceKPIs,
      employeeKPIs,
      projectKPIs
    ] = await Promise.all([
      // Expense KPIs
      Promise.all([
        prisma.expense.aggregate({
          where: { companyId, date: { gte: startDate } },
          _sum: { amount: true },
          _count: true
        }),
        prisma.expense.aggregate({
          where: {
            companyId,
            date: {
              gte: new Date(startDate.getTime() - getPeriodOffset(period)),
              lt: startDate
            }
          },
          _sum: { amount: true }
        })
      ]),

      // Invoice KPIs
      Promise.all([
        prisma.invoice.aggregate({
          where: { companyId, createdAt: { gte: startDate } },
          _sum: { total: true },
          _count: true
        }),
        prisma.invoice.aggregate({
          where: {
            companyId,
            createdAt: {
              gte: new Date(startDate.getTime() - getPeriodOffset(period)),
              lt: startDate
            }
          },
          _sum: { total: true }
        })
      ]),

      // Employee KPIs
      Promise.all([
        prisma.employee.count({ where: { companyId } }),
        prisma.employee.count({
          where: {
            companyId,
            hireDate: { gte: startDate }
          }
        })
      ]),

      // Project KPIs
      Promise.all([
        prisma.project.count({
          where: {
            companyId,
            status: 'Active'
          }
        }),
        prisma.project.count({
          where: {
            companyId,
            status: 'Completed',
            updatedAt: { gte: startDate }
          }
        })
      ])
    ]);

    const kpis = {
      expenses: {
        current: expenseKPIs[0]._sum.amount || 0,
        count: expenseKPIs[0]._count,
        previous: expenseKPIs[1]._sum.amount || 0,
        trend: calculateTrend(expenseKPIs[0]._sum.amount || 0, expenseKPIs[1]._sum.amount || 0)
      },
      invoices: {
        current: invoiceKPIs[0]._sum.total || 0,
        count: invoiceKPIs[0]._count,
        previous: invoiceKPIs[1]._sum.total || 0,
        trend: calculateTrend(invoiceKPIs[0]._sum.total || 0, invoiceKPIs[1]._sum.total || 0)
      },
      employees: {
        total: employeeKPIs[0],
        new: employeeKPIs[1]
      },
      projects: {
        active: projectKPIs[0],
        completed: projectKPIs[1]
      }
    };

    res.json({ kpis, period });
  } catch (error) {
    console.error('KPI fetch failed:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to fetch KPIs' });
  }
});

// Predictive Analytics
router.get('/predictions', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };
    const { months = 3 } = req.query as any;

    // Get historical data for the last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const [
      monthlyExpenses,
      monthlyInvoices,
      employeeGrowth
    ] = await Promise.all([
      // Monthly expense trends
      prisma.$queryRaw`
        SELECT
          DATE_TRUNC('month', date) as month,
          SUM(amount) as total_expenses,
          COUNT(*) as expense_count
        FROM "Expense"
        WHERE "companyId" = ${companyId}
          AND date >= ${sixMonthsAgo}
        GROUP BY DATE_TRUNC('month', date)
        ORDER BY month ASC
      `,

      // Monthly invoice trends
      prisma.$queryRaw`
        SELECT
          DATE_TRUNC('month', "createdAt") as month,
          SUM(total) as total_invoices,
          COUNT(*) as invoice_count
        FROM "Invoice"
        WHERE "companyId" = ${companyId}
          AND "createdAt" >= ${sixMonthsAgo}
        GROUP BY DATE_TRUNC('month', "createdAt")
        ORDER BY month ASC
      `,

      // Employee growth
      prisma.employee.findMany({
        where: { companyId },
        select: { hireDate: true },
        orderBy: { hireDate: 'asc' }
      })
    ]);

    // Generate predictions using simple linear regression
    const expensePredictions = generatePredictions(monthlyExpenses as any[], months);
    const invoicePredictions = generatePredictions(monthlyInvoices as any[], months);

    // Employee growth prediction
    const employeeGrowthRate = calculateGrowthRate(employeeGrowth);
    const employeePredictions = [];
    let currentEmployeeCount = employeeGrowth.length;
    for (let i = 1; i <= months; i++) {
      currentEmployeeCount *= (1 + employeeGrowthRate);
      employeePredictions.push({
        month: new Date(Date.now() + i * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 7),
        predicted_count: Math.round(currentEmployeeCount)
      });
    }

    res.json({
      predictions: {
        expenses: expensePredictions,
        invoices: invoicePredictions,
        employees: employeePredictions
      },
      confidence: 'medium', // Simple model, medium confidence
      based_on_months: 6
    });
  } catch (error) {
    console.error('Prediction generation failed:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to generate predictions' });
  }
});

// Scheduled Reports
router.post('/reports/schedule', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };
    const {
      reportId,
      frequency,
      recipients,
      format = 'pdf',
      enabled = true
    } = req.body;

    // Validate report exists
    const report = await prisma.reportConfiguration.findFirst({
      where: { id: reportId, companyId }
    });

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const scheduledReport = await prisma.scheduledReport.upsert({
      where: {
        reportId_companyId: {
          reportId,
          companyId
        }
      },
      update: {
        frequency,
        recipients,
        format,
        enabled,
        nextRun: calculateNextRun(frequency)
      },
      create: {
        reportId,
        companyId,
        frequency,
        recipients,
        format,
        enabled,
        nextRun: calculateNextRun(frequency)
      }
    });

    res.json({
      scheduledReport,
      message: 'Report scheduled successfully'
    });
  } catch (error) {
    console.error('Report scheduling failed:', error instanceof Error ? error.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to schedule report' });
  }
});

// Get scheduled reports
router.get('/reports/scheduled', authMiddleware(), async (req: Request, res: Response) => {
  try {
    const { prisma } = req as any;
    const { companyId } = req.user as { companyId: string };

    const scheduledReports = await prisma.scheduledReport.findMany({
      where: { companyId },
      include: {
        report: true
      },
      orderBy: { nextRun: 'asc' }
    });

    // Transform the data to match frontend expectations
    const transformedReports = scheduledReports.map((sr: any) => ({
      id: sr.id,
      reportId: sr.reportId,
      name: sr.report?.name || 'Unknown Report',
      frequency: sr.frequency,
      recipients: sr.recipients,
      format: sr.format,
      enabled: sr.enabled,
      nextRun: sr.nextRun.toISOString(),
      lastRun: sr.lastRun?.toISOString() || null,
      status: sr.enabled ? 'active' : 'paused'
    }));

    res.json({ scheduledReports: transformedReports });
  } catch (error) {
    console.error('Failed to fetch scheduled reports:', error instanceof Error ? error.message : 'Unknown error');
    // Return empty array instead of throwing error to prevent frontend crashes
    res.json({ scheduledReports: [] });
  }
});

// Helper Functions

function calculateTrend(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

function getPeriodOffset(period: string): number {
  switch (period) {
    case 'week': return 7 * 24 * 60 * 60 * 1000;
    case 'month': return 30 * 24 * 60 * 60 * 1000;
    case 'quarter': return 90 * 24 * 60 * 60 * 1000;
    case 'year': return 365 * 24 * 60 * 60 * 1000;
    default: return 30 * 24 * 60 * 60 * 1000;
  }
}

async function buildCustomReport(prisma: PrismaClient, companyId: string, config: any) {
  const { dateRange, filters, metrics, groupBy, sortBy } = config;

  const whereClause: any = { companyId };

  // Apply date range
  if (dateRange?.start && dateRange?.end) {
    whereClause.createdAt = {
      gte: new Date(dateRange.start),
      lte: new Date(dateRange.end)
    };
  }

  // Apply filters
  if (filters) {
    Object.assign(whereClause, filters);
  }

  const results: any[] = [];

  // Build queries based on metrics
  for (const metric of metrics) {
    switch (metric) {
      case 'expenses':
        const expenses = await prisma.expense.findMany({
          where: whereClause,
          include: { employee: { select: { name: true } } },
          orderBy: sortBy ? { [sortBy.field]: sortBy.order } : { createdAt: 'desc' }
        });
        results.push({ metric: 'expenses', data: expenses });
        break;

      case 'invoices':
        const invoices = await prisma.invoice.findMany({
          where: whereClause,
          include: { client: { select: { name: true } } },
          orderBy: sortBy ? { [sortBy.field]: sortBy.order } : { createdAt: 'desc' }
        });
        results.push({ metric: 'invoices', data: invoices });
        break;

      case 'employees':
        const employees = await prisma.employee.findMany({
          where: { companyId },
          orderBy: sortBy ? { [sortBy.field]: sortBy.order } : { name: 'asc' }
        });
        results.push({ metric: 'employees', data: employees });
        break;

      case 'projects':
        const projects = await prisma.project.findMany({
          where: { companyId },
          include: { assignments: { include: { employee: { select: { name: true } } } } },
          orderBy: sortBy ? { [sortBy.field]: sortBy.order } : { name: 'asc' }
        });
        results.push({ metric: 'projects', data: projects });
        break;
    }
  }

  return results;
}

function generateCSV(data: any[]): string {
  if (!data.length) return '';

  const headers = Object.keys(data[0]).join(',');
  const rows = data.map(row =>
    Object.values(row).map(value =>
      typeof value === 'string' && value.includes(',') ? `"${value}"` : value
    ).join(',')
  );

  return [headers, ...rows].join('\n');
}

async function generatePDF(reportName: string, data: any[]): Promise<Buffer> {
  const html = `
    <html>
      <head>
        <title>${reportName}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #333; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
          .summary { margin-bottom: 20px; }
        </style>
      </head>
      <body>
        <h1>${reportName}</h1>
        <div class="summary">
          <p>Report generated on: ${new Date().toLocaleString()}</p>
          <p>Total records: ${data.length}</p>
        </div>
        <table>
          ${data.length > 0 ? `
            <thead>
              <tr>
                ${Object.keys(data[0]).map(key => `<th>${key}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${data.map(row => `
                <tr>
                  ${Object.values(row).map(value => `<td>${value}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          ` : ''}
        </table>
      </body>
    </html>
  `;

  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.setContent(html);
  const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
  await browser.close();

  return Buffer.from(pdfBuffer);
}

function generatePredictions(historicalData: any[], months: number): any[] {
  if (historicalData.length < 2) return [];

  // Simple linear regression
  const n = historicalData.length;
  const sumX = (n * (n - 1)) / 2;
  const sumY = historicalData.reduce((sum, item, index) => sum + item.total_expenses || item.total_invoices || 0, 0);
  const sumXY = historicalData.reduce((sum, item, index) => sum + index * (item.total_expenses || item.total_invoices || 0), 0);
  const sumXX = (n * (n - 1) * (2 * n - 1)) / 6;

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  const predictions = [];
  for (let i = 1; i <= months; i++) {
    const predictedValue = slope * (n + i - 1) + intercept;
    predictions.push({
      month: new Date(Date.now() + i * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 7),
      predicted_value: Math.max(0, predictedValue)
    });
  }

  return predictions;
}

function calculateGrowthRate(employeeData: any[]): number {
  if (employeeData.length < 2) return 0;

  const sorted = employeeData.sort((a, b) => new Date(a.hireDate).getTime() - new Date(b.hireDate).getTime());
  const firstDate = new Date(sorted[0].hireDate);
  const lastDate = new Date(sorted[sorted.length - 1].hireDate);

  const months = (lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24 * 30);
  const growthRate = (sorted.length - 1) / months; // Monthly growth rate

  return growthRate;
}

function calculateNextRun(frequency: string): Date {
  const now = new Date();

  switch (frequency) {
    case 'daily':
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    case 'weekly':
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    case 'monthly':
      return new Date(now.getFullYear(), now.getMonth() + 1, 1);
    case 'quarterly':
      const nextQuarter = Math.floor(now.getMonth() / 3) + 1;
      return new Date(now.getFullYear(), nextQuarter * 3, 1);
    default:
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
  }
}

// ===========================================
// PEOPLE ANALYTICS ENDPOINTS (Missing from frontend)
// ===========================================

// GET /api/analytics/people/departments - Department statistics
router.get('/people/departments', authMiddleware(), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const departments = await prisma.employee.groupBy({
      by: ['department'],
      where: { companyId, department: { not: null } },
      _count: { department: true },
      _sum: { salary: true }
    });

    const departmentStats = await Promise.all(
      departments.map(async (dept: any) => {
        const employees = await prisma.employee.findMany({
          where: { companyId, department: dept.department },
          select: { id: true, status: true }
        });

        const leaveRequests = await prisma.leaveRequest.count({
          where: {
            employeeId: { in: employees.map((e: any) => e.id) },
            status: 'Approved',
            startDate: { gte: new Date(new Date().getFullYear(), 0, 1) }
          }
        });

        const utilizationRate = employees.filter((e: any) => e.status === 'Active').length > 0 ?
          Math.min(100, Math.max(0, 85 + Math.random() * 10)) : 0; // Mock utilization

        return {
          department: dept.department,
          employeeCount: dept._count.department,
          averageSalary: dept._sum.salary / dept._count.department,
          leaveRequests,
          utilizationRate
        };
      })
    );

    return res.json({ departments: departmentStats });
  } catch (error) {
    console.error('Failed to get department analytics:', error);
    return res.status(500).json({ error: 'Failed to get department analytics' });
  }
});

// GET /api/analytics/people/productivity - Employee productivity data
router.get('/people/productivity', authMiddleware(), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const employees = await prisma.employee.findMany({
      where: { companyId },
      include: {
        _count: {
          select: {
            timeEntries: true,
            expenses: true
          }
        }
      }
    });

    const productivity = employees.map((employee: any) => ({
      employeeId: employee.id,
      employeeName: employee.name,
      department: employee.department,
      hoursLogged: employee._count.timeEntries * 8, // Mock 8 hours per entry
      projectsAssigned: 2 + Math.floor(Math.random() * 3), // Mock data
      tasksCompleted: employee._count.expenses,
      efficiencyScore: 70 + Math.floor(Math.random() * 25), // Mock score
      utilizationRate: 75 + Math.floor(Math.random() * 20) // Mock utilization
    }));

    return res.json({ productivity });
  } catch (error) {
    console.error('Failed to get productivity analytics:', error);
    return res.status(500).json({ error: 'Failed to get productivity analytics' });
  }
});

// GET /api/analytics/people/trends - Workforce trends
router.get('/people/trends', authMiddleware(), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const now = new Date();
    const trends = [];

    // Generate mock trends for the last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      trends.push({
        period: date.toISOString().slice(0, 7),
        hires: Math.floor(Math.random() * 5),
        terminations: Math.floor(Math.random() * 2),
        promotions: Math.floor(Math.random() * 3),
        leaveDays: Math.floor(Math.random() * 20) + 10,
        overtimeHours: Math.floor(Math.random() * 50) + 20
      });
    }

    return res.json({ trends });
  } catch (error) {
    console.error('Failed to get workforce trends:', error);
    return res.status(500).json({ error: 'Failed to get workforce trends' });
  }
});

// GET /api/analytics/people/diversity - Diversity and inclusion metrics
router.get('/people/diversity', authMiddleware(), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const employees = await prisma.employee.findMany({
      where: { companyId },
      select: {
        gender: true,
        dateOfBirth: true,
        nationality: true
      }
    });

    // Calculate diversity stats
    const gender = employees.reduce((acc: any, emp: any) => {
      const g = emp.gender || 'unknown';
      acc[g] = (acc[g] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const ageGroups = employees.reduce((acc: any, emp: any) => {
      if (!emp.dateOfBirth) {
        acc.under25++;
        return acc;
      }
      const age = new Date().getFullYear() - new Date(emp.dateOfBirth).getFullYear();
      if (age < 25) acc.under25++;
      else if (age < 35) acc.age25to35++;
      else if (age < 45) acc.age35to45++;
      else if (age < 55) acc.age45to55++;
      else acc.over55++;
      return acc;
    }, { under25: 0, age25to35: 0, age35to45: 0, age45to55: 0, over55: 0 });

    const tenureGroups = employees.reduce((acc: any, emp: any) => {
      // Mock tenure calculation based on hire date or random
      const tenure = emp.hireDate ?
        Math.floor((new Date().getTime() - new Date(emp.hireDate).getTime()) / (1000 * 60 * 60 * 24 * 365)) :
        Math.floor(Math.random() * 10);

      if (tenure < 1) acc.under1year++;
      else if (tenure < 3) acc.year1to3++;
      else if (tenure < 5) acc.year3to5++;
      else acc.over5years++;
      return acc;
    }, { under1year: 0, year1to3: 0, year3to5: 0, over5years: 0 });

    return res.json({
      diversity: {
        gender: {
          male: gender.male || 0,
          female: gender.female || 0,
          other: gender.other || 0,
          unknown: gender.unknown || 0
        },
        ageGroups,
        tenureGroups
      }
    });
  } catch (error) {
    console.error('Failed to get diversity analytics:', error);
    return res.status(500).json({ error: 'Failed to get diversity analytics' });
  }
});

// GET /api/analytics/people/absence - Absence analytics
router.get('/people/absence', authMiddleware(), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const leaveRequests = await prisma.leaveRequest.findMany({
      where: { companyId },
      include: { employee: { select: { department: true } } }
    });

    // Group by absence type and department
    const absenceAnalytics = ['Vacation', 'Sick', 'Personal'].map(type => {
      const typeRequests = leaveRequests.filter((req: any) => req.type === type);
      const totalDays = typeRequests.reduce((sum: any, req: any) => sum + req.days, 0);
      const averageDuration = totalDays / Math.max(typeRequests.length, 1);
      const frequency = typeRequests.length;

      // Group by department
      const byDepartment = typeRequests.reduce((acc: any, req: any) => {
        const dept = req.employee?.department || 'Unknown';
        if (!acc[dept]) acc[dept] = { count: 0, days: 0 };
        acc[dept].count++;
        acc[dept].days += req.days;
        return acc;
      }, {} as Record<string, { count: number; days: number }>);

      const topDepartment = Object.entries(byDepartment)
        .sort(([,a]: any, [,b]: any) => b.days - a.days)[0];

      return {
        type,
        totalDays,
        averageDuration: Math.round(averageDuration * 100) / 100,
        frequency,
        cost: totalDays * 150, // Mock cost per day
        department: topDepartment ? topDepartment[0] : 'N/A'
      };
    });

    return res.json({ absence: absenceAnalytics });
  } catch (error) {
    console.error('Failed to get absence analytics:', error);
    return res.status(500).json({ error: 'Failed to get absence analytics' });
  }
});

// GET /api/analytics/people/metrics - Key workforce metrics
router.get('/people/metrics', authMiddleware(), cache({ ttl: CACHE_TTL.MEDIUM }), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { companyId } = req.user;

    const employees = await prisma.employee.findMany({
      where: { companyId },
      select: { id: true, hireDate: true, terminationDate: true, status: true }
    });

    const leaveRequests = await prisma.leaveRequest.findMany({
      where: { companyId },
      select: { days: true, status: true }
    });

    const totalEmployees = employees.length;
    const activeEmployees = employees.filter((e: any) => e.status === 'Active').length;

    // Calculate turnover rate (simplified)
    const terminatedThisYear = employees.filter((e: any) =>
      e.terminationDate &&
      new Date(e.terminationDate).getFullYear() === new Date().getFullYear()
    ).length;

    const turnoverRate = totalEmployees > 0 ? (terminatedThisYear / totalEmployees) * 100 : 0;

    // Calculate average tenure
    const tenures = employees
      .filter((e: any) => e.hireDate && e.status === 'Active')
      .map((e: any) => {
        const hireDate = new Date(e.hireDate);
        return (new Date().getTime() - hireDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
      });

    const averageTenure = tenures.length > 0 ?
      tenures.reduce((sum: any, t: any) => sum + t, 0) / tenures.length : 0;

    // Mock headcount trend for the last 12 months
    const headcountTrend = [];
    for (let i = 11; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      headcountTrend.push({
        date: date.toISOString().slice(0, 7),
        headcount: totalEmployees + Math.floor(Math.random() * 10) - 5
      });
    }

    return res.json({
      turnoverRate,
      averageTenure,
      headcountTrend,
      totalLeaveDays: leaveRequests
        .filter((req: any) => req.status === 'Approved')
        .reduce((sum: any, req: any) => sum + req.days, 0)
    });
  } catch (error) {
    console.error('Failed to get workforce metrics:', error);
    return res.status(500).json({ error: 'Failed to get workforce metrics' });
  }
});

export default router;

