#!/usr/bin/env node

// Script to fix staging data via API calls
const STAGING_API_URL = 'https://d3f1negykc0y7p.cloudfront.net/api';

async function fixStagingViaAPI() {
  try {
    console.log('🔐 Logging into staging...');
    
    // Login
    const loginResponse = await fetch(`${STAGING_API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'admin@renbooks.com',
        password: 'demo123'
      })
    });
    
    if (!loginResponse.ok) {
      const errorText = await loginResponse.text();
      console.error('❌ Login failed:', loginResponse.status, errorText);
      return;
    }
    
    const loginData = await loginResponse.json();
    const token = loginData.token;
    const user = loginData.user;
    
    console.log('✅ Logged in as:', user.email, '(Company ID:', user.companyId, ')');
    
    // Check current data
    console.log('📊 Checking current data...');
    
    const expensesResponse = await fetch(`${STAGING_API_URL}/expenses`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const expenses = await expensesResponse.json();
    console.log(`💰 Current expenses: ${expenses.length}`);
    
    const categoriesResponse = await fetch(`${STAGING_API_URL}/expenses/categories`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const categories = await categoriesResponse.json();
    console.log(`📂 Current categories: ${categories.length}`);
    
    // If no expenses, create some sample data
    if (expenses.length === 0) {
      console.log('🌱 Creating sample expenses...');
      
      const sampleExpenses = [
        {
          amount: 150.00,
          currency: 'USD',
          category: 'Travel',
          description: 'Flight to conference',
          date: new Date().toISOString().split('T')[0],
          status: 'Approved',
          merchant: 'Delta Airlines'
        },
        {
          amount: 75.50,
          currency: 'USD',
          category: 'Office Supplies',
          description: 'Printer paper and ink',
          date: new Date().toISOString().split('T')[0],
          status: 'Pending',
          merchant: 'Office Depot'
        },
        {
          amount: 299.99,
          currency: 'USD',
          category: 'Software',
          description: 'Adobe Creative Suite subscription',
          date: new Date().toISOString().split('T')[0],
          status: 'Approved',
          merchant: 'Adobe'
        },
        {
          amount: 45.00,
          currency: 'USD',
          category: 'Marketing',
          description: 'Social media ads',
          date: new Date().toISOString().split('T')[0],
          status: 'Approved',
          merchant: 'Facebook'
        },
        {
          amount: 1200.00,
          currency: 'USD',
          category: 'Equipment',
          description: 'New laptop for developer',
          date: new Date().toISOString().split('T')[0],
          status: 'Pending',
          merchant: 'Apple Store'
        }
      ];
      
      for (const expense of sampleExpenses) {
        try {
          const createResponse = await fetch(`${STAGING_API_URL}/expenses`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(expense)
          });
          
          if (createResponse.ok) {
            const createdExpense = await createResponse.json();
            console.log(`✅ Created expense: ${createdExpense.description} - $${createdExpense.amount}`);
          } else {
            const errorText = await createResponse.text();
            console.error(`❌ Failed to create expense: ${expense.description}`, errorText);
          }
        } catch (error) {
          console.error(`❌ Error creating expense: ${expense.description}`, error.message);
        }
      }
    }
    
    // Verify final state
    console.log('🔍 Verifying final state...');
    
    const finalExpensesResponse = await fetch(`${STAGING_API_URL}/expenses`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const finalExpenses = await finalExpensesResponse.json();
    console.log(`📊 Final expenses count: ${finalExpenses.length}`);
    
    if (finalExpenses.length > 0) {
      console.log('📋 Sample expenses:');
      finalExpenses.slice(0, 3).forEach(expense => {
        console.log(`  - ${expense.description}: $${expense.amount} (${expense.status})`);
      });
    }
    
    console.log('🎉 Staging data fix completed!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

fixStagingViaAPI();
