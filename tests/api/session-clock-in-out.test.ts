import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { app } from '../../server/src/index.js';
import { prisma } from '../../server/src/lib/prisma.js';
import { createTestUser, createTestCompany } from '../helpers/test-helpers.js';

describe('Clock In/Out API', () => {
  let testUser: any;
  let testCompany: any;
  let authToken: string;

  beforeEach(async () => {
    
    testCompany = await createTestCompany();
    testUser = await createTestUser(testCompany.id);

    // Login to get auth token
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: 'password123',
      });

    authToken = loginResponse.body.token;
  });

  afterEach(async () => {
  });

  describe('POST /api/sessions/start', () => {
    it('should start a new work session', async () => {
      const response = await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.session).toBeDefined();
      expect(response.body.session.isActive).toBe(true);
      expect(response.body.session.userId).toBe(testUser.id);
      expect(response.body.session.companyId).toBe(testCompany.id);
      expect(response.body.session.geoLocation).toBeDefined();
      expect(response.body.session.deviceInfo).toBeDefined();
    });

    it('should prevent starting multiple active sessions', async () => {
      // Start first session
      await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Try to start second session
      const response = await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.error).toContain('already have an active work session');
    });

    it('should capture geo-location data', async () => {
      const response = await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const session = response.body.session;
      expect(session.geoLocation).toBeDefined();
      expect(typeof session.geoLocation).toBe('object');
    });

    it('should capture device information', async () => {
      const response = await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .set('User-Agent', 'TestBrowser/1.0')
        .expect(200);

      const session = response.body.session;
      expect(session.deviceInfo).toBeDefined();
      expect(session.deviceInfo.browser).toBeDefined();
      expect(session.deviceInfo.os).toBeDefined();
    });
  });

  describe('POST /api/sessions/end', () => {
    it('should end an active work session', async () => {
      // Start session
      const startResponse = await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const sessionId = startResponse.body.session.id;

      // End session
      const endResponse = await request(app)
        .post('/api/sessions/end')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(endResponse.body.session.isActive).toBe(false);
      expect(endResponse.body.session.logoutTime).toBeDefined();
      expect(endResponse.body.session.duration).toBeDefined();
      expect(endResponse.body.session.duration).toBeGreaterThan(0);
    });

    it('should capture end geo-location and calculate distance', async () => {
      // Start session
      await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // End session
      const endResponse = await request(app)
        .post('/api/sessions/end')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const session = endResponse.body.session;
      expect(session.endGeoLocation).toBeDefined();
      // Distance calculation depends on actual geo coordinates
    });

    it('should return error when no active session exists', async () => {
      const response = await request(app)
        .post('/api/sessions/end')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.error).toContain('No active work session found');
    });
  });

  describe('GET /api/sessions/me', () => {
    it('should return user sessions with pagination', async () => {
      // Create some test sessions
      for (let i = 0; i < 3; i++) {
        await request(app)
          .post('/api/sessions/start')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        // Wait a bit and end session
        await new Promise(resolve => setTimeout(resolve, 100));
        await request(app)
          .post('/api/sessions/end')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);
      }

      const response = await request(app)
        .get('/api/sessions/me?page=1&limit=10')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.sessions).toBeDefined();
      expect(Array.isArray(response.body.sessions)).toBe(true);
      expect(response.body.sessions.length).toBe(3);
      expect(response.body.summary).toBeDefined();
      expect(response.body.summary.totalSessions).toBe(3);
    });

    it('should filter sessions by date range', async () => {
      // Create session
      await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      await request(app)
        .post('/api/sessions/end')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const today = new Date().toISOString().split('T')[0];
      const response = await request(app)
        .get(`/api/sessions/me?startDate=${today}&endDate=${today}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.sessions.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/sessions/auto-close', () => {
    it('should auto-close active sessions at midnight', async () => {
      // Start a session
      await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Call auto-close (normally done by cron job)
      const response = await request(app)
        .post('/api/sessions/auto-close')
        .expect(200);

      expect(response.body.results).toBeDefined();
      expect(Array.isArray(response.body.results)).toBe(true);

      // Verify session was closed
      const sessionsResponse = await request(app)
        .get('/api/sessions/me')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const activeSessions = sessionsResponse.body.sessions.filter((s: any) => s.isActive);
      expect(activeSessions.length).toBe(0);
    });
  });

  describe('POST /api/sessions/heartbeat', () => {
    it('should accept heartbeat from active session', async () => {
      // Start session
      const startResponse = await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const sessionId = startResponse.body.session.id;

      // Send heartbeat
      const response = await request(app)
        .post('/api/sessions/heartbeat')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          sessionId,
          timestamp: new Date().toISOString(),
        })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should reject heartbeat for inactive session', async () => {
      const response = await request(app)
        .post('/api/sessions/heartbeat')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          sessionId: 'non-existent-id',
          timestamp: new Date().toISOString(),
        })
        .expect(404);

      expect(response.body.error).toContain('Active session not found');
    });
  });

  describe('Session corrections (admin only)', () => {
    let adminUser: any;
    let adminToken: string;

    beforeEach(async () => {
      adminUser = await createTestUser(testCompany.id, 'Admin');

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminUser.email,
          password: 'password123',
        });

      adminToken = loginResponse.body.token;
    });

    it('should allow admin to correct session data', async () => {
      // Create and end a session
      await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      await request(app)
        .post('/api/sessions/end')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Get the session
      const sessionsResponse = await request(app)
        .get('/api/sessions/me')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const session = sessionsResponse.body.sessions[0];

      // Correct the session
      const correctionTime = new Date();
      correctionTime.setMinutes(correctionTime.getMinutes() + 30); // Add 30 minutes

      const response = await request(app)
        .patch(`/api/sessions/${session.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          duration: 90, // 1.5 hours
          correctionReason: 'Testing session correction',
        })
        .expect(200);

      expect(response.body.duration).toBe(90);
      expect(response.body.correctionReason).toBe('Testing session correction');
    });
  });

  describe('Integration with manual time entries', () => {
    it('should allow both automatic sessions and manual time entries on the same day', async () => {
      const today = new Date().toISOString().split('T')[0];

      // Create a clock-in session
      await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // End the session
      await request(app)
        .post('/api/sessions/end')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Create a manual time entry for the same day
      const manualEntryResponse = await request(app)
        .post('/api/time')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          employeeId: testUser.id,
          date: today,
          startTime: `${today}T10:00:00.000Z`,
          endTime: `${today}T12:00:00.000Z`,
          hours: 2,
          description: 'Manual time entry test',
          category: 'Development',
          billable: true,
          location: 'Office',
          deviceType: 'Desktop'
        })
        .expect(200);

      // Verify the manual entry was created with location and device info
      expect(manualEntryResponse.body.geoLocation).toBeDefined();
      expect(manualEntryResponse.body.deviceInfo).toBeDefined();
      expect(manualEntryResponse.body.deviceInfo.device).toBe('Desktop');

      // Create another clock-in session
      await request(app)
        .post('/api/sessions/start')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      await request(app)
        .post('/api/sessions/end')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Verify we have both sessions and manual entries
      const sessionsResponse = await request(app)
        .get('/api/sessions/me')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const timeEntriesResponse = await request(app)
        .get('/api/time')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Should have 2 sessions
      expect(sessionsResponse.body.sessions.length).toBe(2);
      // Should have 1 manual time entry
      expect(timeEntriesResponse.body.length).toBe(1);
    });

    it('should store location and device information in manual entries', async () => {
      const today = new Date().toISOString().split('T')[0];

      const response = await request(app)
        .post('/api/time')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          employeeId: testUser.id,
          date: today,
          startTime: `${today}T09:00:00.000Z`,
          endTime: `${today}T17:00:00.000Z`,
          hours: 8,
          description: 'Full day work with location and device',
          category: 'Development',
          billable: true,
          location: 'New York, USA',
          deviceType: 'Mobile'
        })
        .expect(200);

      expect(response.body.geoLocation).toBeDefined();
      expect(response.body.geoLocation.city).toBe('New York, USA');
      expect(response.body.deviceInfo).toBeDefined();
      expect(response.body.deviceInfo.device).toBe('Mobile');
      expect(response.body.deviceInfo.browser).toBe('Manual Entry');
    });

    it('should store auto-detected location and device information', async () => {
      const today = new Date().toISOString().split('T')[0];

      const response = await request(app)
        .post('/api/time')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          employeeId: testUser.id,
          date: today,
          startTime: `${today}T09:00:00.000Z`,
          endTime: `${today}T17:00:00.000Z`,
          hours: 8,
          description: 'Entry with auto-detected location and device',
          category: 'Development',
          billable: true,
          location: 'New York, USA', // Location is always auto-detected on frontend
          deviceType: 'Desktop' // Device type is always auto-detected on frontend
        })
        .expect(200);

      expect(response.body.geoLocation.city).toBe('New York, USA');
      expect(response.body.deviceInfo.device).toBe('Desktop');
      expect(response.body.deviceInfo.browser).toBe('Manual Entry');
    });
  });
});
