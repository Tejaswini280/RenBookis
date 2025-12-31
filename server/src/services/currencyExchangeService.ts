import { prisma } from '../config/prisma.js';
import axios from 'axios';

interface CurrencyRate {
  from: string;
  to: string;
  rate: number;
  date: Date;
  source: string;
}

interface ExchangeRateResponse {
  rates: Record<string, number>;
  base: string;
  date: string;
}

export class CurrencyExchangeService {
  private static readonly ECB_API_URL = 'https://api.ecb.europa.eu/v1/exchange-rates';
  private static readonly OPEN_EXCHANGE_RATES_URL = 'https://openexchangerates.org/api/latest.json';
  private static readonly API_KEY = process.env.OPEN_EXCHANGE_RATES_API_KEY;

  /**
   * Get current exchange rate between two currencies
   */
  static async getExchangeRate(fromCurrency: string, toCurrency: string): Promise<number> {
    try {
      // First check database for recent rates (within last hour)
      const recentRate = await prisma.currencyExchange.findFirst({
        where: {
          fromCurrency,
          toCurrency,
          effectiveDate: {
            gte: new Date(Date.now() - 60 * 60 * 1000) // Last hour
          }
        },
        orderBy: { effectiveDate: 'desc' }
      });

      if (recentRate) {
        return Number(recentRate.rate);
      }

      // Fetch fresh rate from API
      const rate = await this.fetchExchangeRate(fromCurrency, toCurrency);
      await this.storeExchangeRate(fromCurrency, toCurrency, rate);

      return rate;
    } catch (error) {
      console.error('Failed to get exchange rate:', error);
      throw new Error(`Unable to fetch exchange rate for ${fromCurrency} to ${toCurrency}`);
    }
  }

  /**
   * Convert amount from one currency to another
   */
  static async convertCurrency(amount: number, fromCurrency: string, toCurrency: string): Promise<number> {
    if (fromCurrency === toCurrency) return amount;

    const rate = await this.getExchangeRate(fromCurrency, toCurrency);
    return amount * rate;
  }

  /**
   * Fetch exchange rate from external API
   */
  private static async fetchExchangeRate(fromCurrency: string, toCurrency: string): Promise<number> {
    try {
      // Try OpenExchangeRates first if API key is available
      if (this.API_KEY) {
        const response = await axios.get(`${this.OPEN_EXCHANGE_RATES_URL}?app_id=${this.API_KEY}&base=${fromCurrency}`);
        const data: ExchangeRateResponse = response.data;

        if (data.rates[toCurrency]) {
          return data.rates[toCurrency];
        }
      }

      // Fallback to ECB API (free, no API key required)
      const response = await axios.get(`${this.ECB_API_URL}?base=${fromCurrency}&symbols=${toCurrency}`);
      const data: ExchangeRateResponse = response.data;

      if (data.rates[toCurrency]) {
        return data.rates[toCurrency];
      }

      throw new Error('Exchange rate not found');
    } catch (error) {
      console.error('Failed to fetch from external API:', error);

      // Fallback to stored rates (even if older)
      const storedRate = await prisma.currencyExchange.findFirst({
        where: { fromCurrency, toCurrency },
        orderBy: { effectiveDate: 'desc' }
      });

      if (storedRate) {
        console.warn('Using stored exchange rate (may be outdated)');
        return Number(storedRate.rate);
      }

      throw error;
    }
  }

  /**
   * Store exchange rate in database
   */
  private static async storeExchangeRate(fromCurrency: string, toCurrency: string, rate: number): Promise<void> {
    try {
      await prisma.currencyExchange.create({
        data: {
          fromCurrency,
          toCurrency,
          rate: rate.toString(),
          effectiveDate: new Date(),
          source: this.API_KEY ? 'openexchangerates' : 'ecb'
        }
      });
    } catch (error) {
      console.error('Failed to store exchange rate:', error);
    }
  }

  /**
   * Bulk update exchange rates for common currency pairs
   */
  static async updateExchangeRates(): Promise<void> {
    const currencyPairs = [
      ['USD', 'EUR'], ['USD', 'GBP'], ['USD', 'INR'], ['USD', 'CAD'], ['USD', 'AUD'],
      ['EUR', 'GBP'], ['EUR', 'INR'], ['EUR', 'CAD'], ['EUR', 'AUD'],
      ['GBP', 'EUR'], ['GBP', 'INR'], ['GBP', 'CAD'], ['GBP', 'AUD']
    ];

    console.log('Updating exchange rates...');

    for (const [from, to] of currencyPairs) {
      try {
        const rate = await this.fetchExchangeRate(from, to);
        await this.storeExchangeRate(from, to, rate);
        console.log(`Updated ${from}/${to}: ${rate}`);
      } catch (error) {
        console.error(`Failed to update ${from}/${to}:`, error);
      }
    }

    console.log('Exchange rate update completed');
  }

  /**
   * Get historical exchange rates
   */
  static async getHistoricalRates(fromCurrency: string, toCurrency: string, days: number = 30): Promise<CurrencyRate[]> {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rates = await prisma.currencyExchange.findMany({
      where: {
        fromCurrency,
        toCurrency,
        effectiveDate: { gte: startDate }
      },
      orderBy: { effectiveDate: 'asc' },
      take: days
    });

    return rates.map(rate => ({
      from: rate.fromCurrency,
      to: rate.toCurrency,
      rate: Number(rate.rate),
      date: rate.effectiveDate,
      source: rate.source
    }));
  }

  /**
   * Get all available currencies with their exchange rates relative to base currency
   */
  static async getCurrencyRates(baseCurrency: string = 'USD'): Promise<Record<string, number>> {
    try {
      // Try OpenExchangeRates for comprehensive rates
      if (this.API_KEY) {
        const response = await axios.get(`${this.OPEN_EXCHANGE_RATES_URL}?app_id=${this.API_KEY}&base=${baseCurrency}`);
        const data: ExchangeRateResponse = response.data;
        return data.rates;
      }

      // Fallback to stored rates
      const storedRates = await prisma.currencyExchange.findMany({
        where: {
          fromCurrency: baseCurrency,
          effectiveDate: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
          }
        }
      });

      const rates: Record<string, number> = {};
      storedRates.forEach(rate => {
        rates[rate.toCurrency] = Number(rate.rate);
      });

      return rates;
    } catch (error) {
      console.error('Failed to get currency rates:', error);

      // Return cached rates as fallback
      const cachedRates = await prisma.currencyExchange.findMany({
        where: { fromCurrency: baseCurrency },
        orderBy: { effectiveDate: 'desc' },
        take: 20
      });

      const rates: Record<string, number> = {};
      cachedRates.forEach(rate => {
        if (!rates[rate.toCurrency]) {
          rates[rate.toCurrency] = Number(rate.rate);
        }
      });

      return rates;
    }
  }

  /**
   * Calculate cost of living adjustment for international assignments
   */
  static async calculateCOLA(baseSalary: number, homeCurrency: string, assignmentCurrency: string, assignmentLocation: string): Promise<{
    adjustedSalary: number;
    colaPercentage: number;
    exchangeRate: number;
  }> {
    const exchangeRate = await this.getExchangeRate(homeCurrency, assignmentCurrency);

    // Simplified COLA calculation (in real implementation, this would use detailed cost of living data)
    const colaMultipliers: Record<string, number> = {
      'LONDON': 1.25, // 25% COLA for London
      'BERLIN': 1.15, // 15% COLA for Berlin
      'PARIS': 1.20,  // 20% COLA for Paris
      'AMSTERDAM': 1.18, // 18% COLA for Amsterdam
      'MADRID': 1.10,  // 10% COLA for Madrid
      'MUMBAI': 0.85,  // -15% COLA for Mumbai
      'DELHI': 0.88,   // -12% COLA for Delhi
      'TOKYO': 1.05,   // 5% COLA for Tokyo
      'SEOUL': 1.08,   // 8% COLA for Seoul
      'DUBAI': 1.12,   // 12% COLA for Dubai
      'MEXICO_CITY': 0.92, // -8% COLA for Mexico City
      'SAO_PAULO': 0.95,   // -5% COLA for Sao Paulo
      'BUENOS_AIRES': 0.90, // -10% COLA for Buenos Aires
    };

    const colaMultiplier = colaMultipliers[assignmentLocation.toUpperCase()] || 1.0;
    const adjustedSalary = baseSalary * exchangeRate * colaMultiplier;
    const colaPercentage = (colaMultiplier - 1) * 100;

    return {
      adjustedSalary,
      colaPercentage,
      exchangeRate
    };
  }
}
