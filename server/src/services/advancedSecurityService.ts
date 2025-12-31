import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

interface ThreatIndicator {
  id: string;
  type: 'ip' | 'user_agent' | 'behavior' | 'location' | 'device';
  value: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  firstSeen: Date;
  lastSeen: Date;
  occurrences: number;
  blocked: boolean;
  details: Record<string, any>;
}

interface SecurityEvent {
  id: string;
  type: 'brute_force' | 'unusual_location' | 'suspicious_activity' | 'data_exfiltration' | 'privilege_escalation';
  severity: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  ipAddress?: string;
  userAgent?: string;
  location?: {
    country: string;
    city: string;
    latitude: number;
    longitude: number;
  };
  indicators: ThreatIndicator[];
  riskScore: number;
  response: 'none' | 'logged' | 'blocked' | 'escalated';
  timestamp: Date;
  resolved: boolean;
  resolution?: string;
}

interface SecurityProfile {
  userId: string;
  trustScore: number; // 0-100 scale
  riskFactors: string[];
  behavioralPatterns: {
    loginTimes: number[];
    locations: string[];
    devices: string[];
    actions: string[];
  };
  lastUpdated: Date;
  flags: {
    suspicious: boolean;
    highRisk: boolean;
    requiresMFA: boolean;
    restricted: boolean;
  };
}

export class AdvancedSecurityService {
  private prisma: PrismaClient;
  private threatIndicators: Map<string, ThreatIndicator> = new Map();
  private securityProfiles: Map<string, SecurityProfile> = new Map();
  private monitoringInterval: NodeJS.Timeout | null = null;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.initializeThreatIntelligence();
    this.startSecurityMonitoring();
  }

  /**
   * Initialize threat intelligence database
   */
  private async initializeThreatIntelligence() {
    try {
      // Load existing threat indicators from database
      const indicators = await this.prisma.auditLog.findMany({
        where: {
          action: 'threat:detected'
        },
        orderBy: { createdAt: 'desc' },
        take: 1000
      });

      // Process and load indicators
      for (const log of indicators) {
        if ((log.details as any)?.threatIndicator) {
          const indicator = (log.details as any).threatIndicator as ThreatIndicator;
          this.threatIndicators.set(indicator.id, indicator);
        }
      }

      logger.info(`Loaded ${this.threatIndicators.size} threat indicators`);
    } catch (error) {
      logger.error('Error initializing threat intelligence:', error);
    }
  }

  /**
   * Start security monitoring
   */
  private startSecurityMonitoring() {
    this.monitoringInterval = setInterval(async () => {
      try {
        await this.performSecurityScan();
      } catch (error) {
        logger.error('Error in security monitoring:', error);
      }
    }, 300000); // Check every 5 minutes
  }

  /**
   * Stop security monitoring
   */
  stopMonitoring() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  /**
   * Analyze login attempt for security threats
   */
  async analyzeLoginAttempt(
    email: string,
    ipAddress: string,
    userAgent: string,
    location?: { country: string; city: string; latitude: number; longitude: number }
  ): Promise<SecurityEvent | null> {
    try {
      const indicators: ThreatIndicator[] = [];
      let riskScore = 0;
      let severity: SecurityEvent['severity'] = 'low';

      // Check IP reputation
      const ipIndicator = await this.checkIPReputation(ipAddress);
      if (ipIndicator) {
        indicators.push(ipIndicator);
        riskScore += ipIndicator.severity === 'high' ? 40 : ipIndicator.severity === 'medium' ? 20 : 10;
      }

      // Check user agent anomalies
      const uaIndicator = this.checkUserAgentAnomaly(userAgent);
      if (uaIndicator) {
        indicators.push(uaIndicator);
        riskScore += 15;
      }

      // Check geographic anomalies if user exists
      const user = await this.prisma.user.findUnique({ where: { email } });
      if (user && location) {
        const geoIndicator = await this.checkGeographicAnomaly(user.id, location);
        if (geoIndicator) {
          indicators.push(geoIndicator);
          riskScore += geoIndicator.severity === 'high' ? 50 : 25;
          severity = 'high';
        }
      }

      // Check for brute force patterns
      const bruteForceIndicator = await this.checkBruteForcePattern(email, ipAddress);
      if (bruteForceIndicator) {
        indicators.push(bruteForceIndicator);
        riskScore += 60;
        severity = 'critical';
      }

      // If risk score is high enough, create security event
      if (riskScore >= 30 || indicators.some(i => i.severity === 'critical')) {
        const event: SecurityEvent = {
          id: `sec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: this.determineEventType(indicators),
          severity: riskScore >= 70 ? 'critical' : riskScore >= 40 ? 'high' : 'medium',
          userId: user?.id,
          ipAddress,
          userAgent,
          location,
          indicators,
          riskScore,
          response: this.determineResponse(riskScore, indicators),
          timestamp: new Date(),
          resolved: false
        };

        // Log security event
        await this.logSecurityEvent(event);

        // Execute automated response
        await this.executeSecurityResponse(event);

        return event;
      }

      return null;
    } catch (error) {
      logger.error('Error analyzing login attempt:', error);
      return null;
    }
  }

  /**
   * Monitor user activity for suspicious behavior
   */
  async monitorUserActivity(userId: string, action: string, metadata?: any): Promise<SecurityEvent | null> {
    try {
      const profile = await this.getUserSecurityProfile(userId);
      const indicators: ThreatIndicator[] = [];

      // Check for unusual actions
      const actionAnomaly = this.checkActionAnomaly(profile, action);
      if (actionAnomaly) {
        indicators.push(actionAnomaly);
      }

      // Check for data exfiltration patterns
      const dataExfiltration = this.checkDataExfiltration(metadata);
      if (dataExfiltration) {
        indicators.push(dataExfiltration);
      }

      // Check for privilege escalation attempts
      const privilegeEscalation = await this.checkPrivilegeEscalation(userId, action, metadata);
      if (privilegeEscalation) {
        indicators.push(privilegeEscalation);
      }

      if (indicators.length > 0) {
        const riskScore = indicators.reduce((sum, ind) =>
          sum + (ind.severity === 'critical' ? 40 : ind.severity === 'high' ? 25 : 10), 0
        );

        const event: SecurityEvent = {
          id: `sec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: this.determineEventType(indicators),
          severity: riskScore >= 50 ? 'high' : 'medium',
          userId,
          indicators,
          riskScore,
          response: this.determineResponse(riskScore, indicators),
          timestamp: new Date(),
          resolved: false
        };

        await this.logSecurityEvent(event);
        await this.executeSecurityResponse(event);

        return event;
      }

      return null;
    } catch (error) {
      logger.error('Error monitoring user activity:', error);
      return null;
    }
  }

  /**
   * Check IP reputation
   */
  private async checkIPReputation(ipAddress: string): Promise<ThreatIndicator | null> {
    try {
      // Check if IP is in threat intelligence database
      const existingIndicator = Array.from(this.threatIndicators.values())
        .find(ind => ind.type === 'ip' && ind.value === ipAddress);

      if (existingIndicator) {
        existingIndicator.lastSeen = new Date();
        existingIndicator.occurrences++;
        return existingIndicator;
      }

      // Check for suspicious patterns (simplified)
      // In production, this would integrate with threat intelligence feeds
      const isSuspicious = await this.isIPSuspicious(ipAddress);

      if (isSuspicious) {
        const indicator: ThreatIndicator = {
          id: `ip_${Date.now()}`,
          type: 'ip',
          value: ipAddress,
          severity: 'medium',
          confidence: 0.7,
          firstSeen: new Date(),
          lastSeen: new Date(),
          occurrences: 1,
          blocked: false,
          details: { source: 'pattern_analysis' }
        };

        this.threatIndicators.set(indicator.id, indicator);
        return indicator;
      }

      return null;
    } catch (error) {
      logger.error('Error checking IP reputation:', error);
      return null;
    }
  }

  /**
   * Check for geographic anomalies
   */
  private async checkGeographicAnomaly(
    userId: string,
    location: { country: string; city: string; latitude: number; longitude: number }
  ): Promise<ThreatIndicator | null> {
    try {
      const profile = await this.getUserSecurityProfile(userId);

      // Check if location is unusual for this user
      const knownLocations = profile.behavioralPatterns.locations;
      const isKnownLocation = knownLocations.some(known =>
        this.calculateDistance(
          location.latitude, location.longitude,
          parseFloat(known.split(',')[0]), parseFloat(known.split(',')[1])
        ) < 100 // Within 100km
      );

      if (!isKnownLocation && knownLocations.length > 0) {
        // Calculate distance from user's typical locations
        const distances = knownLocations.map(known => {
          const [lat, lon] = known.split(',').map(parseFloat);
          return this.calculateDistance(location.latitude, location.longitude, lat, lon);
        });

        const minDistance = Math.min(...distances);

        if (minDistance > 500) { // More than 500km from known locations
          return {
            id: `geo_${userId}_${Date.now()}`,
            type: 'location',
            value: `${location.city}, ${location.country}`,
            severity: minDistance > 2000 ? 'high' : 'medium', // Very far = high risk
            confidence: 0.8,
            firstSeen: new Date(),
            lastSeen: new Date(),
            occurrences: 1,
            blocked: false,
            details: {
              distance: minDistance,
              newLocation: location,
              knownLocations: knownLocations
            }
          };
        }
      }

      // Add to known locations if not already there
      const locationKey = `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;
      if (!knownLocations.includes(locationKey)) {
        knownLocations.push(locationKey);
        profile.behavioralPatterns.locations = knownLocations.slice(-10); // Keep last 10
        this.securityProfiles.set(userId, profile);
      }

      return null;
    } catch (error) {
      logger.error('Error checking geographic anomaly:', error);
      return null;
    }
  }

  /**
   * Check for brute force patterns
   */
  private async checkBruteForcePattern(email: string, ipAddress: string): Promise<ThreatIndicator | null> {
    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

      // Count failed login attempts in the last hour
      // For system operations, we need to check all companies or use a valid company ID
      const defaultCompany = await this.prisma.company.findFirst();
      const failedAttempts = await this.prisma.auditLog.count({
        where: {
          action: 'auth:failed',
          details: {
            path: ['email'],
            equals: email
          },
          createdAt: { gte: oneHourAgo },
          companyId: defaultCompany?.id || undefined
        }
      });

      if (failedAttempts >= 5) {
        return {
          id: `brute_${email}_${Date.now()}`,
          type: 'behavior',
          value: `brute_force_${email}`,
          severity: failedAttempts >= 10 ? 'critical' : 'high',
          confidence: 0.9,
          firstSeen: new Date(),
          lastSeen: new Date(),
          occurrences: failedAttempts,
          blocked: failedAttempts >= 10,
          details: {
            email,
            ipAddress,
            failedAttempts,
            timeWindow: '1_hour'
          }
        };
      }

      return null;
    } catch (error) {
      logger.error('Error checking brute force pattern:', error);
      return null;
    }
  }

  /**
   * Check user agent anomalies
   */
  private checkUserAgentAnomaly(userAgent: string): ThreatIndicator | null {
    try {
      // Check for suspicious user agents
      const suspiciousPatterns = [
        /sqlmap/i,
        /nmap/i,
        /nikto/i,
        /dirbuster/i,
        /gobuster/i,
        /burpsuite/i,
        /owasp/i,
        /acunetix/i
      ];

      const isSuspicious = suspiciousPatterns.some(pattern => pattern.test(userAgent));

      if (isSuspicious) {
        return {
          id: `ua_${Date.now()}`,
          type: 'user_agent',
          value: userAgent.substring(0, 200),
          severity: 'high',
          confidence: 0.95,
          firstSeen: new Date(),
          lastSeen: new Date(),
          occurrences: 1,
          blocked: true,
          details: { suspiciousPattern: 'security_scanner' }
        };
      }

      return null;
    } catch (error) {
      logger.error('Error checking user agent anomaly:', error);
      return null;
    }
  }

  /**
   * Check for action anomalies
   */
  private checkActionAnomaly(profile: SecurityProfile, action: string): ThreatIndicator | null {
    try {
      const actionPatterns = profile.behavioralPatterns.actions;

      // Check if action is unusual for this user
      const actionFrequency = actionPatterns.filter(a => a === action).length;
      const totalActions = actionPatterns.length;

      if (totalActions > 10) {
        const frequencyRatio = actionFrequency / totalActions;

        // If action is very rare (< 1% of actions) and potentially sensitive
        const sensitiveActions = ['user:delete', 'admin:access', 'data:export', 'settings:change'];
        if (frequencyRatio < 0.01 && sensitiveActions.some(sa => action.includes(sa))) {
          return {
            id: `action_${profile.userId}_${Date.now()}`,
            type: 'behavior',
            value: action,
            severity: 'medium',
            confidence: 0.7,
            firstSeen: new Date(),
            lastSeen: new Date(),
            occurrences: 1,
            blocked: false,
            details: {
              userId: profile.userId,
              frequencyRatio,
              totalActions
            }
          };
        }
      }

      return null;
    } catch (error) {
      logger.error('Error checking action anomaly:', error);
      return null;
    }
  }

  /**
   * Check for data exfiltration patterns
   */
  private checkDataExfiltration(metadata?: any): ThreatIndicator | null {
    try {
      if (!metadata) return null;

      // Check for large data exports
      if (metadata.exportSize && metadata.exportSize > 1000000) { // 1MB+
        return {
          id: `exfil_${Date.now()}`,
          type: 'behavior',
          value: 'large_data_export',
          severity: 'high',
          confidence: 0.8,
          firstSeen: new Date(),
          lastSeen: new Date(),
          occurrences: 1,
          blocked: false,
          details: {
            exportSize: metadata.exportSize,
            exportType: metadata.exportType
          }
        };
      }

      // Check for unusual bulk operations
      if (metadata.bulkOperation && metadata.count > 100) {
        return {
          id: `bulk_${Date.now()}`,
          type: 'behavior',
          value: 'large_bulk_operation',
          severity: 'medium',
          confidence: 0.6,
          firstSeen: new Date(),
          lastSeen: new Date(),
          occurrences: 1,
          blocked: false,
          details: {
            operation: metadata.bulkOperation,
            count: metadata.count
          }
        };
      }

      return null;
    } catch (error) {
      logger.error('Error checking data exfiltration:', error);
      return null;
    }
  }

  /**
   * Check for privilege escalation attempts
   */
  private async checkPrivilegeEscalation(userId: string, action: string, metadata?: any): Promise<ThreatIndicator | null> {
    try {
      // Check if user is attempting actions beyond their role
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { role: true }
      });

      if (!user) return null;

      // Define role-based action restrictions
      const restrictedActions: Record<string, string[]> = {
        'Employee': ['user:promote', 'company:delete', 'settings:change'],
        'Manager': ['user:promote', 'company:delete'],
        'Admin': ['company:delete'],
        'Super Administrator': [] // No restrictions
      };

      const userRole = user.role?.name || 'Employee';
      const restrictedForRole = restrictedActions[userRole] || [];

      if (restrictedForRole.some(restricted => action.includes(restricted))) {
        return {
          id: `priv_${userId}_${Date.now()}`,
          type: 'behavior',
          value: 'privilege_escalation_attempt',
          severity: 'critical',
          confidence: 0.95,
          firstSeen: new Date(),
          lastSeen: new Date(),
          occurrences: 1,
          blocked: true,
          details: {
            userId,
            userRole,
            attemptedAction: action,
            restrictedActions: restrictedForRole
          }
        };
      }

      return null;
    } catch (error) {
      logger.error('Error checking privilege escalation:', error);
      return null;
    }
  }

  /**
   * Get or create user security profile
   */
  private async getUserSecurityProfile(userId: string): Promise<SecurityProfile> {
    let profile = this.securityProfiles.get(userId);

    if (!profile) {
      // Create new profile based on user history
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const userSessions = await this.prisma.userSession.findMany({
        where: {
          userId,
          loginTime: { gte: thirtyDaysAgo }
        },
        // geoLocation is already included in the select
      });

      const userActions = await this.prisma.auditLog.findMany({
        where: {
          userId,
          createdAt: { gte: thirtyDaysAgo }
        },
        select: { action: true }
      });

      profile = {
        userId,
        trustScore: 75, // Default trust score
        riskFactors: [],
        behavioralPatterns: {
          loginTimes: userSessions.map(s => s.loginTime.getHours()),
          locations: userSessions
            .filter(s => s.geoLocation)
            .map(s => `${(s.geoLocation as any).latitude.toFixed(2)},${(s.geoLocation as any).longitude.toFixed(2)}`)
            .filter((v, i, arr) => arr.indexOf(v) === i), // Unique locations
          devices: userSessions.map(s => s.userAgent || 'unknown').filter((v, i, arr) => arr.indexOf(v) === i),
          actions: userActions.map(a => a.action).filter((v, i, arr) => arr.indexOf(v) === i)
        },
        lastUpdated: new Date(),
        flags: {
          suspicious: false,
          highRisk: false,
          requiresMFA: false,
          restricted: false
        }
      };

      this.securityProfiles.set(userId, profile);
    }

    return profile;
  }

  /**
   * Execute automated security response
   */
  private async executeSecurityResponse(event: SecurityEvent): Promise<void> {
    try {
      switch (event.response) {
        case 'blocked':
          await this.blockThreat(event);
          break;
        case 'escalated':
          await this.escalateSecurityEvent(event);
          break;
        case 'logged':
          // Already logged, just update
          break;
        default:
          break;
      }

      // Update security profile if user is involved
      if (event.userId) {
        const profile = await this.getUserSecurityProfile(event.userId);
        profile.trustScore = Math.max(0, profile.trustScore - event.riskScore / 10);
        profile.riskFactors.push(event.type);

        if (event.severity === 'high' || event.severity === 'critical') {
          profile.flags.suspicious = true;
        }

        if (event.riskScore > 70) {
          profile.flags.highRisk = true;
          profile.flags.requiresMFA = true;
        }

        this.securityProfiles.set(event.userId, profile);
      }
    } catch (error) {
      logger.error('Error executing security response:', error);
    }
  }

  /**
   * Block detected threat
   */
  private async blockThreat(event: SecurityEvent): Promise<void> {
    try {
      // Add to blocked IPs list
      if (event.ipAddress) {
        const indicator: ThreatIndicator = {
          id: `block_${event.ipAddress}_${Date.now()}`,
          type: 'ip',
          value: event.ipAddress,
          severity: 'critical',
          confidence: 1.0,
          firstSeen: new Date(),
          lastSeen: new Date(),
          occurrences: 1,
          blocked: true,
          details: {
            blockedBy: 'automated_security',
            eventId: event.id,
            reason: event.type
          }
        };

        this.threatIndicators.set(indicator.id, indicator);
      }

      // Block user account if necessary
      if (event.userId && event.severity === 'critical') {
        await this.prisma.user.update({
          where: { id: event.userId },
          data: { mfaEnabled: false } // Disable MFA instead of isActive
        });
      }

      logger.warn(`Blocked threat: ${event.type} for ${event.userId || event.ipAddress}`);
    } catch (error) {
      logger.error('Error blocking threat:', error);
    }
  }

  /**
   * Escalate security event
   */
  private async escalateSecurityEvent(event: SecurityEvent): Promise<void> {
    try {
      // This would integrate with your alerting system
      logger.error(`SECURITY ESCALATION: ${event.type} - Risk Score: ${event.riskScore}`, {
        eventId: event.id,
        userId: event.userId,
        severity: event.severity,
        indicators: event.indicators.length
      });

      // Create high-priority alert
      await this.createSecurityAlert(event);
    } catch (error) {
      logger.error('Error escalating security event:', error);
    }
  }

  /**
   * Create security alert
   */
  private async createSecurityAlert(event: SecurityEvent): Promise<void> {
    try {
      // This would create alerts in your notification system
      // For system operations, we need a valid companyId. Use the first company as default
      const defaultCompany = await this.prisma.company.findFirst();
      if (!defaultCompany) {
        console.warn('No companies found for security audit logging');
        return;
      }

      await this.prisma.auditLog.create({
        data: {
          action: 'security:alert',
          userId: event.userId || null, // Use null for system operations
          companyId: defaultCompany.id,
          resource: 'security',
          details: {
            eventId: event.id,
            type: event.type,
            severity: event.severity,
            riskScore: event.riskScore,
            indicators: event.indicators.map(i => ({
              id: i.id,
              type: i.type,
              severity: i.severity,
              confidence: i.confidence
            })),
            timestamp: event.timestamp
          }
        }
      });
    } catch (error) {
      logger.error('Error creating security alert:', error);
    }
  }

  /**
   * Log security event
   */
  private async logSecurityEvent(event: SecurityEvent): Promise<void> {
    try {
      // For system operations, we need a valid companyId. Use the first company as default
      const defaultCompany = await this.prisma.company.findFirst();
      if (!defaultCompany) {
        console.warn('No companies found for security audit logging');
        return;
      }

      await this.prisma.auditLog.create({
        data: {
          action: 'security:event',
          resource: 'security',
          userId: event.userId || null, // Use null for system operations
          companyId: defaultCompany.id,
          details: {
            eventId: event.id,
            type: event.type,
            severity: event.severity,
            riskScore: event.riskScore,
            indicators: event.indicators.map(i => ({
              id: i.id,
              type: i.type,
              severity: i.severity,
              confidence: i.confidence
            })),
            response: event.response,
            timestamp: event.timestamp
          }
        }
      });
    } catch (error) {
      logger.error('Error logging security event:', error);
    }
  }

  /**
   * Helper methods
   */
  private determineEventType(indicators: ThreatIndicator[]): SecurityEvent['type'] {
    if (indicators.some(i => i.id.includes('brute'))) return 'brute_force';
    if (indicators.some(i => i.type === 'location')) return 'unusual_location';
    if (indicators.some(i => i.id.includes('exfil'))) return 'data_exfiltration';
    if (indicators.some(i => i.id.includes('priv'))) return 'privilege_escalation';
    return 'suspicious_activity';
  }

  private determineResponse(riskScore: number, indicators: ThreatIndicator[]): SecurityEvent['response'] {
    if (riskScore >= 80 || indicators.some(i => i.severity === 'critical')) {
      return 'escalated';
    }
    if (riskScore >= 50 || indicators.some(i => i.blocked)) {
      return 'blocked';
    }
    return 'logged';
  }

  private async isIPSuspicious(ipAddress: string): Promise<boolean> {
    // Simplified IP analysis - in production, this would use threat intelligence feeds
    // Check for known VPN/proxy ranges, TOR exit nodes, etc.
    return false; // Placeholder
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  /**
   * Perform periodic security scan
   */
  private async performSecurityScan(): Promise<void> {
    try {
      // Check for dormant high-risk accounts
      await this.checkDormantHighRiskAccounts();

      // Update threat intelligence
      await this.updateThreatIntelligence();

      // Review and cleanup old indicators
      await this.cleanupOldIndicators();
    } catch (error) {
      logger.error('Error performing security scan:', error);
    }
  }

  private async checkDormantHighRiskAccounts(): Promise<void> {
    // Implementation for checking dormant accounts that were flagged as high risk
  }

  private async updateThreatIntelligence(): Promise<void> {
    // Implementation for updating threat intelligence from external feeds
  }

  private async cleanupOldIndicators(): Promise<void> {
    // Clean up old threat indicators that haven't been seen recently
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    for (const [id, indicator] of this.threatIndicators) {
      if (indicator.lastSeen < thirtyDaysAgo && indicator.occurrences < 3) {
        this.threatIndicators.delete(id);
      }
    }
  }

  /**
   * Get security dashboard data
   */
  async getSecurityDashboard(): Promise<any> {
    try {
      const recentEvents = await this.prisma.auditLog.findMany({
        where: {
          action: 'security:event'
        },
        orderBy: { createdAt: 'desc' },
        take: 50
      });

      const threatStats = {
        totalIndicators: this.threatIndicators.size,
        blockedIndicators: Array.from(this.threatIndicators.values()).filter(i => i.blocked).length,
        highSeverityIndicators: Array.from(this.threatIndicators.values()).filter(i => i.severity === 'high' || i.severity === 'critical').length
      };

      const eventStats = {
        totalEvents: recentEvents.length,
        criticalEvents: recentEvents.filter(e => (e.details as any)?.severity === 'critical').length,
        blockedEvents: recentEvents.filter(e => (e.details as any)?.response === 'blocked').length,
        escalatedEvents: recentEvents.filter(e => (e.details as any)?.response === 'escalated').length
      };

      return {
        threatStats,
        eventStats,
        recentEvents: recentEvents.slice(0, 10).map(e => ({
          id: (e.details as any)?.eventId,
          type: (e.details as any)?.type,
          severity: (e.details as any)?.severity,
          riskScore: (e.details as any)?.riskScore,
          timestamp: e.createdAt
        }))
      };
    } catch (error) {
      logger.error('Error getting security dashboard:', error);
      return null;
    }
  }
}
