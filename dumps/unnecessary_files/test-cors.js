// Test script to check CORS headers for avatar images
// Run this in the browser console

console.log('🔍 Testing CORS for avatar images...');

// Test 1: Check if the avatar file exists and get CORS headers
async function testAvatarCORS() {
  const avatarUrl = 'http://localhost:4000/uploads/avatars/1756497952680_IMG-20221230-WA0028.jpg';
  
  console.log('📡 Testing URL:', avatarUrl);
  
  try {
    // Test OPTIONS request (CORS preflight)
    console.log('🔄 Testing OPTIONS request...');
    const optionsResponse = await fetch(avatarUrl, {
      method: 'OPTIONS',
      headers: {
        'Origin': window.location.origin,
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Content-Type'
      }
    });
    
    console.log('📋 OPTIONS Response Headers:');
    for (const [key, value] of optionsResponse.headers.entries()) {
      console.log(`  ${key}: ${value}`);
    }
    
    // Test GET request
    console.log('📥 Testing GET request...');
    const getResponse = await fetch(avatarUrl, {
      method: 'GET',
      headers: {
        'Origin': window.location.origin
      }
    });
    
    console.log('📋 GET Response Headers:');
    for (const [key, value] of getResponse.headers.entries()) {
      console.log(`  ${key}: ${value}`);
    }
    
    console.log('📊 Response Status:', getResponse.status, getResponse.statusText);
    
    if (getResponse.ok) {
      console.log('✅ GET request successful');
      const blob = await getResponse.blob();
      console.log('📦 Response size:', blob.size, 'bytes');
      console.log('📄 Content type:', blob.type);
    } else {
      console.log('❌ GET request failed');
    }
    
  } catch (error) {
    console.log('❌ Request failed:', error.message);
  }
}

// Test 2: Test the API route instead
async function testAPIRoute() {
  const apiUrl = 'http://localhost:4000/api/files/avatar/1756497952680_IMG-20221230-WA0028.jpg';
  
  console.log('📡 Testing API URL:', apiUrl);
  
  try {
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Origin': window.location.origin
      }
    });
    
    console.log('📋 API Response Headers:');
    for (const [key, value] of response.headers.entries()) {
      console.log(`  ${key}: ${value}`);
    }
    
    console.log('📊 Response Status:', response.status, response.statusText);
    
    if (response.ok) {
      console.log('✅ API request successful');
      const blob = await response.blob();
      console.log('📦 Response size:', blob.size, 'bytes');
      console.log('📄 Content type:', blob.type);
    } else {
      console.log('❌ API request failed');
    }
    
  } catch (error) {
    console.log('❌ API request failed:', error.message);
  }
}

// Test 3: Create an image element to test actual loading
function testImageLoading() {
  console.log('🖼️ Testing image element loading...');
  
  const testUrls = [
    'http://localhost:4000/uploads/avatars/1756497952680_IMG-20221230-WA0028.jpg',
    'http://localhost:4000/api/files/avatar/1756497952680_IMG-20221230-WA0028.jpg'
  ];
  
  testUrls.forEach((url, index) => {
    console.log(`\n🖼️ Test ${index + 1}: ${url}`);
    
    const img = new Image();
    img.crossOrigin = 'anonymous'; // Try with CORS
    
    img.onload = () => {
      console.log(`✅ Image ${index + 1} loaded successfully`);
      console.log(`  Width: ${img.width}, Height: ${img.height}`);
    };
    
    img.onerror = (error) => {
      console.log(`❌ Image ${index + 1} failed to load:`, error);
    };
    
    img.src = url;
  });
}

// Run all tests
console.log('🚀 Starting CORS tests...\n');

// Run tests sequentially
(async () => {
  console.log('=== Test 1: Static File CORS ===');
  await testAvatarCORS();
  
  console.log('\n=== Test 2: API Route CORS ===');
  await testAPIRoute();
  
  console.log('\n=== Test 3: Image Element Loading ===');
  testImageLoading();
  
  console.log('\n✅ All tests completed!');
})();

// Helper function to check current avatar URLs
window.checkAvatarUrls = () => {
  console.log('🔍 Checking current avatar URLs in the app...');
  
  // Check localStorage for user data
  const user = localStorage.getItem('renbooks_user');
  if (user) {
    const userData = JSON.parse(user);
    console.log('👤 User avatar URL:', userData.avatar);
  }
  
  // Check for any img elements with avatar URLs
  const avatarImages = document.querySelectorAll('img[src*="avatar"]');
  console.log('🖼️ Avatar images found:', avatarImages.length);
  avatarImages.forEach((img, index) => {
    console.log(`  Image ${index + 1}:`, img.src);
  });
};
