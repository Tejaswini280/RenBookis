import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import {
  Globe,
  DollarSign,
  Calculator,
  Calendar,
  Shield,
  Settings,
  CheckCircle,
  AlertTriangle,
  Info,
  Plane,
  Home,
  Users,
  FileText,
  MapPin,
  TrendingUp,
  Briefcase
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Label } from './ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/Select';
import { api } from '../lib/api';
import { toast } from '../hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/Tabs';

interface CountryConfig {
  id: string;
  countryCode: string;
  countryName: string;
  currencyCode: string;
  currencySymbol: string;
  timezone: string;
  payFrequency: string;
  overtimeRate: number;
  maxWorkHours: number;
  annualLeaveDays: number;
  sickLeaveDays: number;
  publicHolidays: number;
  minWage?: number;
  noticePeriod: number;
  gdprCompliant: boolean;
  dateFormat: string;
  numberFormat: string;
}

interface TaxCalculation {
  grossIncome: number;
  taxableIncome: number;
  taxAmount: number;
  effectiveRate: number;
  netIncome: number;
  countryCode: string;
}

const GlobalizationSettings: React.FC = () => {
  const [countries, setCountries] = useState<CountryConfig[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<CountryConfig | null>(null);
  const [companyCountries, setCompanyCountries] = useState<any[]>([]);
  const [taxCalculation, setTaxCalculation] = useState<TaxCalculation | null>(null);
  const [multiStateTax, setMultiStateTax] = useState<any>(null);
  const [assignmentCosts, setAssignmentCosts] = useState<any>(null);
  const [expatriateBenefits, setExpatriateBenefits] = useState<any>(null);
  const [immigrationReqs, setImmigrationReqs] = useState<any>(null);
  const [incomeAmount, setIncomeAmount] = useState<string>('50000');
  const [assignmentSalary, setAssignmentSalary] = useState<string>('100000');
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [activeTab, setActiveTab] = useState('countries');

  // Currency conversion state
  const [conversionAmount, setConversionAmount] = useState<string>('1000');
  const [conversionFrom, setConversionFrom] = useState<string>('USD');
  const [conversionTo, setConversionTo] = useState<string>('EUR');
  const [conversionResult, setConversionResult] = useState<any>(null);
  const [converting, setConverting] = useState(false);
  const [currencyRates, setCurrencyRates] = useState<Record<string, number> | null>(null);

  // Assignment form state
  const [assignmentForm, setAssignmentForm] = useState({
    homeCountry: 'US',
    assignmentCountry: 'GB',
    durationMonths: 24,
    familySize: 1
  });

  // Expatriate form state
  const [expatriateForm, setExpatriateForm] = useState({
    assignmentCountry: 'GB',
    familyStatus: 'family' as 'single' | 'married' | 'family',
    assignmentType: 'long-term' as 'short-term' | 'long-term' | 'permanent'
  });

  useEffect(() => {
    loadCountries();
    loadCompanyCountries();
  }, []);

  const loadCountries = async () => {
    try {
      const response = await api.get('/countries');
      setCountries(response.countries);
    } catch (error) {
      console.warn('Failed to load countries:', error);
      toast({ title: 'Failed to load countries', variant: 'destructive' as any } as any);
    }
  };

  const loadCompanyCountries = async () => {
    try {
      const response = await api.get('/company/countries');
      setCompanyCountries(response.companyCountries);
    } catch (error) {
      console.warn('Failed to load company countries:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCountrySelect = (countryCode: string) => {
    const country = countries.find(c => c.countryCode === countryCode);
    setSelectedCountry(country || null);
    setTaxCalculation(null);
  };

  const handleAddCountry = async () => {
    if (!selectedCountry) return;

    try {
      await api.post('/company/countries', {
        countryCode: selectedCountry.countryCode
      });
      toast({ title: 'Country added to company', description: `${selectedCountry.countryName} has been configured.` as any } as any);
      loadCompanyCountries();
    } catch (error) {
      console.warn('Failed to add country:', error);
      toast({ title: 'Failed to add country', variant: 'destructive' as any } as any);
    }
  };

  const calculateTax = async () => {
    if (!selectedCountry) return;

    setCalculating(true);
    try {
      const response = await api.post(`/countries/${selectedCountry.countryCode}/tax-calculate`, {
        income: parseFloat(incomeAmount)
      });
      setTaxCalculation(response);
    } catch (error) {
      console.warn('Failed to calculate tax:', error);
      toast({ title: 'Failed to calculate tax', variant: 'destructive' as any } as any);
    } finally {
      setCalculating(false);
    }
  };

  const calculateMultiStateTax = async () => {
    if (!selectedCountry) return;

    setCalculating(true);
    try {
      const response = await api.post('/countries/multi-state-tax', {
        income: parseFloat(incomeAmount),
        countryCode: selectedCountry.countryCode,
        stateCode: selectedCountry.countryCode === 'US' ? 'CA' : undefined // Default to California for demo
      });
      setMultiStateTax(response);
    } catch (error) {
      console.warn('Failed to calculate multi-state tax:', error);
      toast({ title: 'Failed to calculate multi-state tax', variant: 'destructive' as any } as any);
    } finally {
      setCalculating(false);
    }
  };

  const calculateAssignmentCosts = async () => {
    setCalculating(true);
    try {
      const response = await api.post('/assignment/costs', {
        baseSalary: parseFloat(assignmentSalary),
        ...assignmentForm
      });
      setAssignmentCosts(response);
    } catch (error) {
      console.warn('Failed to calculate assignment costs:', error);
      toast({ title: 'Failed to calculate assignment costs', variant: 'destructive' as any } as any);
    } finally {
      setCalculating(false);
    }
  };

  const calculateExpatriateBenefits = async () => {
    setCalculating(true);
    try {
      const response = await api.post('/expatriate/benefits', {
        baseSalary: parseFloat(assignmentSalary),
        ...expatriateForm
      });
      setExpatriateBenefits(response);
    } catch (error) {
      console.warn('Failed to calculate expatriate benefits:', error);
      toast({ title: 'Failed to calculate expatriate benefits', variant: 'destructive' as any } as any);
    } finally {
      setCalculating(false);
    }
  };

  const loadImmigrationRequirements = async (countryCode: string, employeeType: string = 'expatriate') => {
    try {
      const response = await api.get(`/immigration/${countryCode}?employeeType=${employeeType}`);
      setImmigrationReqs(response);
    } catch (error) {
      console.warn('Failed to load immigration requirements:', error);
      toast({ title: 'Failed to load immigration requirements', variant: 'destructive' as any } as any);
    }
  };

  const formatCurrency = (amount: number, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: selectedCountry?.currencyCode || currency
    }).format(amount);
  };

  // Handle currency conversion
  const handleConvertCurrency = async () => {
    if (!conversionAmount || !conversionFrom || !conversionTo) return;

    setConverting(true);
    try {
      const response = await api.post('/employees/currency/convert', {
        amount: conversionAmount,
        from: conversionFrom,
        to: conversionTo,
      });

      setConversionResult(response);
      toast({ title: 'Currency converted successfully' } as any);
    } catch (error) {
      console.error('Currency conversion failed:', error);
      toast({ title: 'Currency conversion failed', variant: 'destructive' } as any  );
    } finally {
      setConverting(false);
    }
  };

  // Load currency rates
  const loadCurrencyRates = async (base = 'USD') => {
    try {
      const response = await api.get(`/employees/currency/rates?base=${base}`);
      setCurrencyRates(response.rates);
    } catch (error) {
      console.error('Failed to load currency rates:', error);
    }
  };

  const formatPercent = (rate: number) => {
    return `${(rate * 100).toFixed(1)}%`;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-64"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
          <Globe className="h-5 w-5 text-blue-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Globalization Hub</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            International payroll, tax compliance, and expatriate management
          </p>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="countries">Countries</TabsTrigger>
          <TabsTrigger value="tax">Tax Calculator</TabsTrigger>
          <TabsTrigger value="currency">Currency</TabsTrigger>
          <TabsTrigger value="assignments">Assignments</TabsTrigger>
          <TabsTrigger value="benefits">Benefits</TabsTrigger>
          <TabsTrigger value="immigration">Immigration</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
        </TabsList>

        {/* Countries Tab */}
        <TabsContent value="countries" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Country Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Country Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="country-select">Select Country</Label>
                  <Select onValueChange={(value) => {
                    handleCountrySelect(value);
                    loadImmigrationRequirements(value);
                  }} options={countries.map((country) => ({
                    label: country.countryName,
                    value: country.countryCode
                  }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a country" />
                    </SelectTrigger>
                    <SelectContent>
                      {countries.map((country) => (
                        <SelectItem key={country.countryCode} value={country.countryCode}>
                          <div className="flex items-center gap-2">
                            <span>{country.countryName}</span>
                            <Badge variant="secondary" >
                              {country.currencyCode}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedCountry && (
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                        {selectedCountry.countryName} Configuration
                      </h3>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-blue-700 dark:text-blue-300">Currency:</span>
                          <span className="ml-2 font-medium">{selectedCountry.currencySymbol} ({selectedCountry.currencyCode})</span>
                        </div>
                        <div>
                          <span className="text-blue-700 dark:text-blue-300">Timezone:</span>
                          <span className="ml-2 font-medium">{selectedCountry.timezone}</span>
                        </div>
                        <div>
                          <span className="text-blue-700 dark:text-blue-300">Pay Frequency:</span>
                          <span className="ml-2 font-medium capitalize">{selectedCountry.payFrequency.replace('_', ' ')}</span>
                        </div>
                        <div>
                          <span className="text-blue-700 dark:text-blue-300">Overtime Rate:</span>
                          <span className="ml-2 font-medium">{selectedCountry.overtimeRate}x</span>
                        </div>
                        <div>
                          <span className="text-blue-700 dark:text-blue-300">Annual Leave:</span>
                          <span className="ml-2 font-medium">{selectedCountry.annualLeaveDays} days</span>
                        </div>
                        <div>
                          <span className="text-blue-700 dark:text-blue-300">GDPR Compliant:</span>
                          <span className="ml-2">
                            {selectedCountry.gdprCompliant ? (
                              <CheckCircle className="h-4 w-4 text-green-500 inline" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-yellow-500 inline" />
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Button onClick={handleAddCountry} className="w-full">
                      <Settings className="h-4 w-4 mr-2" />
                      Configure for Company
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Company Countries */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Company Countries
                </CardTitle>
              </CardHeader>
              <CardContent>
                {companyCountries.length === 0 ? (
                  <div className="text-center py-8">
                    <Globe className="h-8 w-8 mx-auto text-gray-300 mb-2" />
                    <p className="text-gray-600 dark:text-gray-400">
                      No countries configured yet
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {companyCountries.map((companyCountry) => (
                      <div key={companyCountry.id} className="flex items-center justify-between p-3 border rounded">
                        <div>
                          <p className="font-medium">{companyCountry.country.countryName}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {companyCountry.country.currencyCode} • {companyCountry.country.annualLeaveDays} days leave
                          </p>
                        </div>
                        <Badge variant={companyCountry.country.gdprCompliant ? "success" : "secondary"}>
                          {companyCountry.country.gdprCompliant ? "GDPR" : "Standard"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tax Calculator Tab */}
        <TabsContent value="tax" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Tax Calculator */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Tax Calculator
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="income">Annual Income</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="income"
                      type="number"
                      placeholder="50000"
                      value={incomeAmount}
                      onChange={(e) => setIncomeAmount(e.target.value)}
                      className="pl-10"
                      disabled={!selectedCountry}
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={calculateTax}
                    disabled={!selectedCountry || calculating}
                    className="flex-1"
                  >
                    {calculating ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    ) : (
                      <Calculator className="h-4 w-4 mr-2" />
                    )}
                    Basic Tax
                  </Button>

                  <Button
                    onClick={calculateMultiStateTax}
                    disabled={!selectedCountry || calculating}
                    variant="secondary"
                    className="flex-1"
                  >
                    <MapPin className="h-4 w-4 mr-2" />
                    Multi-State
                  </Button>
                </div>

                {taxCalculation && (
                  <div className="space-y-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <h4 className="font-medium text-green-900 dark:text-green-100">Tax Results</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Gross Income:</span>
                        <span className="font-medium">{formatCurrency(taxCalculation.grossIncome)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tax Amount:</span>
                        <span className="font-medium text-red-600">{formatCurrency(taxCalculation.taxAmount)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2">
                        <span className="font-medium">Net Income:</span>
                        <span className="font-bold text-green-600">{formatCurrency(taxCalculation.netIncome)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {multiStateTax && (
                  <div className="space-y-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <h4 className="font-medium text-blue-900 dark:text-blue-100">Multi-State Tax</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Federal Tax:</span>
                        <span className="font-medium">{formatCurrency(multiStateTax.results.federal.taxAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>State Tax:</span>
                        <span className="font-medium">{formatCurrency(multiStateTax.results.state.taxAmount)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2">
                        <span className="font-medium">Total Tax:</span>
                        <span className="font-bold text-red-600">{formatCurrency(multiStateTax.results.total.taxAmount)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tax Compliance Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Tax Compliance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <CheckCircle className="h-6 w-6 text-green-600 mx-auto mb-2" />
                      <div className="text-lg font-bold text-green-600">
                        {countries.filter(c => c.gdprCompliant).length}
                      </div>
                      <div className="text-xs text-green-700 dark:text-green-300">GDPR Countries</div>
                    </div>

                    <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <Calculator className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                      <div className="text-lg font-bold text-blue-600">
                        {countries.length}
                      </div>
                      <div className="text-xs text-blue-700 dark:text-blue-300">Tax Systems</div>
                    </div>
                  </div>

                  <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                    <h4 className="font-medium text-yellow-900 dark:text-yellow-100 mb-2">Tax Treaty Benefits</h4>
                    <p className="text-sm text-yellow-800 dark:text-yellow-200">
                      Automatic calculation of tax treaty benefits for international assignments
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Assignments Tab */}
        <TabsContent value="assignments" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Assignment Cost Calculator */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plane className="h-5 w-5" />
                  Assignment Cost Calculator
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Home Country</Label>
                    <Select
                      value={assignmentForm.homeCountry}
                      onValueChange={(value) => setAssignmentForm(prev => ({ ...prev, homeCountry: value }))}
                      options={countries.map((country) => ({
                        label: country.countryName,
                        value: country.countryCode
                      }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.slice(0, 5).map((country) => (
                          <SelectItem key={country.countryCode} value={country.countryCode}>
                            {country.countryName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Assignment Country</Label>
                    <Select
                      value={assignmentForm.assignmentCountry}
                      onValueChange={(value) => setAssignmentForm(prev => ({ ...prev, assignmentCountry: value }))}
                      options={countries.map((country) => ({
                        label: country.countryName,
                        value: country.countryCode
                      }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.slice(0, 5).map((country) => (
                          <SelectItem key={country.countryCode} value={country.countryCode}>
                            {country.countryName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="assignment-salary">Base Salary</Label>
                    <Input
                      id="assignment-salary"
                      type="number"
                      value={assignmentSalary}
                      onChange={(e) => setAssignmentSalary(e.target.value)}
                      placeholder="100000"
                    />
                  </div>

                  <div>
                    <Label htmlFor="duration">Duration (Months)</Label>
                    <Input
                      id="duration"
                      type="number"
                      value={assignmentForm.durationMonths}
                      onChange={(e) => setAssignmentForm(prev => ({ ...prev, durationMonths: parseInt(e.target.value) || 24 }))}
                      placeholder="24"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="family-size">Family Size</Label>
                  <Input
                    id="family-size"
                    type="number"
                    value={assignmentForm.familySize}
                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, familySize: parseInt(e.target.value) || 1 }))}
                    placeholder="1"
                    min="1"
                    max="5"
                  />
                </div>

                <Button onClick={calculateAssignmentCosts} className="w-full" disabled={calculating}>
                  {calculating ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ) : (
                    <Calculator className="h-4 w-4 mr-2" />
                  )}
                  Calculate Costs
                </Button>

                {assignmentCosts && (
                  <div className="space-y-3 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                    <h4 className="font-medium text-purple-900 dark:text-purple-100">Assignment Costs</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Base Salary:</span>
                        <span className="font-medium">{formatCurrency(assignmentCosts.costs.baseSalary)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Housing Allowance:</span>
                        <span className="font-medium">{formatCurrency(assignmentCosts.costs.housingAllowance)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Education:</span>
                        <span className="font-medium">{formatCurrency(assignmentCosts.costs.educationAllowance)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2">
                        <span className="font-medium">Total Annual Cost:</span>
                        <span className="font-bold text-purple-600">{formatCurrency(assignmentCosts.costs.totalAssignmentCost)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium">Monthly Cost:</span>
                        <span className="font-bold text-purple-600">{formatCurrency(assignmentCosts.monthlyCost)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Assignment Benefits */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Home className="h-5 w-5" />
                  Assignment Benefits
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3">
                    <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                      <Home className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">Housing Allowance</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">30-40% of base salary</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded">
                      <Users className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Family Support</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Education, spouse allowance</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-orange-50 dark:bg-orange-900/20 rounded">
                      <Plane className="h-5 w-5 text-orange-600" />
                      <div>
                        <p className="font-medium">Home Leave</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Annual return trips</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Benefits Tab */}
        <TabsContent value="benefits" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Expatriate Benefits Calculator */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Expatriate Benefits Calculator
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Assignment Country</Label>
                    <Select
                      value={expatriateForm.assignmentCountry}
                      onValueChange={(value) => setExpatriateForm(prev => ({ ...prev, assignmentCountry: value }))}
                      options={countries.map((country) => ({
                        label: country.countryName,
                        value: country.countryCode
                      }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.slice(0, 5).map((country) => (
                          <SelectItem key={country.countryCode} value={country.countryCode}>
                            {country.countryName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Family Status</Label>
                    <Select
                      value={expatriateForm.familyStatus}
                      onValueChange={(value) => setExpatriateForm(prev => ({ ...prev, familyStatus: value as 'single' | 'married' | 'family' }))}
                      options={['single', 'married', 'family'].map((status) => ({
                        label: status,
                        value: status
                      }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="single">Single</SelectItem>
                        <SelectItem value="married">Married</SelectItem>
                        <SelectItem value="family">Family</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Assignment Type</Label>
                  <Select
                    value={expatriateForm.assignmentType}
                    onValueChange={(value) => setExpatriateForm(prev => ({ ...prev, assignmentType: value as 'short-term' | 'long-term' | 'permanent' }))}
                    options={['short-term', 'long-term', 'permanent'].map((type) => ({
                      label: type,
                      value: type
                    }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="short-term">Short-term (6-12 months)</SelectItem>
                      <SelectItem value="long-term">Long-term (1-3 years)</SelectItem>
                      <SelectItem value="permanent">Permanent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={calculateExpatriateBenefits} className="w-full" disabled={calculating}>
                  {calculating ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ) : (
                    <Calculator className="h-4 w-4 mr-2" />
                  )}
                  Calculate Benefits
                </Button>

                {expatriateBenefits && (
                  <div className="space-y-3 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
                    <h4 className="font-medium text-indigo-900 dark:text-indigo-100">Benefits Package</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Base Salary:</span>
                        <span className="font-medium">{formatCurrency(expatriateBenefits.baseSalary)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Health Insurance:</span>
                        <span className="font-medium">{formatCurrency(expatriateBenefits.benefits.healthInsurance.annual)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Housing:</span>
                        <span className="font-medium">{formatCurrency(expatriateBenefits.benefits.housing.annual)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Education:</span>
                        <span className="font-medium">{formatCurrency(expatriateBenefits.benefits.education.annual)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2">
                        <span className="font-medium">Total Benefits:</span>
                        <span className="font-bold text-indigo-600">{formatCurrency(expatriateBenefits.benefits.totalAnnual)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium">Total Compensation:</span>
                        <span className="font-bold text-green-600">{formatCurrency(expatriateBenefits.totalCompensation)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Benefits Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Benefits Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3">
                    <div className="flex items-center gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded">
                      <div className="w-8 h-8 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                        <span className="text-red-600 font-bold">H</span>
                      </div>
                      <div>
                        <p className="font-medium">Health Insurance</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">International coverage</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-bold">H</span>
                      </div>
                      <div>
                        <p className="font-medium">Housing Benefits</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Furnished accommodation</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded">
                      <div className="w-8 h-8 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
                        <span className="text-green-600 font-bold">E</span>
                      </div>
                      <div>
                        <p className="font-medium">Education Allowance</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">School fees for children</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Immigration Tab */}
        <TabsContent value="immigration" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Immigration & Work Permits
              </CardTitle>
            </CardHeader>
            <CardContent>
              {immigrationReqs ? (
                <div className="space-y-6">
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-3">
                      {immigrationReqs.countryCode} - {immigrationReqs.employeeType} Requirements
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium mb-2">Work Permit</h4>
                        <div className="space-y-1 text-sm">
                          <p>Processing Time: {immigrationReqs.requirements.workPermit.processingTime}</p>
                          <p>Validity: {immigrationReqs.requirements.workPermit.validityPeriod}</p>
                          <p>Cost: ${immigrationReqs.requirements.workPermit.cost}</p>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-medium mb-2">Visa Requirements</h4>
                        <div className="space-y-1 text-sm">
                          <p>Type: {immigrationReqs.requirements.visa.type}</p>
                          <p>Processing: {immigrationReqs.requirements.visa.processingTime}</p>
                          <p>Cost: ${immigrationReqs.requirements.visa.cost}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded border border-yellow-200 dark:border-yellow-800">
                      <p className="text-sm">
                        <strong>Estimated Timeline:</strong> {immigrationReqs.estimatedTimeline}
                      </p>
                      <p className="text-sm mt-1">
                        <strong>Total Cost:</strong> ${immigrationReqs.totalCost}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-3">Required Documents</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {immigrationReqs.requirements.workPermit.documents.map((doc: string, index: number) => (
                        <div key={index} className="flex items-center gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="capitalize">{doc.replace('_', ' ')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <MapPin className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                    Select a Country
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Choose a country from the Countries tab to view immigration requirements.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Compliance Tab */}
        <TabsContent value="compliance" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6 text-center">
                <Globe className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-blue-600">{companyCountries.length}</div>
                <div className="text-sm text-blue-700 dark:text-blue-300">Countries Configured</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-green-600">
                  {companyCountries.filter(cc => cc.country.gdprCompliant).length}
                </div>
                <div className="text-sm text-green-700 dark:text-green-300">GDPR Compliant</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <Shield className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-purple-600">
                  {companyCountries.reduce((sum, cc) => sum + cc.country.publicHolidays, 0)}
                </div>
                <div className="text-sm text-purple-700 dark:text-purple-300">Public Holidays</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <Calculator className="h-8 w-8 text-indigo-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-indigo-600">
                  {countries.length}
                </div>
                <div className="text-sm text-indigo-700 dark:text-indigo-300">Tax Systems</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Compliance Checklist</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 border rounded">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium">Country Configurations</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Tax systems and labor laws configured</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 border rounded">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium">Multi-Currency Support</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Automatic currency conversion and exchange rates</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 border rounded">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium">GDPR Compliance</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Data protection compliant countries configured</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 border rounded">
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  <div>
                    <p className="font-medium">Immigration Tracking</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Work permits and visa management (Coming Soon)</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GlobalizationSettings;
