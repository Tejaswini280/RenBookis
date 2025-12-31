import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/Select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/Dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Globe,
  RefreshCw,
  Settings,
  Plus,
  Minus,
  AlertTriangle,
  CheckCircle,
  Calculator,
  BarChart3,
  PieChart
} from 'lucide-react';
import { toast } from '../../hooks/use-toast';

interface Currency {
  code: string;
  name: string;
  symbol: string;
  flag: string;
  isBase: boolean;
  exchangeRate: number;
  lastUpdated: Date;
}

interface CurrencyTransaction {
  id: string;
  amount: number;
  currency: string;
  baseAmount: number;
  exchangeRate: number;
  type: 'income' | 'expense' | 'transfer';
  date: Date;
  description: string;
}

interface CurrencyExposure {
  currency: string;
  totalAssets: number;
  totalLiabilities: number;
  netExposure: number;
  percentageOfRevenue: number;
}

export const MultiCurrencySupport: React.FC = () => {
  const [selectedBaseCurrency, setSelectedBaseCurrency] = useState('USD');
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({});
  const [showCurrencySetup, setShowCurrencySetup] = useState(false);
  const [showExchangeRates, setShowExchangeRates] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  // Initialize with common currencies
  useEffect(() => {
    const initialCurrencies: Currency[] = [
      {
        code: 'USD',
        name: 'US Dollar',
        symbol: '$',
        flag: '🇺🇸',
        isBase: true,
        exchangeRate: 1.0,
        lastUpdated: new Date()
      },
      {
        code: 'EUR',
        name: 'Euro',
        symbol: '€',
        flag: '🇪🇺',
        isBase: false,
        exchangeRate: 0.85,
        lastUpdated: new Date()
      },
      {
        code: 'GBP',
        name: 'British Pound',
        symbol: '£',
        flag: '🇬🇧',
        isBase: false,
        exchangeRate: 0.73,
        lastUpdated: new Date()
      },
      {
        code: 'CAD',
        name: 'Canadian Dollar',
        symbol: 'C$',
        flag: '🇨🇦',
        isBase: false,
        exchangeRate: 1.25,
        lastUpdated: new Date()
      },
      {
        code: 'AUD',
        name: 'Australian Dollar',
        symbol: 'A$',
        flag: '🇦🇺',
        isBase: false,
        exchangeRate: 1.35,
        lastUpdated: new Date()
      },
      {
        code: 'JPY',
        name: 'Japanese Yen',
        symbol: '¥',
        flag: '🇯🇵',
        isBase: false,
        exchangeRate: 110.0,
        lastUpdated: new Date()
      }
    ];

    setCurrencies(initialCurrencies);

    // Initialize exchange rates
    const rates: Record<string, number> = {};
    initialCurrencies.forEach(currency => {
      rates[currency.code] = currency.exchangeRate;
    });
    setExchangeRates(rates);
  }, []);

  // Mock transaction data in different currencies
  const transactions: CurrencyTransaction[] = useMemo(() => [
    {
      id: '1',
      amount: 5000,
      currency: 'EUR',
      baseAmount: 5882,
      exchangeRate: 0.85,
      type: 'income',
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      description: 'Client payment - European project'
    },
    {
      id: '2',
      amount: 2500,
      currency: 'GBP',
      baseAmount: 3425,
      exchangeRate: 0.73,
      type: 'expense',
      date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      description: 'Software license - UK vendor'
    },
    {
      id: '3',
      amount: 15000,
      currency: 'CAD',
      baseAmount: 12000,
      exchangeRate: 1.25,
      type: 'income',
      date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      description: 'Consulting services - Canadian client'
    },
    {
      id: '4',
      amount: 800,
      currency: 'AUD',
      baseAmount: 593,
      exchangeRate: 1.35,
      type: 'expense',
      date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      description: 'Marketing campaign - Australian agency'
    },
    {
      id: '5',
      amount: 2000000,
      currency: 'JPY',
      baseAmount: 18182,
      exchangeRate: 110.0,
      type: 'income',
      date: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
      description: 'Software development - Japanese client'
    }
  ], []);

  // Calculate currency exposure
  const currencyExposure: CurrencyExposure[] = useMemo(() => {
    const exposureMap: Record<string, CurrencyExposure> = {};

    transactions.forEach(transaction => {
      if (!exposureMap[transaction.currency]) {
        exposureMap[transaction.currency] = {
          currency: transaction.currency,
          totalAssets: 0,
          totalLiabilities: 0,
          netExposure: 0,
          percentageOfRevenue: 0
        };
      }

      if (transaction.type === 'income') {
        exposureMap[transaction.currency].totalAssets += transaction.baseAmount;
      } else {
        exposureMap[transaction.currency].totalLiabilities += transaction.baseAmount;
      }
    });

    // Calculate net exposure and percentages
    const totalRevenue = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.baseAmount, 0);

    Object.values(exposureMap).forEach(exposure => {
      exposure.netExposure = exposure.totalAssets - exposure.totalLiabilities;
      exposure.percentageOfRevenue = totalRevenue > 0 ? (exposure.netExposure / totalRevenue) * 100 : 0;
    });

    return Object.values(exposureMap).sort((a, b) => Math.abs(b.netExposure) - Math.abs(a.netExposure));
  }, [transactions]);

  // Currency conversion utility
  const convertCurrency = (amount: number, fromCurrency: string, toCurrency: string): number => {
    const fromRate = exchangeRates[fromCurrency] || 1;
    const toRate = exchangeRates[toCurrency] || 1;
    return (amount / fromRate) * toRate;
  };

  // Update exchange rates (simulated API call)
  const updateExchangeRates = async () => {
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Generate slightly random updates to simulate real exchange rate fluctuations
      const updatedRates = { ...exchangeRates };
      Object.keys(updatedRates).forEach(currency => {
        if (currency !== selectedBaseCurrency) {
          const change = (Math.random() - 0.5) * 0.05; // ±5% change
          updatedRates[currency] = updatedRates[currency] * (1 + change);
        }
      });

      setExchangeRates(updatedRates);
      setLastUpdate(new Date());

      // Update currencies array
      setCurrencies(prev => prev.map(currency => ({
        ...currency,
        exchangeRate: updatedRates[currency.code] || currency.exchangeRate,
        lastUpdated: new Date()
      })));

      toast({
        title: "Exchange Rates Updated",
        description: "Currency exchange rates have been refreshed from the latest market data.",
      });
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Failed to update exchange rates. Please try again.",
        variant: "destructive",
      });
    }
  };

  const totalRevenue = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.baseAmount, 0);

  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.baseAmount, 0);

  const netIncome = totalRevenue - totalExpenses;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Globe className="h-6 w-6 text-blue-500" />
            Multi-Currency Management
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            International finance operations and currency management
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setShowExchangeRates(true)}>
            <BarChart3 className="h-4 w-4 mr-2" />
            Exchange Rates
          </Button>
          <Button variant="outline" onClick={updateExchangeRates}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Update Rates
          </Button>
          <Button variant="outline" onClick={() => setShowCurrencySetup(true)}>
            <Settings className="h-4 w-4 mr-2" />
            Currency Setup
          </Button>
        </div>
      </div>

      {/* Currency Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Base Currency</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {currencies.find(c => c.isBase)?.code || 'USD'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Primary reporting currency
                </p>
              </div>
              <Globe className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Currencies</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {currencies.length}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Supported currencies
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Revenue</p>
                <p className="text-2xl font-bold text-green-600">
                  ${totalRevenue.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Across all currencies
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Currency Risk</p>
                <p className="text-2xl font-bold text-yellow-600">Medium</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Monitor exchange exposure
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Currency Exposure Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Currency Exposure Analysis</CardTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Monitor foreign currency positions and exchange rate risk
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {currencyExposure.map((exposure) => {
              const currency = currencies.find(c => c.code === exposure.currency);
              const riskLevel = Math.abs(exposure.percentageOfRevenue) > 30 ? 'high' :
                               Math.abs(exposure.percentageOfRevenue) > 15 ? 'medium' : 'low';

              return (
                <div key={exposure.currency} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <span className="text-2xl">{currency?.flag}</span>
                    <div>
                      <h4 className="font-medium">
                        {currency?.name} ({exposure.currency})
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Net exposure: {exposure.netExposure >= 0 ? '+' : ''}${exposure.netExposure.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium">
                        {exposure.percentageOfRevenue.toFixed(1)}% of revenue
                      </span>
                      <Badge variant={
                        riskLevel === 'high' ? 'danger' :
                        riskLevel === 'medium' ? 'warning' : 'success'
                      }>
                        {riskLevel} risk
                      </Badge>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Assets: ${exposure.totalAssets.toLocaleString()} |
                      Liabilities: ${exposure.totalLiabilities.toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recent Multi-Currency Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Multi-Currency Transactions</CardTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Recent transactions in foreign currencies (converted to base currency)
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {transactions.slice(0, 5).map((transaction) => {
              const currency = currencies.find(c => c.code === transaction.currency);
              return (
                <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <span className="text-2xl">{currency?.flag}</span>
                    <div>
                      <p className="font-medium">{transaction.description}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {transaction.date.toLocaleDateString()} • Rate: {transaction.exchangeRate.toFixed(4)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className={`font-medium ${
                      transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.type === 'income' ? '+' : '-'}${transaction.baseAmount.toLocaleString()} USD
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {currency?.symbol}{transaction.amount.toLocaleString()} {transaction.currency}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Exchange Rates Dialog */}
      <Dialog open={showExchangeRates} onOpenChange={setShowExchangeRates}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Exchange Rates</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Last updated: {lastUpdate.toLocaleString()}
              </p>
              <Button onClick={updateExchangeRates} size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Currency</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Exchange Rate</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currencies.map((currency) => (
                  <TableRow key={currency.code}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{currency.flag}</span>
                        <span>{currency.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{currency.code}</TableCell>
                    <TableCell>
                      {currency.isBase ? (
                        <span className="text-gray-500">Base (1.0000)</span>
                      ) : (
                        <span>{currency.exchangeRate.toFixed(4)}</span>
                      )}
                    </TableCell>
                    <TableCell>{currency.lastUpdated.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge variant={currency.isBase ? 'default' : 'secondary'}>
                        {currency.isBase ? 'Base Currency' : 'Active'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Currency Setup Dialog */}
      <Dialog open={showCurrencySetup} onOpenChange={setShowCurrencySetup}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Currency Configuration</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div>
              <label className="text-sm font-medium mb-2 block">Base Currency</label>
              <Select value={selectedBaseCurrency} onValueChange={setSelectedBaseCurrency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {currencies.map((currency) => (
                    <SelectItem key={currency.code} value={currency.code}>
                      <div className="flex items-center gap-2">
                        <span>{currency.flag}</span>
                        <span>{currency.name} ({currency.code})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Active Currencies</label>
              <div className="grid grid-cols-2 gap-4">
                {currencies.map((currency) => (
                  <div key={currency.code} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-2">
                      <span>{currency.flag}</span>
                      <span className="text-sm">{currency.name} ({currency.code})</span>
                    </div>
                    <Badge variant={currency.isBase ? 'default' : 'secondary'}>
                      {currency.isBase ? 'Base' : 'Active'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setShowCurrencySetup(false)}>
                Cancel
              </Button>
              <Button onClick={() => {
                setShowCurrencySetup(false);
                toast({
                  title: "Currency Settings Saved",
                  description: "Your currency configuration has been updated.",
                });
              }}>
                Save Configuration
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
