import { Router, Request, Response } from 'express';
import { enhancedAuthMiddleware } from '../middleware/enhancedAuth.js';
import { IntegrationServiceFactory } from '../services/integrationService.js';
import { prisma } from '../config/prisma.js';
import axios from 'axios';

// Add Node.js type declarations
declare const Buffer: any;
declare const process: any;

const router = Router();

// Get available integrations
router.get('/available', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const integrations = IntegrationServiceFactory.getAvailableIntegrations();
    res.json({ integrations });
  } catch (error) {
    console.error('Failed to get available integrations:', error);
    res.status(500).json({
      error: 'Failed to get available integrations',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get company integrations
router.get('/', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const integrations = await prisma.integration.findMany({
      where: { companyId },
      include: {
        webhooks: {
          select: { id: true, name: true, status: true, lastTriggered: true },
        },
        _count: {
          select: { syncLogs: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ integrations });
  } catch (error) {
    console.error('Failed to get integrations:', error);
    res.status(500).json({
      error: 'Failed to get integrations',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create integration
router.post('/', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { companyId } = req.user as { companyId: string };
    const { provider, name, description, config } = req.body;

    const integration = await prisma.integration.create({
      data: {
        companyId,
        provider,
        name,
        description,
        category: req.body.category || 'development',
        config,
        status: 'pending',
      },
    });

    res.status(201).json(integration);
  } catch (error) {
    console.error('Failed to create integration:', error);
    res.status(500).json({
      error: 'Failed to create integration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update integration
router.put('/:integrationId', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { companyId } = req.user as { companyId: string };
    const updates = req.body;

    // Verify ownership
    const integration = await prisma.integration.findFirst({
      where: { id: integrationId, companyId },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    const updatedIntegration = await prisma.integration.update({
      where: { id: integrationId },
      data: updates,
    });

    res.json(updatedIntegration);
  } catch (error) {
    console.error('Failed to update integration:', error);
    res.status(500).json({
      error: 'Failed to update integration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete integration
router.delete('/:integrationId', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Verify ownership
    const integration = await prisma.integration.findFirst({
      where: { id: integrationId, companyId },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    await prisma.integration.delete({
      where: { id: integrationId },
    });

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete integration:', error);
    res.status(500).json({
      error: 'Failed to delete integration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Connect integration
router.post('/:integrationId/connect', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Get integration
    const integration = await prisma.integration.findFirst({
      where: { id: integrationId, companyId },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    // Update integration status to connected
    const updated = await prisma.integration.update({
      where: { id: integrationId },
      data: {
        status: 'connected',
        lastSyncAt: new Date(),
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Failed to connect integration:', error);
    res.status(500).json({
      error: 'Failed to connect integration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Disconnect integration
router.post('/:integrationId/disconnect', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Get integration
    const integration = await prisma.integration.findFirst({
      where: { id: integrationId, companyId },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    // Update integration status to disconnected
    const updated = await prisma.integration.update({
      where: { id: integrationId },
      data: {
        status: 'inactive',
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Failed to disconnect integration:', error);
    res.status(500).json({
      error: 'Failed to disconnect integration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Test integration connection
router.post('/:integrationId/test', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Get integration
    const integration = await prisma.integration.findFirst({
      where: { id: integrationId, companyId },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    // Test connection
    const service = IntegrationServiceFactory.createService(prisma, integration);
    const isConnected = await service.testConnection();

    if (isConnected) {
      // Update status
      await prisma.integration.update({
        where: { id: integrationId },
        data: { status: 'active' },
      });

      res.json({ success: true, message: 'Connection successful' });
    } else {
      await prisma.integration.update({
        where: { id: integrationId },
        data: { status: 'error' },
      });

      res.json({ success: false, message: 'Connection failed' });
    }
  } catch (error) {
    console.error('Failed to test integration:', error);
    res.status(500).json({
      error: 'Failed to test integration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Sync integration data
router.post('/:integrationId/sync', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Get integration
    const integration = await prisma.integration.findFirst({
      where: { id: integrationId, companyId },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    // Start sync
    const service = IntegrationServiceFactory.createService(prisma, integration);
    const result = await service.sync();

    res.json(result);
  } catch (error) {
    console.error('Failed to sync integration:', error);
    res.status(500).json({
      error: 'Failed to sync integration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get integration sync logs
router.get('/:integrationId/logs', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { companyId } = req.user as { companyId: string };
    const limit = parseInt(req.query.limit as string) || 50;

    // Verify ownership
    const integration = await prisma.integration.findFirst({
      where: { id: integrationId, companyId },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    const logs = await prisma.integrationSyncLog.findMany({
      where: { integrationId },
      orderBy: { startedAt: 'desc' },
      take: limit,
    });

    res.json({ logs });
  } catch (error) {
    console.error('Failed to get integration logs:', error);
    res.status(500).json({
      error: 'Failed to get integration logs',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Webhook management
router.post('/:integrationId/webhooks', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { companyId } = req.user as { companyId: string };
    const { name, url, secret, events } = req.body;

    // Verify ownership
    const integration = await prisma.integration.findFirst({
      where: { id: integrationId, companyId },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    const webhook = await prisma.webhook.create({
      data: {
        integrationId,
        name,
        url,
        secret,
        events,
      },
    });

    res.status(201).json(webhook);
  } catch (error) {
    console.error('Failed to create webhook:', error);
    res.status(500).json({
      error: 'Failed to create webhook',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get integration webhooks
router.get('/:integrationId/webhooks', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Verify ownership
    const integration = await prisma.integration.findFirst({
      where: { id: integrationId, companyId },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    const webhooks = await prisma.webhook.findMany({
      where: { integrationId },
      include: {
        _count: {
          select: { logs: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ webhooks });
  } catch (error) {
    console.error('Failed to get webhooks:', error);
    res.status(500).json({
      error: 'Failed to get webhooks',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete webhook
router.delete('/:integrationId/webhooks/:webhookId', enhancedAuthMiddleware(['Admin', 'Manager']), async (req: Request, res: Response) => {
  try {
    const { integrationId, webhookId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Verify ownership through integration
    const webhook = await prisma.webhook.findFirst({
      where: {
        id: webhookId,
        integration: { companyId },
      },
    });

    if (!webhook) {
      return res.status(404).json({ error: 'Webhook not found' });
    }

    await prisma.webhook.delete({
      where: { id: webhookId },
    });

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete webhook:', error);
    res.status(500).json({
      error: 'Failed to delete webhook',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Integration mappings
router.get('/:integrationId/mappings', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Verify ownership
    const integration = await prisma.integration.findFirst({
      where: { id: integrationId, companyId },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    const mappings = await prisma.integrationMapping.findMany({
      where: { integrationId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ mappings });
  } catch (error) {
    console.error('Failed to get integration mappings:', error);
    res.status(500).json({
      error: 'Failed to get integration mappings',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// OAuth flow endpoints
router.get('/:provider/oauth/initiate', enhancedAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const { provider } = req.params;
    const { companyId } = req.user as { companyId: string };

    // Generate state parameter for security
    const state = Buffer.from(JSON.stringify({
      companyId,
      provider,
      timestamp: Date.now()
    })).toString('base64');

    let authUrl: string;
    let clientId: string;

    switch (provider) {
      case 'github':
        clientId = process.env.GITHUB_CLIENT_ID || '';
        authUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&scope=repo,user,read:org&state=${state}`;
        break;

      case 'slack':
        clientId = process.env.SLACK_CLIENT_ID || '';
        authUrl = `https://slack.com/oauth/v2/authorize?client_id=${clientId}&scope=channels:read,chat:write,users:read&state=${state}&user_scope=identity.basic`;
        break;

      case 'jira':
        clientId = process.env.JIRA_CLIENT_ID || '';
        authUrl = `https://auth.atlassian.com/authorize?audience=api.atlassian.com&client_id=${clientId}&scope=read:jira-work,write:jira-work,read:jira-user&redirect_uri=${encodeURIComponent(process.env.JIRA_REDIRECT_URI || '')}&state=${state}&response_type=code&prompt=consent`;
        break;

      default:
        return res.status(400).json({ error: 'Unsupported provider' });
    }

    res.json({ authUrl, state });
  } catch (error) {
    console.error('Failed to initiate OAuth:', error);
    res.status(500).json({
      error: 'Failed to initiate OAuth flow',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.post('/:provider/oauth/callback', async (req: Request, res: Response) => {
  try {
    const { provider } = req.params;
    const { code, state } = req.body;

    if (!code || !state) {
      return res.status(400).json({ error: 'Missing code or state parameter' });
    }

    // Decode and validate state
    const stateData = JSON.parse(Buffer.from(state, 'base64').toString());
    const { companyId, provider: stateProvider } = stateData;

    if (provider !== stateProvider) {
      return res.status(400).json({ error: 'State validation failed' });
    }

    // Check if state is not too old (5 minutes)
    if (Date.now() - stateData.timestamp > 5 * 60 * 1000) {
      return res.status(400).json({ error: 'State expired' });
    }

    let tokenResponse;
    let accessToken: string;
    let refreshToken: string | undefined;
    let expiresAt: Date | undefined;

    switch (provider) {
      case 'github':
        tokenResponse = await axios.post('https://github.com/login/oauth/access_token', {
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
          state
        }, {
          headers: {
            'Accept': 'application/json'
          }
        });

        accessToken = tokenResponse.data.access_token;
        break;

      case 'slack':
        tokenResponse = await axios.post('https://slack.com/api/oauth.v2.access', {
          client_id: process.env.SLACK_CLIENT_ID,
          client_secret: process.env.SLACK_CLIENT_SECRET,
          code,
          state
        });

        accessToken = tokenResponse.data.access_token;
        break;

      case 'jira':
        tokenResponse = await axios.post('https://auth.atlassian.com/oauth/token', {
          grant_type: 'authorization_code',
          client_id: process.env.JIRA_CLIENT_ID,
          client_secret: process.env.JIRA_CLIENT_SECRET,
          code,
          redirect_uri: process.env.JIRA_REDIRECT_URI
        });

        accessToken = tokenResponse.data.access_token;
        refreshToken = tokenResponse.data.refresh_token;
        expiresAt = new Date(Date.now() + (tokenResponse.data.expires_in * 1000));
        break;

      default:
        return res.status(400).json({ error: 'Unsupported provider' });
    }

    // Store the integration
    const integration = await prisma.integration.upsert({
      where: {
        companyId_provider_name: {
          companyId: companyId as string,
          provider: provider as string,
        }
      },
      update: {
        config: {
          accessToken,
          refreshToken,
          expiresAt
        },
        status: 'active',
        lastSyncAt: new Date()
      },
      create: {
        companyId,
        provider,
        name: `${provider.charAt(0).toUpperCase() + provider.slice(1)} Integration`,
        config: {
          accessToken,
          refreshToken,
          expiresAt
        },
        status: 'active',
        lastSyncAt: new Date()
      }
    } as any);

    res.json({
      success: true,
      integration: {
        id: integration.id,
        provider: integration.provider,
        name: integration.name,
        status: integration.status
      }
    });
  } catch (error) {
    console.error('OAuth callback failed:', error);
    res.status(500).json({
      error: 'OAuth callback failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;