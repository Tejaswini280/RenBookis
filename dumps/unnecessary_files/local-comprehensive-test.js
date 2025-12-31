const BASE_URL = 'http://localhost:4000/api';

async function comprehensiveLocalTest() {
  console.log('🔍 Comprehensive Local Development Test\n');
  
  const errors = [];
  const warnings = [];
  const successes = [];

  // 1. Test health endpoint
  console.log('1. Testing health endpoint...');
  try {
    const healthResponse = await fetch(`${BASE_URL}/health`);
    if (healthResponse.ok) {
      const healthData = await healthResponse.json();
      successes.push('Health endpoint working');
      console.log('   ✅ Health endpoint working:', healthData);
    } else {
      errors.push(`Health endpoint failed: ${healthResponse.status}`);
      console.log(`   ❌ Health endpoint failed: ${healthResponse.status}`);
    }
  } catch (error) {
    errors.push(`Health endpoint error: ${error.message}`);
    console.log(`   ❌ Health endpoint error: ${error.message}`);
  }

  // 2. Test authentication
  console.log('\n2. Testing authentication...');
  try {
    const loginResponse = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@renbooks.com',
        password: 'demo123'
      })
    });

    if (loginResponse.ok) {
      const loginData = await loginResponse.json();
      successes.push('Authentication working');
      console.log('   ✅ Authentication successful');
      console.log(`   User: ${loginData.user.email} (${loginData.user.role})`);
      
      const token = loginData.token;
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      // 3. Test all API endpoints
      console.log('\n3. Testing authenticated endpoints...');
      
      const endpoints = [
        { path: '/expenses', name: 'Get Expenses' },
        { path: '/expenses/categories', name: 'Get Categories' },
        { path: '/employees', name: 'Get Employees' },
        { path: '/projects', name: 'Get Projects' },
        { path: '/billing', name: 'Get Billing Data (Clients, Invoices, Bills)' },
        { path: '/time', name: 'Get Time Entries' },
      ];

      for (const endpoint of endpoints) {
        try {
          const response = await fetch(`${BASE_URL}${endpoint.path}`, { headers });
          
          if (response.ok) {
            const data = await response.json();
            successes.push(`${endpoint.name} working`);
            console.log(`   ✅ ${endpoint.name}: ${response.status} (${Array.isArray(data) ? data.length : 'object'} items)`);
          } else {
            errors.push(`${endpoint.name} failed: ${response.status}`);
            console.log(`   ❌ ${endpoint.name}: ${response.status}`);
          }
        } catch (error) {
          errors.push(`${endpoint.name} error: ${error.message}`);
          console.log(`   ❌ ${endpoint.name} error: ${error.message}`);
        }
      }

      // 4. Test expense creation (the main fix)
      console.log('\n4. Testing expense creation...');
      try {
        const expenseData = {
          amount: 100.50,
          description: 'Comprehensive test expense',
          category: 'Office',
          date: new Date().toISOString(),
          merchant: 'Test Merchant',
          paymentMethod: 'Credit Card',
          currency: 'USD',
          fxRate: 1
        };

        const expenseResponse = await fetch(`${BASE_URL}/expenses`, {
          method: 'POST',
          headers,
          body: JSON.stringify(expenseData)
        });

        if (expenseResponse.ok) {
          const expenseResult = await expenseResponse.json();
          successes.push('Expense creation working');
          console.log('   ✅ Expense creation successful');
          console.log(`   Expense ID: ${expenseResult.id}`);
        } else {
          const errorData = await expenseResponse.json();
          errors.push(`Expense creation failed: ${expenseResponse.status} - ${JSON.stringify(errorData)}`);
          console.log(`   ❌ Expense creation failed: ${expenseResponse.status}`);
          console.log(`   Error: ${JSON.stringify(errorData)}`);
        }
      } catch (error) {
        errors.push(`Expense creation error: ${error.message}`);
        console.log(`   ❌ Expense creation error: ${error.message}`);
      }

      // 5. Test database seeding
      console.log('\n5. Testing database seeding...');
      try {
        const seedResponse = await fetch(`${BASE_URL}/dev/comprehensive-seed`, {
          method: 'POST',
          headers
        });
        
        if (seedResponse.ok) {
          const seedData = await seedResponse.json();
          successes.push('Database seeding working');
          console.log('   ✅ Database seeding successful');
        } else {
          warnings.push(`Database seeding status: ${seedResponse.status}`);
          console.log(`   ⚠️ Database seeding status: ${seedResponse.status}`);
        }
      } catch (error) {
        warnings.push(`Database seeding error: ${error.message}`);
        console.log(`   ⚠️ Database seeding error: ${error.message}`);
      }

    } else {
      errors.push(`Authentication failed: ${loginResponse.status}`);
      console.log(`   ❌ Authentication failed: ${loginResponse.status}`);
    }
  } catch (error) {
    errors.push(`Authentication error: ${error.message}`);
    console.log(`   ❌ Authentication error: ${error.message}`);
  }

  // 6. Test frontend connectivity
  console.log('\n6. Testing frontend connectivity...');
  try {
    const frontendResponse = await fetch('http://localhost:5173');
    
    if (frontendResponse.ok) {
      successes.push('Frontend accessible');
      console.log('   ✅ Frontend accessible');
    } else {
      warnings.push(`Frontend status: ${frontendResponse.status}`);
      console.log(`   ⚠️ Frontend status: ${frontendResponse.status}`);
    }
  } catch (error) {
    warnings.push(`Frontend error: ${error.message}`);
    console.log(`   ⚠️ Frontend error: ${error.message}`);
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 COMPREHENSIVE LOCAL TEST SUMMARY');
  console.log('='.repeat(60));
  
  console.log(`\n✅ Successes (${successes.length}):`);
  successes.forEach(s => console.log(`   • ${s}`));
  
  if (warnings.length > 0) {
    console.log(`\n⚠️ Warnings (${warnings.length}):`);
    warnings.forEach(w => console.log(`   • ${w}`));
  }
  
  if (errors.length > 0) {
    console.log(`\n❌ Errors (${errors.length}):`);
    errors.forEach(e => console.log(`   • ${e}`));
  }

  console.log(`\n📈 Success Rate: ${Math.round((successes.length / (successes.length + errors.length)) * 100)}%`);
  
  if (errors.length === 0) {
    console.log('\n🎉 All tests passed! No critical errors found.');
    console.log('🚀 Ready for Docker testing and staging deployment.');
  } else {
    console.log('\n🔧 Issues found that need attention:');
    errors.forEach((error, index) => {
      console.log(`   ${index + 1}. ${error}`);
    });
  }

  return { errors, warnings, successes };
}

comprehensiveLocalTest().catch(console.error);
