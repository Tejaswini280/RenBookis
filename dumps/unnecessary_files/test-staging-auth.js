#!/usr/bin/env node

// Test script to verify staging authentication
const STAGING_API_URL = 'https://d3f1negykc0y7p.cloudfront.net/api';

async function testStagingAuth() {
  try {
    console.log('🔐 Testing staging authentication...');
    
    // Test login with seeded credentials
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
    console.log('✅ Login successful:', {
      user: loginData.user.email,
      role: loginData.user.role,
      companyId: loginData.user.companyId,
      hasToken: !!loginData.token
    });
    
    // Test authenticated API call
    const expensesResponse = await fetch(`${STAGING_API_URL}/expenses`, {
      headers: {
        'Authorization': `Bearer ${loginData.token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!expensesResponse.ok) {
      const errorText = await expensesResponse.text();
      console.error('❌ Expenses API failed:', expensesResponse.status, errorText);
      return;
    }
    
    const expensesData = await expensesResponse.json();
    console.log('✅ Expenses API successful:', {
      count: expensesData.length,
      sample: expensesData.slice(0, 3).map(e => ({ id: e.id, amount: e.amount, category: e.category }))
    });
    
    // Test categories API
    const categoriesResponse = await fetch(`${STAGING_API_URL}/expenses/categories`, {
      headers: {
        'Authorization': `Bearer ${loginData.token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!categoriesResponse.ok) {
      const errorText = await categoriesResponse.text();
      console.error('❌ Categories API failed:', categoriesResponse.status, errorText);
      return;
    }
    
    const categoriesData = await categoriesResponse.json();
    console.log('✅ Categories API successful:', {
      count: categoriesData.length,
      categories: categoriesData.map(c => c.name)
    });
    
    // Test analytics API to see if there's any data
    const analyticsResponse = await fetch(`${STAGING_API_URL}/analytics`, {
      headers: {
        'Authorization': `Bearer ${loginData.token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (analyticsResponse.ok) {
      const analyticsData = await analyticsResponse.json();
      console.log('✅ Analytics API successful:', {
        totalExpenses: analyticsData.totalExpenses,
        totalInvoices: analyticsData.totalInvoices,
        totalEmployees: analyticsData.totalEmployees,
        totalProjects: analyticsData.totalProjects
      });
    }
    
    console.log('🎉 All staging API tests passed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testStagingAuth();
