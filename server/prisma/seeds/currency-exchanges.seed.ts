import { PrismaClient } from '@prisma/client';

export async function seedCurrencyExchanges(prisma: PrismaClient) {
  console.log('💱 Seeding currency exchanges...');

  const currencyPairs = [
    { from: 'USD', to: 'EUR', rate: 0.85 },
    { from: 'USD', to: 'GBP', rate: 0.73 },
    { from: 'USD', to: 'JPY', rate: 110.0 },
    { from: 'USD', to: 'CAD', rate: 1.25 },
    { from: 'USD', to: 'AUD', rate: 1.35 },
    { from: 'EUR', to: 'GBP', rate: 0.86 },
    { from: 'EUR', to: 'JPY', rate: 129.0 },
    { from: 'GBP', to: 'JPY', rate: 150.0 }
  ];

  const exchanges: any[] = [];

  // Create exchange rates for the last 30 days
  for (let i = 0; i < 30; i++) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);

    currencyPairs.forEach(pair => {
      // Add some variation to the base rate
      const variation = (Math.random() - 0.5) * 0.1; // ±5% variation
      const exchangeRate = pair.rate * (1 + variation);

      exchanges.push({
        fromCurrency: pair.from,
        toCurrency: pair.to,
        exchangeRate: exchangeRate.toString(),
        effectiveDate: date,
        source: ['ECB', 'Federal Reserve', 'Bank of England', 'Reuters'][Math.floor(Math.random() * 4)],
        isActive: i === 0, // Only today's rates are active
        metadata: {
          bid: (exchangeRate * 0.999).toString(),
          ask: (exchangeRate * 1.001).toString(),
          spread: (exchangeRate * 0.002).toString(),
          volume: Math.floor(Math.random() * 1000000) + 100000
        },
        createdAt: date,
        updatedAt: date
      });
    });
  }

  if (exchanges.length > 0) {
    await prisma.currencyExchange.createMany({
      data: exchanges,
      skipDuplicates: true
    });
  }

  console.log(`✅ Currency exchanges: created ${exchanges.length} exchange rate records`);
}
