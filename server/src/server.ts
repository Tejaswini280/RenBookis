import { createServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from './config/environment.js';
import { app } from './app.js';

// Create HTTP server
const httpServer = createServer(app);

// Add timeout configuration to prevent 502 errors
httpServer.timeout = 30000; // 30 seconds
httpServer.keepAliveTimeout = 65000; // 65 seconds
httpServer.headersTimeout = 66000; // 66 seconds

// Initialize Socket.IO
const io = new Server(httpServer, {
  cors: {
    origin: config.allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });

  // Handle authentication for socket connections
  socket.on('authenticate', async (token: string) => {
    try {
      if (!token) throw new Error('Missing token');

      const payload = jwt.verify(token, config.jwtSecret, {
        issuer: 'renbooks',
        audience: 'renbooks-users',
      }) as jwt.JwtPayload;

      socket.data.user = payload;
      const room = `company:${payload.companyId}`;
      socket.join(room);

      // Join superadmin room for real-time platform updates
      if (payload.isSuperAdmin) {
        socket.join('superadmin');
      }

      socket.emit('authenticated', { room });
    } catch {
      socket.emit('authentication_error', 'Invalid token');
      try { socket.disconnect(true); } catch {
        // Ignore disconnect errors
      }
    }
  });
});

// Attach io to app for use in routes
app.use((req, res, next) => {
  (req as any).io = io;
  next();
});

export { httpServer, io };
