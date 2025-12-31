import { PrismaClient } from '@prisma/client';

export async function seedRevenueOpportunities(prisma: PrismaClient) {
  console.log('💰 Seeding revenue opportunities...');

  const companies = await prisma.company.findMany();
  const clients = await prisma.client.findMany();
  const users = await prisma.user.findMany();

  if (companies.length === 0 || clients.length === 0 || users.length === 0) {
    console.log('⚠️ Missing companies, clients, or users, skipping revenue opportunity seeding');
    return;
  }

  const opportunities: any[] = [];
  const types = ['upsell', 'cross_sell', 'expansion', 'renewal', 'new_business'];
  const stages = ['prospecting', 'qualification', 'proposal', 'negotiation', 'closed_won', 'closed_lost'];
  const sources = ['existing_client', 'referral', 'marketing_campaign', 'cold_outreach', 'partnership'];

  companies.forEach(company => {
    // Create 5-15 opportunities per company
    const numOpportunities = Math.floor(Math.random() * 11) + 5;

    for (let i = 0; i < numOpportunities; i++) {
      const client = clients[Math.floor(Math.random() * clients.length)];
      const user = users[Math.floor(Math.random() * users.length)];
      const type = types[Math.floor(Math.random() * types.length)];
      const stage = stages[Math.floor(Math.random() * stages.length)];
      const source = sources[Math.floor(Math.random() * sources.length)];

      const estimatedValue = (Math.random() * 100000 + 10000).toString(); // $10K-$110K
      const probability = stage === 'closed_won' ? 100 :
                         stage === 'closed_lost' ? 0 :
                         Math.floor(Math.random() * 80) + 20; // 20-100%

      opportunities.push({
        companyId: company.id,
        clientId: client.id,
        title: `${type.replace('_', ' ')} opportunity with ${client.name}`,
        type,
        stage,
        estimatedValue,
        probability,
        expectedCloseDate: new Date(Date.now() + Math.random() * 90 * 24 * 60 * 60 * 1000), // Within 90 days
        source,
        assignedTo: user.id,
        description: `Potential ${type} opportunity identified through ${source}`,
        requirements: [
          'Technical assessment',
          'Budget approval',
          'Stakeholder alignment',
          'Contract review'
        ].sort(() => Math.random() - 0.5).slice(0, 2),
        competitors: Math.random() > 0.7 ?
                   ['Competitor A', 'Competitor B'].slice(0, Math.floor(Math.random() * 2) + 1) : [],
        nextSteps: [
          'Schedule discovery call',
          'Prepare proposal',
          'Get stakeholder buy-in',
          'Finalize contract'
        ].sort(() => Math.random() - 0.5).slice(0, 2),
        createdAt: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000), // Within 60 days
        updatedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) // Within a week
      });
    }
  });

  if (opportunities.length > 0) {
    await prisma.revenueOpportunity.createMany({
      data: opportunities,
      skipDuplicates: true
    });
  }

  console.log(`✅ Revenue opportunities: created ${opportunities.length} opportunity records`);
}