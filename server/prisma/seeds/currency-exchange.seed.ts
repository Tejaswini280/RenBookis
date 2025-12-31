import { PrismaClient } from '@prisma/client';

export async function seedCurrencyExchange(prisma: PrismaClient) {
  console.log('💱 Seeding currency exchange rates...');

  const currencies = [
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
    { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
    { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
    { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
    { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' }
  ];

  const exchangeRates: any[] = [];

  // Create exchange rates for the last 30 days
  for (let i = 0; i < 30; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    // USD as base currency
    currencies.forEach(fromCurrency => {
      currencies.forEach(toCurrency => {
        if (fromCurrency.code !== toCurrency.code) {
          // Skip if this pair already exists for this date
          const existing = exchangeRates.find(rate =>
            rate.fromCurrency === fromCurrency.code &&
            rate.toCurrency === toCurrency.code &&
            rate.date.toDateString() === date.toDateString()
          );

          if (!existing) {
            // Generate realistic exchange rates
            let rate = 1;
            if (fromCurrency.code === 'USD') {
              // USD to other currencies
              switch (toCurrency.code) {
                case 'EUR': rate = 0.85 + (Math.random() - 0.5) * 0.1; break;
                case 'GBP': rate = 0.73 + (Math.random() - 0.5) * 0.1; break;
                case 'INR': rate = 83 + (Math.random() - 0.5) * 5; break;
                case 'AUD': rate = 1.35 + (Math.random() - 0.5) * 0.1; break;
                case 'CAD': rate = 1.25 + (Math.random() - 0.5) * 0.1; break;
                case 'JPY': rate = 110 + (Math.random() - 0.5) * 10; break;
                case 'CNY': rate = 6.45 + (Math.random() - 0.5) * 0.5; break;
              }
            }

            if (rate !== 1) {
              exchangeRates.push({
                fromCurrency: fromCurrency.code,
                toCurrency: toCurrency.code,
                rate: Math.round(rate * 10000) / 10000, // Round to 4 decimal places
                date,
                source: 'MockExchangeAPI'
              });
            }
          }
        }
      });
    });
  }

  if (exchangeRates.length > 0) {
    await prisma.currencyExchange.createMany({
      data: exchangeRates,
      skipDuplicates: true
    });
  }

  console.log(`✅ Currency exchange rates: created ${exchangeRates.length} exchange rate records`);
}
