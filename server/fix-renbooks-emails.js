#!/usr/bin/env node

/**
 * Fix RenBooks Email Domains
 * Updates all RenBooks user emails from @renbooks.com to @renbooks.ai
 */

import { PrismaClient } from '@prisma/client';

async function fixRenBooksEmails() {
  const prisma = new PrismaClient();

  console.log('🔧 Fixing RenBooks Email Domains');
  console.log('=================================');

  try {
    // First, update the company domain
    console.log('1. Updating company domain...');
    const companyUpdate = await prisma.company.update({
      where: { id: '1' },
      data: { domain: 'renbooks.ai' }
    });
    console.log(`✅ Company domain updated: ${companyUpdate.name} -> ${companyUpdate.domain}`);

    // Find all RenBooks users with old domain
    console.log('\n2. Finding users with old email domain...');
    const renBooksUsers = await prisma.user.findMany({
      where: {
        companyId: '1',
        email: { endsWith: '@renbooks.com' }
      }
    });

    console.log(`Found ${renBooksUsers.length} users with @renbooks.com emails`);

    // Update each user's email
    console.log('\n3. Updating user emails...');
    let updatedCount = 0;
    for (const user of renBooksUsers) {
      const newEmail = user.email.replace('@renbooks.com', '@renbooks.ai');

      await prisma.user.update({
        where: { email: user.email },
        data: { email: newEmail }
      });

      console.log(`   ${user.email} -> ${newEmail}`);
      updatedCount++;
    }

    // Update notifications that reference these emails
    console.log('\n4. Updating notification recipients...');
    const notificationsToUpdate = await prisma.notification.findMany({
      where: {
        companyId: '1',
        recipient: { endsWith: '@renbooks.com' }
      }
    });

    console.log(`Found ${notificationsToUpdate.length} notifications to update`);

    for (const notification of notificationsToUpdate) {
      const newRecipient = notification.recipient.replace('@renbooks.com', '@renbooks.ai');

      await prisma.notification.update({
        where: { id: notification.id },
        data: { recipient: newRecipient }
      });
    }

    console.log(`✅ Updated ${notificationsToUpdate.length} notification recipients`);

    // Verify the changes
    console.log('\n5. Verifying changes...');
    const updatedUsers = await prisma.user.findMany({
      where: { companyId: '1' },
      select: { email: true }
    });

    const stillWrong = updatedUsers.filter(user => user.email.endsWith('@renbooks.com'));
    const nowCorrect = updatedUsers.filter(user => user.email.endsWith('@renbooks.ai'));

    console.log(`Users with @renbooks.com: ${stillWrong.length}`);
    console.log(`Users with @renbooks.ai: ${nowCorrect.length}`);

    console.log('\n🎉 Email domain fix complete!');
    console.log(`==============================`);
    console.log(`Updated ${updatedCount} user emails`);
    console.log(`Updated ${notificationsToUpdate.length} notification recipients`);

  } catch (error) {
    console.error('❌ Email fix failed:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the fix
fixRenBooksEmails().catch(console.error);
