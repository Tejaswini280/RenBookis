import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Progress } from '../ui/Progress';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/Dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import {
  Receipt,
  Calculator,
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  Target,
  TrendingUp,
  TrendingDown,
  Download,
  Upload,
  Settings,
  Calendar,
  Globe
} from 'lucide-react';
import { toast } from '../../hooks/use-toast';

interface TaxCalculation {
  id: string;
  taxType: 'income' | 'sales' | 'property' | 'payroll' | 'capital_gains';
  jurisdiction: string;
  period: string;
  grossIncome: number;
  deductions: number;
  taxableIncome: number;
  taxRate: number;
  taxAmount: number;
  status: 'calculated' | 'filed' | 'paid' | 'overdue';
  dueDate: Date;
  filingDate?: Date;
  paymentDate?: Date;
}

interface TaxFiling {
  id: string;
  formType: string;
  jurisdiction: string;
  taxYear: number;
  period: string;
  status: 'draft' | 'ready' | 'filed' | 'accepted' | 'rejected';
  dueDate: Date;
  filedDate?: Date;
  amountDue: number;
  amountPaid: number;
  autoFiled: boolean;
}

interface TaxOptimization {
  id: string;
  strategy: string;
  potentialSavings: number;
  implementationEffort: 'low' | 'medium' | 'high';
  riskLevel: 'low' | 'medium' | 'high';
  description: string;
  deadline?: Date;
  status: 'recommended' | 'implemented' | 'dismissed';
}

export const TaxAutomation: React.FC = () => {
  const [selectedJurisdiction, setSelectedJurisdiction] = useState('US');
  const [selectedPeriod, setSelectedPeriod] = useState('2024-Q4');
  const [showTaxCalculator, setShowTaxCalculator] = useState(false);
  const [showFilingDialog, setShowFilingDialog] = useState(false);
  const [selectedFiling, setSelectedFiling] = useState<TaxFiling | null>(null);

  // Mock tax calculations
  const taxCalculations: TaxCalculation[] = useMemo(() => [
    {
      id: '1',
      taxType: 'income',
      jurisdiction: 'US',
      period: '2024',
      grossIncome: 850000,
      deductions: 125000,
      taxableIncome: 725000,
      taxRate: 0.32,
      taxAmount: 232000,
      status: 'calculated',
      dueDate: new Date('2025-04-15')
    },
    {
      id: '2',
      taxType: 'sales',
      jurisdiction: 'CA',
      period: '2024-Q4',
      grossIncome: 125000,
      deductions: 0,
      taxableIncome: 125000,
      taxRate: 0.0825,
      taxAmount: 10313,
      status: 'filed',
      dueDate: new Date('2025-01-31'),
      filingDate: new Date('2025-01-15'),
      paymentDate: new Date('2025-01-15')
    },
    {
      id: '3',
      taxType: 'payroll',
      jurisdiction: 'US',
      period: '2024-Q4',
      grossIncome: 250000,
      deductions: 0,
      taxableIncome: 250000,
      taxRate: 0.153,
      taxAmount: 38250,
      status: 'paid',
      dueDate: new Date('2025-01-31'),
      filingDate: new Date('2025-01-20'),
      paymentDate: new Date('2025-01-20')
    },
    {
      id: '4',
      taxType: 'capital_gains',
      jurisdiction: 'US',
      period: '2024',
      grossIncome: 150000,
      deductions: 0,
      taxableIncome: 150000,
      taxRate: 0.20,
      taxAmount: 30000,
      status: 'calculated',
      dueDate: new Date('2025-04-15')
    }
  ], []);

  // Mock tax filings
  const taxFilings: TaxFiling[] = useMemo(() => [
    {
      id: '1',
      formType: '1040',
      jurisdiction: 'US',
      taxYear: 2024,
      period: 'annual',
      status: 'draft',
      dueDate: new Date('2025-04-15'),
      amountDue: 232000,
      amountPaid: 0,
      autoFiled: false
    },
    {
      id: '2',
      formType: '941',
      jurisdiction: 'US',
      taxYear: 2024,
      period: 'Q4',
      status: 'filed',
      dueDate: new Date('2025-01-31'),
      filedDate: new Date('2025-01-20'),
      amountDue: 38250,
      amountPaid: 38250,
      autoFiled: true
    },
    {
      id: '3',
      formType: 'CA-565',
      jurisdiction: 'CA',
      taxYear: 2024,
      period: 'Q4',
      status: 'accepted',
      dueDate: new Date('2025-01-31'),
      filedDate: new Date('2025-01-15'),
      amountDue: 10313,
      amountPaid: 10313,
      autoFiled: true
    }
  ], []);

  // Mock tax optimization strategies
  const taxOptimizations: TaxOptimization[] = useMemo(() => [
    {
      id: '1',
      strategy: 'R&D Tax Credit Maximization',
      potentialSavings: 45000,
      implementationEffort: 'medium',
      riskLevel: 'low',
      description: 'Increase qualified R&D expenses through strategic project planning',
      deadline: new Date('2025-03-15'),
      status: 'recommended'
    },
    {
      id: '2',
      strategy: 'Section 179 Deduction Optimization',
      potentialSavings: 28000,
      implementationEffort: 'low',
      riskLevel: 'low',
      description: 'Accelerate equipment purchases to qualify for full deduction',
      deadline: new Date('2024-12-31'),
      status: 'recommended'
    },
    {
      id: '3',
      strategy: 'Retirement Plan Contribution Increase',
      potentialSavings: 18500,
      implementationEffort: 'low',
      riskLevel: 'low',
      description: 'Maximize pre-tax retirement contributions for tax deferral',
      deadline: new Date('2024-12-31'),
      status: 'implemented'
    },
    {
      id: '4',
      strategy: 'State Tax Nexus Review',
      potentialSavings: 32000,
      implementationEffort: 'high',
      riskLevel: 'medium',
      description: 'Evaluate and potentially eliminate unnecessary state tax filings',
      status: 'recommended'
    }
  ], []);

  const totalTaxLiability = taxCalculations.reduce((sum, calc) => sum + calc.taxAmount, 0);
  const totalPaid = taxCalculations
    .filter(calc => calc.status === 'paid')
    .reduce((sum, calc) => sum + calc.taxAmount, 0);
  const totalOutstanding = totalTaxLiability - totalPaid;

  const upcomingFilings = taxFilings.filter(filing =>
    filing.status !== 'filed' && filing.dueDate > new Date()
  ).sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());

  const overdueFilings = taxFilings.filter(filing =>
    filing.status !== 'filed' && filing.dueDate < new Date()
  );

  const getStatusColor = (status: TaxCalculation['status'] | TaxFiling['status']) => {
    switch (status) {
      case 'calculated':
      case 'draft':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'filed':
      case 'ready':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'paid':
      case 'accepted':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'overdue':
      case 'rejected':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getEffortColor = (effort: TaxOptimization['implementationEffort']) => {
    switch (effort) {
      case 'low':
        return 'text-green-600 bg-green-50';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50';
      case 'high':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const handleAutoFile = (filing: TaxFiling) => {
    // Simulate auto-filing
    toast('Tax filing initiated', 'success');
    setTimeout(() => {
      toast('Tax return successfully filed', 'success');
    }, 2000);
  };

  const handleTaxCalculation = (calculation: Partial<TaxCalculation>) => {
    // Simulate tax calculation
    toast('Tax calculation completed', 'success');
    setShowTaxCalculator(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Calculator className="h-6 w-6 text-blue-500" />
            Tax Automation & Compliance
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Automated tax calculations, filings, and optimization strategies
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedJurisdiction} onValueChange={(value) => setSelectedJurisdiction(value as 'US' | 'CA' | 'UK' | 'EU')} options={[{ label: 'US', value: 'US' }, { label: 'CA', value: 'CA' }, { label: 'UK', value: 'UK' }, { label: 'EU', value: 'EU' }]}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="US">🇺🇸 US</SelectItem>
              <SelectItem value="CA">🇨🇦 Canada</SelectItem>
              <SelectItem value="UK">🇬🇧 UK</SelectItem>
              <SelectItem value="EU">🇪🇺 EU</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="secondary" onClick={() => setShowTaxCalculator(true)}>
            <Calculator className="h-4 w-4 mr-2" />
            Calculate Tax
          </Button>
          <Button variant="secondary">
            <Settings className="h-4 w-4 mr-2" />
            Tax Settings
          </Button>
        </div>
      </div>

      {/* Tax Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Tax Liability</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ${totalTaxLiability.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {selectedPeriod}
                </p>
              </div>
              <Calculator className="h-8 w-8 text-red-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Amount Paid</p>
                <p className="text-2xl font-bold text-green-600">
                  ${totalPaid.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {(totalPaid / totalTaxLiability * 100).toFixed(1)}% of total
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Outstanding</p>
                <p className="text-2xl font-bold text-yellow-600">
                  ${totalOutstanding.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Due within 90 days
                </p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Compliance Score</p>
                <p className="text-2xl font-bold text-green-600">94%</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Excellent compliance
                </p>
              </div>
              <Target className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value="filings" onValueChange={(value) => setSelectedTab(value as 'filings' | 'calculations' | 'optimization' | 'compliance')} className="space-y-6">
        <TabsList>
          <TabsTrigger value="filings">Tax Filings</TabsTrigger>
          <TabsTrigger value="calculations">Tax Calculations</TabsTrigger>
          <TabsTrigger value="optimization">Tax Optimization</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
        </TabsList>

        <TabsContent value="filings" className="space-y-6">
          {/* Filing Status Alerts */}
          {upcomingFilings.length > 0 && (
            <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-yellow-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-yellow-900 dark:text-yellow-100">
                      Upcoming Tax Filings
                    </h4>
                    <p className="text-sm text-yellow-800 dark:text-yellow-200 mt-1">
                      {upcomingFilings.length} filing{upcomingFilings.length > 1 ? 's' : ''} due in the next 90 days
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {overdueFilings.length > 0 && (
            <Card className="border-red-200 bg-red-50 dark:bg-red-900/20">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-red-900 dark:text-red-100">
                      Overdue Tax Filings
                    </h4>
                    <p className="text-sm text-red-800 dark:text-red-200 mt-1">
                      {overdueFilings.length} filing{overdueFilings.length > 1 ? 's' : ''} require immediate attention
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tax Filings Table */}
          <Card>
            <CardHeader>
              <CardTitle>Tax Filing Status</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Form</TableHead>
                    <TableHead>Jurisdiction</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Amount Due</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {taxFilings.map((filing) => (
                    <TableRow key={filing.id}>
                      <TableCell className="font-medium">{filing.formType}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{filing.jurisdiction}</Badge>
                      </TableCell>
                      <TableCell>{filing.period} {filing.taxYear}</TableCell>
                      <TableCell>
                        {filing.dueDate.toLocaleDateString()}
                        {filing.dueDate < new Date() && filing.status !== 'filed' && (
                          <Badge variant="danger" >Overdue</Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        ${filing.amountDue.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(filing.status) as any}>
                          {filing.status}
                        </Badge>
                        {filing.autoFiled && (
                          <Badge variant="secondary" >Auto</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {filing.status === 'draft' && (
                            <Button
                              size="sm"
                              onClick={() => handleAutoFile(filing)}
                            >
                              File Now
                            </Button>
                          )}
                          <Button variant="ghost" size="sm">
                            <FileText className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calculations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tax Calculations by Type</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {taxCalculations.map((calculation) => (
                  <div key={calculation.id} className="border rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="font-medium capitalize">
                          {calculation.taxType.replace('_', ' ')} Tax
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {calculation.jurisdiction} • {calculation.period}
                        </p>
                      </div>
                      <Badge variant={getStatusColor(calculation.status) as any}>
                        {calculation.status}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Gross Income</p>
                        <p className="font-medium">${calculation.grossIncome.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Deductions</p>
                        <p className="font-medium">-${calculation.deductions.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Taxable Income</p>
                        <p className="font-medium">${calculation.taxableIncome.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Tax Rate</p>
                        <p className="font-medium">{(calculation.taxRate * 100).toFixed(1)}%</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t">
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Tax Amount Due</p>
                        <p className="text-xl font-bold text-red-600">
                          ${calculation.taxAmount.toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Due Date</p>
                        <p className="font-medium">{calculation.dueDate.toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="optimization" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tax Optimization Strategies</CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                AI-recommended strategies to minimize tax liability
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {taxOptimizations.map((optimization) => (
                  <div key={optimization.id} className="border rounded-lg p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h4 className="font-medium text-lg mb-2">{optimization.strategy}</h4>
                        <p className="text-gray-600 dark:text-gray-400 mb-3">
                          {optimization.description}
                        </p>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-green-500" />
                            <span className="text-sm font-medium text-green-600">
                              ${optimization.potentialSavings.toLocaleString()} savings
                            </span>
                          </div>
                          <Badge variant={getEffortColor(optimization.implementationEffort) as any}>
                            {optimization.implementationEffort} effort
                          </Badge>
                          <Badge variant={
                            optimization.riskLevel === 'low' ? 'success' :
                            optimization.riskLevel === 'medium' ? 'warning' : 'danger'
                          }>
                            {optimization.riskLevel} risk
                          </Badge>
                          {optimization.deadline && (
                            <div className="flex items-center gap-1 text-sm text-gray-600">
                              <Calendar className="h-4 w-4" />
                              Due {optimization.deadline.toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      </div>
                      <Badge variant={
                        optimization.status === 'implemented' ? 'success' :
                        optimization.status === 'recommended' ? 'warning' : 'secondary'
                      }>
                        {optimization.status}
                      </Badge>
                    </div>

                    {optimization.status === 'recommended' && (
                      <div className="flex items-center gap-2">
                        <Button size="sm">
                          Implement Strategy
                        </Button>
                            <Button variant="secondary" size="sm">
                          Learn More
                        </Button>
                        <Button variant="secondary" size="sm">
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Compliance Dashboard</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Overall Compliance</span>
                    <span className="text-lg font-bold text-green-600">94%</span>
                  </div>
                  <Progress value={94} className="h-2" />

                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded">
                      <div className="text-2xl font-bold text-green-600">
                        {taxFilings.filter(f => f.status === 'accepted').length}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">Filed On Time</div>
                    </div>
                    <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                      <div className="text-2xl font-bold text-yellow-600">
                        {taxFilings.filter(f => f.status === 'draft').length}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">Pending Filing</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tax Calendar</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {upcomingFilings.slice(0, 3).map((filing, index) => (
                    <div key={filing.id} className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">{filing.formType}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Due {filing.dueDate.toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">${filing.amountDue.toLocaleString()}</p>
                        <Badge variant={getStatusColor(filing.status) as any}>
                          {filing.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Automated Tax Features</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg text-center">
                  <Calculator className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                  <h4 className="font-medium mb-1">Auto Calculation</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Automatic tax calculations based on transactions
                  </p>
                  <Badge variant="success" >Active</Badge>
                </div>

                <div className="p-4 border rounded-lg text-center">
                  <FileText className="h-8 w-8 text-green-500 mx-auto mb-2" />
                  <h4 className="font-medium mb-1">Auto Filing</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Automated tax return filing and submissions
                  </p>
                  <Badge variant="success" >Active</Badge>
                </div>

                <div className="p-4 border rounded-lg text-center">
                  <TrendingUp className="h-8 w-8 text-purple-500 mx-auto mb-2" />
                  <h4 className="font-medium mb-1">Tax Optimization</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    AI-powered tax planning and optimization
                  </p>
                  <Badge variant="warning" >Learning</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Tax Calculator Dialog */}
      <Dialog open={showTaxCalculator} onOpenChange={setShowTaxCalculator}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Tax Calculator</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Tax Type</label>
                <Select options={[{ label: 'Income Tax', value: 'income' }, { label: 'Sales Tax', value: 'sales' }, { label: 'Payroll Tax', value: 'payroll' }, { label: 'Property Tax', value: 'property' }]}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select tax type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Income Tax</SelectItem>
                    <SelectItem value="sales">Sales Tax</SelectItem>
                    <SelectItem value="payroll">Payroll Tax</SelectItem>
                    <SelectItem value="property">Property Tax</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Jurisdiction</label>
                <Select options={[{ label: 'US', value: 'US' }, { label: 'CA', value: 'CA' }, { label: 'NY', value: 'NY' }, { label: 'TX', value: 'TX' }]}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select jurisdiction" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="US">United States</SelectItem>
                    <SelectItem value="CA">California</SelectItem>
                    <SelectItem value="NY">New York</SelectItem>
                    <SelectItem value="TX">Texas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Gross Income</label>
                <Input type="number" placeholder="Enter amount" />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Deductions</label>
                <Input type="number" placeholder="Enter deductions" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="secondary" onClick={() => setShowTaxCalculator(false)}>
                Cancel
              </Button>
              <Button onClick={() => handleTaxCalculation({})}>
                Calculate Tax
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
