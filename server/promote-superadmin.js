import { PrismaClient } from '@prisma/client';
import readline from 'readline';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function main() {
  try {
    console.log('🔧 RenBooks SuperAdmin Promotion Tool');
    console.log('=====================================\n');

    // Get user email
    const email = await ask('Enter user email to promote to SuperAdmin: ');

    if (!email || !email.includes('@')) {
      console.log('❌ Invalid email address');
      process.exit(1);
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: email.trim() },
      select: {
        id: true,
        name: true,
        email: true,
        isSuperAdmin: true,
        company: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!user) {
      console.log('❌ User not found');
      process.exit(1);
    }

    if (user.isSuperAdmin) {
      console.log('⚠️  User is already a SuperAdmin');
      process.exit(0);
    }

    // Confirm promotion
    console.log('\n📋 User Details:');
    console.log(`   Name: ${user.name}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Company: ${user.company?.name || 'No company'}`);

    const confirm = await ask('\nAre you sure you want to promote this user to SuperAdmin? (yes/no): ');

    if (confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
      console.log('❌ Promotion cancelled');
      process.exit(0);
    }

    // Promote user
    await prisma.user.update({
      where: { id: user.id },
      data: { isSuperAdmin: true },
    });

    console.log('\n✅ User successfully promoted to SuperAdmin!');
    console.log(`   Name: ${user.name}`);
    console.log(`   Email: ${user.email}`);
    console.log('   Role: SuperAdmin');

    // Optionally create a superadmin-specific role for this user
    console.log('\n🔐 SuperAdmin has access to:');
    console.log('   • View all companies across the platform');
    console.log('   • Manage company settings and data');
    console.log('   • View all users across companies');
    console.log('   • Promote/demote users to/from SuperAdmin');
    console.log('   • Platform-wide analytics and reporting');
    console.log('   • Access to SuperAdmin Console at /superadmin');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    rl.close();
  }
}

main();
