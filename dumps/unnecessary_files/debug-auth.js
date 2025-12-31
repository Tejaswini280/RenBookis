// Debug script to check authentication state
// Run this in the browser console

console.log('🔍 RenBooks Authentication Debug');

// Check localStorage
const user = localStorage.getItem('renbooks_user');
const token = localStorage.getItem('renbooks_token');

console.log('📦 localStorage contents:');
console.log('  User:', user ? JSON.parse(user) : 'Not found');
console.log('  Token:', token ? token.substring(0, 20) + '...' : 'Not found');

// Check if user is authenticated
if (user && token) {
  console.log('✅ User appears to be authenticated');
  
  // Test API call
  fetch('http://localhost:4000/api/users/me', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  })
  .then(res => {
    console.log('🔍 API Test Result:', res.status, res.statusText);
    if (res.ok) {
      return res.json();
    } else {
      throw new Error(`${res.status}: ${res.statusText}`);
    }
  })
  .then(data => {
    console.log('✅ API call successful:', data);
  })
  .catch(err => {
    console.log('❌ API call failed:', err.message);
    console.log('💡 Token might be expired or invalid');
  });
  
} else {
  console.log('❌ User is not authenticated');
  console.log('💡 Please log in to continue');
}

// Helper functions
window.debugAuth = {
  // Clear all auth data
  clear: () => {
    localStorage.removeItem('renbooks_user');
    localStorage.removeItem('renbooks_token');
    console.log('🧹 Auth data cleared');
    location.reload();
  },
  
  // Test login with seeded user
  testLogin: async () => {
    try {
      const response = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@renbooks.com',
          password: 'demo123'
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('renbooks_user', JSON.stringify(data.user));
        localStorage.setItem('renbooks_token', data.token);
        console.log('✅ Test login successful');
        location.reload();
      } else {
        console.log('❌ Test login failed:', response.status);
      }
    } catch (err) {
      console.log('❌ Test login error:', err);
    }
  },
  
  // Check current state
  status: () => {
    const user = localStorage.getItem('renbooks_user');
    const token = localStorage.getItem('renbooks_token');
    console.log('📊 Current Auth Status:', {
      hasUser: !!user,
      hasToken: !!token,
      user: user ? JSON.parse(user) : null
    });
  }
};

console.log('🛠️ Available commands:');
console.log('  debugAuth.clear() - Clear auth data and reload');
console.log('  debugAuth.testLogin() - Test login with seeded user');
console.log('  debugAuth.status() - Check current auth status');
