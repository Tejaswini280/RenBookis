import { PrismaClient } from '@prisma/client';

export async function seedInterCompanyTransactions(prisma: PrismaClient) {
  console.log('💸 Seeding inter-company transactions...');

  const relationships = await prisma.companyRelationship.findMany({
    where: { status: 'active' },
    include: { company: true, relatedCompany: true }
  });

  if (relationships.length === 0) {
    console.log('⚠️ No active company relationships found, skipping inter-company transactions seeding');
    return;
  }

  const transactions: any[] = [];
  const transactionTypes = ['invoice', 'payment', 'expense', 'transfer'];
  const statuses = ['pending', 'approved', 'completed', 'cancelled'];

  for (const relationship of relationships) {
    // Create 1-5 transactions per relationship
    const numTransactions = Math.floor(Math.random() * 5) + 1;

    for (let i = 0; i < numTransactions; i++) {
      const transactionType = transactionTypes[Math.floor(Math.random() * transactionTypes.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const amount = Math.round((Math.random() * 50000 + 1000) * 100) / 100;

      // Determine direction based on relationship type
      let fromCompanyId, toCompanyId;
      if (relationship.relationshipType === 'vendor') {
        fromCompanyId = relationship.relatedCompanyId; // Vendor sends invoice
        toCompanyId = relationship.companyId; // Client receives
      } else if (relationship.relationshipType === 'client') {
        fromCompanyId = relationship.companyId; // Company sends invoice
        toCompanyId = relationship.relatedCompanyId; // Client receives
      } else {
        // Random direction for other relationships
        if (Math.random() > 0.5) {
          fromCompanyId = relationship.companyId;
          toCompanyId = relationship.relatedCompanyId;
        } else {
          fromCompanyId = relationship.relatedCompanyId;
          toCompanyId = relationship.companyId;
        }
      }

      const dueDate = status !== 'completed' ?
                     new Date(Date.now() + Math.random() * 90 * 24 * 60 * 60 * 1000) :
                     null;

      const completedAt = status === 'completed' ?
                          new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000) :
                          null;

      transactions.push({
        transactionType,
        fromCompanyId,
        toCompanyId,
        amount,
        currency: 'USD', // Assuming USD for simplicity
        description: `${transactionType.charAt(0).toUpperCase() + transactionType.slice(1)} from ${relationship.company.name} to ${relationship.relatedCompany.name}`,
        status,
        referenceId: `IC_${fromCompanyId.slice(-6)}_${toCompanyId.slice(-6)}_${i + 1}`,
        metadata: {
          relationshipType: relationship.relationshipType,
          category: transactionType === 'expense' ? 'consulting' :
                   transactionType === 'invoice' ? 'services' :
                   transactionType === 'payment' ? 'settlement' : 'transfer',
          priority: Math.random() > 0.8 ? 'high' : 'normal'
        },
        dueDate,
        completedAt
      });
    }
  }

  if (transactions.length > 0) {
    await prisma.interCompanyTransaction.createMany({ data: transactions });
    console.log(`✅ Inter-company transactions: created ${transactions.length} transactions`);
  } else {
    console.log('ℹ️ No inter-company transactions created');
  }
}
