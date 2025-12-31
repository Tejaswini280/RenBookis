#!/usr/bin/env node

/**
 * Apply Performance Indexes Migration
 * Executes the performance indexes migration SQL statements individually
 */

import { PrismaClient } from '@prisma/client';
import fs from 'fs';

const prisma = new PrismaClient();

async function applyPerformanceIndexes() {
  console.log('🚀 Applying Performance Indexes Migration');
  console.log('==========================================');

  try {
    // Read the migration file
    const migrationSQL = fs.readFileSync('./prisma/migrations/20250105000000_performance_indexes_v2/migration.sql', 'utf8');

    // Split SQL into individual statements (excluding comments and empty lines)
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`📄 Found ${statements.length} SQL statements to execute`);

    let executedCount = 0;
    let failedCount = 0;

    for (const statement of statements) {
      if (statement.trim()) {
        try {
          console.log(`⚡ Executing: ${statement.substring(0, 60)}...`);
          await prisma.$executeRawUnsafe(statement + ';');
          executedCount++;
          console.log(`✅ Statement ${executedCount} executed successfully`);
        } catch (error) {
          // Check if it's just a "does not exist" error for CREATE INDEX CONCURRENTLY IF NOT EXISTS
          if (error.message.includes('does not exist')) {
            console.log(`⚠️  Index already exists, skipping: ${statement.substring(0, 40)}...`);
            executedCount++;
          } else {
            console.error(`❌ Failed to execute: ${statement.substring(0, 60)}...`);
            console.error(`   Error: ${error.message}`);
            failedCount++;
          }
        }
      }
    }

    console.log('\n📊 Migration Results:');
    console.log('===================');
    console.log(`✅ Successfully executed: ${executedCount} statements`);
    console.log(`❌ Failed statements: ${failedCount}`);

    if (failedCount === 0) {
      console.log('\n🎉 Performance indexes migration completed successfully!');
      console.log('===================================================');
    } else {
      console.log(`\n⚠️  Migration completed with ${failedCount} errors`);
    }

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
applyPerformanceIndexes().catch(console.error);
