import { PrismaClient } from '@prisma/client';

export async function seedPricingCards(prisma: PrismaClient) {
  console.log('💰 Seeding pricing cards...');

  const existingCards = await prisma.pricingCard.findMany();
  if (existingCards.length > 0) {
    console.log('✅ Pricing cards already exist');
    return;
  }

  const pricingCards = [
    {
      name: 'Starter',
      description: 'Perfect for small teams getting started',
      price: 0,
      currency: 'USD',
      interval: 'monthly',
      features: [
        'Up to 5 employees',
        'Basic expense tracking',
        'Receipt scanning',
        'Basic reporting',
        'Email support'
      ],
      limitations: [
        'Limited to 100 expenses/month',
        'Basic integrations only'
      ],
      isPopular: false,
      sortOrder: 1
    },
    {
      name: 'Professional',
      description: 'Ideal for growing businesses',
      price: 29,
      currency: 'USD',
      interval: 'monthly',
      features: [
        'Up to 25 employees',
        'Advanced expense tracking',
        'AI receipt processing',
        'Advanced reporting & analytics',
        'Project management',
        'Time tracking',
        'Priority email support',
        'API access'
      ],
      limitations: [
        'Limited to 1000 expenses/month'
      ],
      isPopular: true,
      sortOrder: 2
    },
    {
      name: 'Enterprise',
      description: 'For large organizations with complex needs',
      price: 99,
      currency: 'USD',
      interval: 'monthly',
      features: [
        'Unlimited employees',
        'Unlimited expenses',
        'Advanced AI features',
        'Custom integrations',
        'Advanced analytics & forecasting',
        'Multi-company management',
        'Dedicated account manager',
        'Phone & priority support',
        'Custom reporting',
        'SSO & advanced security',
        'Audit trails & compliance'
      ],
      limitations: [],
      isPopular: false,
      sortOrder: 3
    }
  ];

  await prisma.pricingCard.createMany({ data: pricingCards });
  console.log(`✅ Pricing cards: created ${pricingCards.length} pricing plans`);
}
