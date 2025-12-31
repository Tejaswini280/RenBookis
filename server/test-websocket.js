import io from 'socket.io-client';

// Connect to the Socket.IO server
const socket = io('http://localhost:4000', {
  transports: ['websocket', 'polling']
});

socket.on('connect', () => {
  console.log('✅ Connected to WebSocket server');
  
  // Authenticate with JWT token
  const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjbWZjeXEwMjgwMDA0Ym1sbTUwMzFpa2RsIiwicm9sZSI6IkFkbWluIiwiY29tcGFueUlkIjoiY21mY3lwenR3MDAwMGJtbG1uODlmbTVrbyIsImVtYWlsIjoidGVzdEBleGFtcGxlLmNvbSIsIm5hbWUiOiJUZXN0IFVzZXIiLCJpYXQiOjE3NTc0NDcyNTksImV4cCI6MTc1ODA1MjA1OSwiYXVkIjoicmVuYm9va3MtdXNlcnMiLCJpc3MiOiJyZW5ib29rcyJ9.2uFqdob79x_xpdeJiPAwmABUn5ZbwfYzO-quHDZqIuY';
  
  socket.emit('authenticate', token);
});

socket.on('authenticated', (data) => {
  console.log('✅ WebSocket authentication successful:', data);
});

socket.on('authentication_error', (error) => {
  console.log('❌ WebSocket authentication failed:', error);
});

socket.on('disconnect', () => {
  console.log('📡 Disconnected from WebSocket server');
});

// Test timeout
setTimeout(() => {
  console.log('🔄 Test completed, disconnecting...');
  socket.disconnect();
}, 5000);
