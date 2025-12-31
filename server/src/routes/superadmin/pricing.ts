import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../auth.js';
import { validateRequest } from '../../middleware/security.js';
import { z } from 'zod';

const router = Router();

// Superadmin middleware
const superAdminMiddleware = async (req: any, res: any, next: any) => {
  try {
    const { prisma } = req;
    const { userId } = req.user;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { isSuperAdmin: true },
    });

    if (!user?.isSuperAdmin) {
      return res.status(403).json({ error: 'Superadmin access required' });
    }

    next();
  } catch (error) {
    console.error('Superadmin middleware error:', error);
    res.status(500).json({ error: 'Authentication error' });
  }
};

// Validation schemas
const createPricingCardSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required'),
    description: z.string().optional(),
    price: z.number().min(0, 'Price must be non-negative'),
    currency: z.string().default('USD'),
    interval: z.enum(['monthly', 'yearly']),
    features: z.array(z.string()).default([]),
    limitations: z.array(z.string()).optional(),
    isPopular: z.boolean().default(false),
    isActive: z.boolean().default(true),
    sortOrder: z.number().int().default(0),
  }),
});

const updatePricingCardSchema = z.object({
  params: z.object({
    id: z.string().cuid('Invalid pricing card ID'),
  }),
  body: z.object({
    name: z.string().min(1, 'Name is required').optional(),
    description: z.string().optional(),
    price: z.number().min(0, 'Price must be non-negative').optional(),
    currency: z.string().optional(),
    interval: z.enum(['monthly', 'yearly']).optional(),
    features: z.array(z.string()).optional(),
    limitations: z.array(z.string()).optional(),
    isPopular: z.boolean().optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
  }),
});

// GET /api/superadmin/pricing - Get all pricing cards
router.get('/', authMiddleware(), superAdminMiddleware, async (req: any, res) => {
  try {
    const { prisma } = req;
    const { page = 1, limit = 20, activeOnly } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (activeOnly === 'true') {
      where.isActive = true;
    }

    const [pricingCards, total] = await Promise.all([
      prisma.pricingCard.findMany({
        where,
        orderBy: { sortOrder: 'asc' },
        skip,
        take: limitNum,
      }),
      prisma.pricingCard.count({ where }),
    ]);

    res.json({
      pricingCards,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Failed to fetch pricing cards:', error);
    res.status(500).json({ error: 'Failed to fetch pricing cards' });
  }
});

// POST /api/superadmin/pricing - Create pricing card
router.post('/', authMiddleware(), superAdminMiddleware, validateRequest(createPricingCardSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const data = req.body;

    const pricingCard = await prisma.pricingCard.create({
      data: {
        ...data,
        features: data.features || [],
        limitations: data.limitations || null,
      },
    });

    res.json(pricingCard);
  } catch (error) {
    console.error('Failed to create pricing card:', error);
    res.status(500).json({ error: 'Failed to create pricing card' });
  }
});

// PUT /api/superadmin/pricing/:id - Update pricing card
router.put('/:id', authMiddleware(), superAdminMiddleware, validateRequest(updatePricingCardSchema), async (req: any, res) => {
  try {
    const { prisma } = req;
    const { id } = req.params;
    const data = req.body;

    const pricingCard = await prisma.pricingCard.update({
      where: { id },
      data: {
        ...data,
        features: data.features,
        limitations: data.limitations,
        updatedAt: new Date(),
      },
    });

    res.json(pricingCard);
  } catch (error) {
    console.error('Failed to update pricing card:', error);
    res.status(500).json({ error: 'Failed to update pricing card' });
  }
});

// DELETE /api/superadmin/pricing/:id - Delete pricing card
router.delete('/:id', authMiddleware(), superAdminMiddleware, async (req: any, res) => {
  try {
    const { prisma } = req;
    const { id } = req.params;

    // Check if pricing card is being used by active subscriptions
    const activeSubscriptions = await prisma.subscription.count({
      where: {
        pricingCardId: id,
        status: 'active',
      },
    });

    if (activeSubscriptions > 0) {
      return res.status(400).json({
        error: 'Cannot delete pricing card with active subscriptions'
      });
    }

    await prisma.pricingCard.delete({
      where: { id },
    });

    res.json({ message: 'Pricing card deleted successfully' });
  } catch (error) {
    console.error('Failed to delete pricing card:', error);
    res.status(500).json({ error: 'Failed to delete pricing card' });
  }
});

// GET /api/superadmin/pricing/:id/subscriptions - Get subscriptions for pricing card
router.get('/:id/subscriptions', authMiddleware(), superAdminMiddleware, async (req: any, res) => {
  try {
    const { prisma } = req;
    const { id } = req.params;
    const { page = 1, limit = 20, status } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { pricingCardId: id };
    if (status) {
      where.status = status;
    }

    const [subscriptions, total] = await Promise.all([
      prisma.subscription.findMany({
        where,
        include: {
          company: {
            select: {
              id: true,
              name: true,
              taxId: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.subscription.count({ where }),
    ]);

    res.json({
      subscriptions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Failed to fetch subscriptions:', error);
    res.status(500).json({ error: 'Failed to fetch subscriptions' });
  }
});

// POST /api/superadmin/pricing/seed-default - Seed default pricing cards
router.post('/seed-default', authMiddleware(), superAdminMiddleware, async (req: any, res) => {
  try {
    const { prisma } = req;

    const defaultPricingCards = [
      {
        name: 'Basic',
        description: 'Perfect for freelancers and small businesses getting started',
        price: 0,
        currency: 'USD',
        interval: 'monthly',
        features: [
          'Up to 100 expenses per month',
          'Basic expense categorization',
          'Mobile app access',
          'Email support',
          'Basic reporting',
          'Single user account',
        ],
        limitations: [
          'No advanced analytics',
          'Limited integrations',
          'No custom workflows',
        ],
        isPopular: false,
        isActive: true,
        sortOrder: 1,
      },
      {
        name: 'Pro',
        description: 'Ideal for growing businesses with advanced needs',
        price: 24,
        currency: 'USD',
        interval: 'monthly',
        features: [
          'Unlimited expenses',
          'Advanced AI categorization',
          'Multi-user collaboration',
          'Priority email support',
          'Advanced analytics & reporting',
          'Custom workflows',
          'API access',
          'Advanced integrations',
          'Receipt OCR scanning',
        ],
        limitations: [],
        isPopular: true,
        isActive: true,
        sortOrder: 2,
      },
      {
        name: 'Plus',
        description: 'For established businesses requiring enterprise features',
        price: 65,
        currency: 'USD',
        interval: 'monthly',
        features: [
          'Everything in Pro',
          'Unlimited users',
          'Advanced security & compliance',
          'Dedicated account manager',
          'Custom integrations',
          'Advanced audit trails',
          'Priority phone support',
          'SLA guarantee',
          'White-label options',
        ],
        limitations: [],
        isPopular: false,
        isActive: true,
        sortOrder: 3,
      },
    ];

    // Create pricing cards if they don't exist
    const createdCards = [];
    for (const card of defaultPricingCards) {
      const existing = await prisma.pricingCard.findFirst({
        where: { name: card.name },
      });

      if (!existing) {
        const created = await prisma.pricingCard.create({
          data: card,
        });
        createdCards.push(created);
      }
    }

    res.json({
      message: 'Default pricing cards seeded successfully',
      created: createdCards.length,
      cards: createdCards,
    });
  } catch (error) {
    console.error('Failed to seed default pricing cards:', error);
    res.status(500).json({ error: 'Failed to seed default pricing cards' });
  }
});

export default router;
