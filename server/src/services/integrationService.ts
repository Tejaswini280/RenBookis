import { PrismaClient } from '@prisma/client';
import { Integration } from '@prisma/client';

export interface IntegrationConfig {
  provider: string;
  name: string;
  description?: string;
  requiredScopes: string[];
  authType: 'oauth2' | 'api_key' | 'webhook' | 'basic_auth';
  baseUrl?: string;
  endpoints: {
    [key: string]: string;
  };
}

export interface IntegrationCredentials {
  accessToken?: string;
  refreshToken?: string;
  apiKey?: string;
  username?: string;
  password?: string;
  webhookSecret?: string;
  expiresAt?: Date;
}

export interface SyncResult {
  success: boolean;
  recordsProcessed: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsFailed: number;
  errors: string[];
  metadata?: Record<string, any>;
}

export abstract class BaseIntegrationService {
  protected prisma: PrismaClient;
  protected integration: Integration;

  constructor(prisma: PrismaClient, integration: Integration) {
    this.prisma = prisma;
    this.integration = integration;
  }

  abstract getConfig(): IntegrationConfig;
  abstract validateCredentials(): Promise<boolean>;
  abstract sync(): Promise<SyncResult>;
  abstract testConnection(): Promise<boolean>;

  protected async getCredentials(): Promise<IntegrationCredentials> {
    const config = this.integration.settings as any;
    return {
      accessToken: config.accessToken,
      refreshToken: config.refreshToken,
      apiKey: config.apiKey,
      username: config.username,
      password: config.password,
      webhookSecret: config.webhookSecret,
      expiresAt: config.expiresAt ? new Date(config.expiresAt) : undefined,
    };
  }

  protected async makeRequest(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<any> {
    const config = this.getConfig();
    const credentials = await this.getCredentials();
    const baseUrl = config.baseUrl || '';

    const url = endpoint.startsWith('http') ? endpoint : `${baseUrl}${endpoint}`;

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Add authentication headers based on auth type
    switch (config.authType) {
      case 'oauth2':
        if (credentials.accessToken) {
          (headers as any)['Authorization'] = `Bearer ${credentials.accessToken}`;
        }
        break;
      case 'api_key':
        if (credentials.apiKey) {
          (headers as any)['Authorization'] = `Bearer ${credentials.apiKey}`;
        }
        break;
      case 'basic_auth':
        if (credentials.username && credentials.password) {
          const auth = btoa(`${credentials.username}:${credentials.password}`);
          (headers as any)['Authorization'] = `Basic ${auth}`;
        }
        break;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }

  protected async logSync(syncLogId: string, result: Partial<SyncResult>): Promise<void> {
      await this.prisma.integrationSyncLog.update({
      where: { id: syncLogId },
      data: {
        ...result,
      },
    });
  }

  protected async createSyncLog(syncType: string): Promise<string> {
    const syncLog = await this.prisma.integrationSyncLog.create({
      data: {
        integrationId: this.integration.id,
        syncType,
        status: 'pending',
      },
    });
    return syncLog.id;
  }

  protected async updateIntegrationStatus(status: string): Promise<void> {
    await this.prisma.integration.update({
      where: { id: this.integration.id },
      data: {
        status,
        lastSyncAt: new Date(),
      },
    });
  }
}

export class GitHubIntegrationService extends BaseIntegrationService {
  getConfig(): IntegrationConfig {
    return {
      provider: 'github',
      name: 'GitHub',
      description: 'Connect with GitHub for repository and project management',
      requiredScopes: ['repo', 'user', 'read:org'],
      authType: 'oauth2',
      baseUrl: 'https://api.github.com',
      endpoints: {
        user: '/user',
        repos: '/user/repos',
        orgRepos: '/orgs/{org}/repos',
        repo: '/repos/{owner}/{repo}',
        issues: '/repos/{owner}/{repo}/issues',
        pullRequests: '/repos/{owner}/{repo}/pulls',
        commits: '/repos/{owner}/{repo}/commits',
        branches: '/repos/{owner}/{repo}/branches',
      },
    };
  }

  async validateCredentials(): Promise<boolean> {
    try {
      await this.makeRequest('/user');
      return true;
    } catch (error) {
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    return this.validateCredentials();
  }

  async sync(): Promise<SyncResult> {
    const syncLogId = await this.createSyncLog('full_sync');
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsFailed: 0,
      errors: [],
    };

    try {
      // Get user repositories
      const repos = await this.makeRequest('/user/repos?per_page=100');

      for (const repo of repos) {
        try {
          // Create or update project from repository
          const projectData = {
            name: repo.name,
            description: repo.description,
            startDate: new Date(repo.created_at),
            status: repo.archived ? 'Completed' : 'Active',
            budget: null,
            clientId: null,
            managerId: null,
            companyId: this.integration.companyId,
          };

          // Check if project already exists
          const existingProject = await this.prisma.project.findFirst({
            where: {
              companyId: this.integration.companyId,
              name: repo.name,
            },
          });

          if (!existingProject) {
            await this.prisma.project.create({
              data: projectData,
            });
            result.recordsCreated++;
          } else {
            await this.prisma.project.update({
              where: { id: existingProject.id },
              data: projectData,
            });
            result.recordsUpdated++;
          }

          result.recordsProcessed++;
        } catch (error) {
          result.recordsFailed++;
          result.errors.push(`Failed to sync repo ${repo.name}: ${error}`);
        }
      }

      result.success = result.errors.length === 0;
      await this.logSync(syncLogId, result);
      await this.updateIntegrationStatus(result.success ? 'active' : 'error');

    } catch (error) {
      result.errors.push(`Sync failed: ${error}`);
      await this.logSync(syncLogId, result);
      await this.updateIntegrationStatus('error');
    }

    return result;
  }
}

export class SlackIntegrationService extends BaseIntegrationService {
  getConfig(): IntegrationConfig {
    return {
      provider: 'slack',
      name: 'Slack',
      description: 'Connect with Slack for team communication',
      requiredScopes: ['channels:read', 'users:read', 'channels:history'],
      authType: 'oauth2',
      baseUrl: 'https://slack.com/api',
      endpoints: {
        authTest: '/auth.test',
        channels: '/conversations.list',
        users: '/users.list',
        channelHistory: '/conversations.history',
        postMessage: '/chat.postMessage',
      },
    };
  }

  async validateCredentials(): Promise<boolean> {
    try {
      const response = await this.makeRequest('/auth.test');
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    return this.validateCredentials();
  }

  async sync(): Promise<SyncResult> {
    const syncLogId = await this.createSyncLog('full_sync');
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsFailed: 0,
      errors: [],
    };

    try {
      // Get Slack users and map to employees
      const usersResponse = await this.makeRequest('/users.list');
      const slackUsers = usersResponse.members || [];

      for (const slackUser of slackUsers) {
        if (!slackUser.is_bot && !slackUser.deleted) {
          try {
            // Try to match Slack user with employee by email
            const employee = await this.prisma.employee.findFirst({
              where: {
                companyId: this.integration.companyId,
                email: slackUser.profile?.email,
              },
            });

            if (employee) {
              // Update employee with Slack ID mapping
              await this.prisma.integrationMapping.upsert({
                where: {
                  integrationId_entityType_externalId: {
                    integrationId: this.integration.id,
                    entityType: 'employee',
                    externalId: slackUser.id,
                  },
                },
                update: {
                  internalId: employee.id,
                  lastSyncedAt: new Date(),
                  syncStatus: 'synced',
                },
                create: {
                  integrationId: this.integration.id,
                  entityType: 'employee',
                  externalId: slackUser.id,
                  internalId: employee.id,
                  mappingType: 'bidirectional',
                  lastSyncedAt: new Date(),
                  syncStatus: 'synced',
                },
              });

              result.recordsProcessed++;
            }
          } catch (error) {
            result.recordsFailed++;
            result.errors.push(`Failed to sync user ${slackUser.name}: ${error}`);
          }
        }
      }

      result.success = result.errors.length === 0;
      await this.logSync(syncLogId, result);
      await this.updateIntegrationStatus(result.success ? 'active' : 'error');

    } catch (error) {
      result.errors.push(`Sync failed: ${error}`);
      await this.logSync(syncLogId, result);
      await this.updateIntegrationStatus('error');
    }

    return result;
  }

  async postMessage(channel: string, message: string): Promise<any> {
    return this.makeRequest('/chat.postMessage', {
      method: 'POST',
      body: JSON.stringify({
        channel,
        text: message,
      }),
    });
  }
}

export class JiraIntegrationService extends BaseIntegrationService {
  getConfig(): IntegrationConfig {
    return {
      provider: 'jira',
      name: 'Jira',
      description: 'Connect with Atlassian Jira for issue tracking',
      requiredScopes: ['read:jira-work', 'read:jira-user', 'write:jira-work'],
      authType: 'oauth2',
      endpoints: {
        myself: '/rest/api/3/myself',
        projects: '/rest/api/3/project',
        issues: '/rest/api/3/search',
        issue: '/rest/api/3/issue/{id}',
        createIssue: '/rest/api/3/issue',
      },
    };
  }

  async validateCredentials(): Promise<boolean> {
    try {
      const config = this.integration.settings as any;
      const baseUrl = config.baseUrl;
      if (!baseUrl) return false;

      await this.makeRequest(`${baseUrl}/rest/api/3/myself`);
      return true;
    } catch (error) {
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    return this.validateCredentials();
  }

  async sync(): Promise<SyncResult> {
    const syncLogId = await this.createSyncLog('full_sync');
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsFailed: 0,
      errors: [],
    };

    try {
      const config = this.integration.settings as any;
      const baseUrl = config.baseUrl;
      if (!baseUrl) {
        throw new Error('Jira base URL not configured');
      }

      // Get Jira projects
      const projects = await this.makeRequest(`${baseUrl}/rest/api/3/project`);

      for (const jiraProject of projects) {
        try {
          // Create or update project from Jira project
          const projectData = {
            name: jiraProject.name,
            description: jiraProject.description,
            startDate: new Date(),
            status: 'Active',
            budget: null,
            clientId: null,
            managerId: null,
            companyId: this.integration.companyId,
          };

          // Check if project already exists
          const existingProject = await this.prisma.project.findFirst({
            where: {
              companyId: this.integration.companyId,
              name: jiraProject.name,
            },
          });

          if (!existingProject) {
            await this.prisma.project.create({
              data: projectData,
            });
            result.recordsCreated++;
          } else {
            await this.prisma.project.update({
              where: { id: existingProject.id },
              data: projectData,
            });
            result.recordsUpdated++;
          }

          result.recordsProcessed++;
        } catch (error) {
          result.recordsFailed++;
          result.errors.push(`Failed to sync Jira project ${jiraProject.name}: ${error}`);
        }
      }

      result.success = result.errors.length === 0;
      await this.logSync(syncLogId, result);
      await this.updateIntegrationStatus(result.success ? 'active' : 'error');

    } catch (error) {
      result.errors.push(`Sync failed: ${error}`);
      await this.logSync(syncLogId, result);
      await this.updateIntegrationStatus('error');
    }

    return result;
  }

  async createIssue(projectKey: string, issueData: any): Promise<any> {
    const config = this.integration.settings as any;
    const baseUrl = config.baseUrl;

    return this.makeRequest(`${baseUrl}/rest/api/3/issue`, {
      method: 'POST',
      body: JSON.stringify({
        fields: {
          project: { key: projectKey },
          ...issueData,
        },
      }),
    });
  }
}

// Integration Factory
export class IntegrationServiceFactory {
  static createService(prisma: PrismaClient, integration: Integration): BaseIntegrationService {
    switch (integration.provider) {
      case 'github':
        return new GitHubIntegrationService(prisma, integration);
      case 'slack':
        return new SlackIntegrationService(prisma, integration);
      case 'jira':
        return new JiraIntegrationService(prisma, integration);
      default:
        throw new Error(`Unsupported integration provider: ${integration.provider}`);
    }
  }

  static getAvailableIntegrations(): IntegrationConfig[] {
    return [
      new GitHubIntegrationService(null as any, null as any).getConfig(),
      new SlackIntegrationService(null as any, null as any).getConfig(),
      new JiraIntegrationService(null as any, null as any).getConfig(),
    ];
  }
}