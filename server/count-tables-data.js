import { PrismaClient } from '@prisma/client';

async function countTablesAndData() {
  const prisma = new PrismaClient();

  try {
    console.log('🔍 Counting database tables and data...\n');

    // Get all available models from Prisma client
    const prismaModels = Object.keys(prisma).filter(key =>
      typeof prisma[key] === 'object' &&
      prisma[key] !== null &&
      typeof prisma[key].count === 'function' &&
      !key.startsWith('$') &&
      !key.startsWith('_')
    );

    console.log(`📊 Found ${prismaModels.length} Prisma models. Checking table data counts...\n`);

    let totalTables = 0;
    let tablesWithData = 0;
    let totalRows = 0;
    const results = [];

    for (const model of prismaModels) {
      try {
        const count = await prisma[model].count();
        totalTables++;
        totalRows += count;

        if (count > 0) {
          tablesWithData++;
        }

        results.push({
          table: model,
          rows: count,
          hasData: count > 0
        });

        console.log(`${count > 0 ? '✅' : '❌'} ${model.padEnd(25)}: ${String(count).padStart(6)} rows`);
      } catch (error) {
        console.log(`❓ ${model.padEnd(25)}: ERROR - ${error.message}`);
        totalTables++;
        results.push({
          table: model,
          rows: 0,
          hasData: false,
          error: error.message
        });
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('📈 SUMMARY:');
    console.log(`   Total Tables/Models: ${totalTables}`);
    console.log(`   Tables with Data: ${tablesWithData}`);
    console.log(`   Tables without Data: ${totalTables - tablesWithData}`);
    console.log(`   Total Rows: ${totalRows.toLocaleString()}`);
    console.log(`   Data Coverage: ${totalTables > 0 ? ((tablesWithData / totalTables) * 100).toFixed(1) : 0}%`);
    console.log('='.repeat(60));

    // Show top 10 tables by row count
    console.log('\n🏆 Top 10 Tables by Row Count:');
    const sortedByRows = results
      .filter(r => r.rows > 0)
      .sort((a, b) => b.rows - a.rows)
      .slice(0, 10);

    sortedByRows.forEach((result, index) => {
      console.log(`${String(index + 1).padStart(2)}. ${result.table.padEnd(25)}: ${result.rows.toLocaleString()} rows`);
    });

    // Show tables with no data
    const emptyTables = results.filter(r => r.rows === 0 && !r.error);
    if (emptyTables.length > 0) {
      console.log('\n📭 Tables with No Data:');
      emptyTables.forEach(result => {
        console.log(`   - ${result.table}`);
      });
    }

    // Show tables with errors
    const errorTables = results.filter(r => r.error);
    if (errorTables.length > 0) {
      console.log('\n⚠️  Tables with Query Errors:');
      errorTables.forEach(result => {
        console.log(`   - ${result.table}: ${result.error}`);
      });
    }

  } catch (error) {
    console.error('❌ Error counting tables:', error);
  } finally {
    await prisma.$disconnect();
  }
}

countTablesAndData();
