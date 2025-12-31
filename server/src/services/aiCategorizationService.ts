import { PrismaClient } from '@prisma/client';
import OpenAI from 'openai';

// Export for use in other AI services
export { OpenAI };

export interface ExpenseData {
  description: string;
  merchant?: string;
  amount?: number;
  date?: Date;
  paymentMethod?: string;
  notes?: string;
}

export interface CategorySuggestion {
  category: string;
  confidence: number;
  reasoning: string;
  alternatives: string[];
}

export class AICategorizationService {
  private openai: OpenAI;
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  /**
   * Suggest categories for an expense using AI
   */
  async suggestCategories(expenseData: ExpenseData, companyId: string): Promise<CategorySuggestion[]> {
    // Get existing categories for the company
    const existingCategories = await this.prisma.category.findMany({
        where: {
          companyId,
          type: 'expense'
        },
        select: {
          name: true
        }
      });

    try {
      // Get historical expense data for learning
      const historicalExpenses = await this.prisma.expense.findMany({
        where: {
          companyId,
    status: { in: ['Approved'] }
        },
        select: {
          description: true,
          merchant: true,
          category: true,
        },
        take: 100,
        orderBy: {
          createdAt: 'desc'
        }
      });

      // Prepare the prompt for OpenAI
      const prompt = this.buildCategorizationPrompt(expenseData, existingCategories, historicalExpenses);

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `You are an expert expense categorization assistant for businesses.
            Your task is to analyze expense data and suggest the most appropriate categories.
            Consider the merchant, description, amount, and payment method to make intelligent suggestions.
            Provide confidence scores and reasoning for your suggestions.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 500,
        temperature: 0.3
      });

      const result = response.choices[0]?.message?.content;
      if (!result) {
        throw new Error('No response from AI service');
      }

      return this.parseAIResponse(result, existingCategories);
    } catch (error) {
      console.error('AI Categorization Error:', error);
      return this.fallbackCategorization(expenseData, existingCategories);
    }
  }

  /**
   * Learn from user feedback to improve future suggestions
   */
  async learnFromFeedback(
    expenseData: ExpenseData,
    selectedCategory: string,
    companyId: string,
    userId: string
  ): Promise<void> {
    try {
      // Store the learning data for future improvements
      await this.prisma.aICategorizationFeedback.create({
        data: {
          companyId,
          userId,
          expenseDescription: expenseData.description,
          expenseMerchant: expenseData.merchant,
          expenseAmount: expenseData.amount,
          expensePaymentMethod: expenseData.paymentMethod,
          selectedCategory,
          createdAt: new Date()
        }
      });

      // Keep only the last 1000 feedback entries per company to prevent table bloat
      await this.prisma.$executeRaw`
        DELETE FROM "AICategorizationFeedback"
        WHERE "companyId" = ${companyId}
        AND "id" NOT IN (
          SELECT "id" FROM "AICategorizationFeedback"
          WHERE "companyId" = ${companyId}
          ORDER BY "createdAt" DESC
          LIMIT 1000
        )
      `;
    } catch (error) {
      console.error('Error storing AI feedback:', error);
    }
  }

  /**
   * Get categorization analytics for the company
   */
  async getCategorizationAnalytics(companyId: string, timeRange: string = '30d') {
    const dateFilter = this.getDateFilter(timeRange);

    const [totalExpenses, aiSuggestions, feedbackStats] = await Promise.all([
      this.prisma.expense.count({
        where: {
          companyId,
          createdAt: dateFilter
        }
      }),

      this.prisma.aICategorizationLog.count({
        where: {
          companyId,
          createdAt: dateFilter
        }
      }),

        this.prisma.aICategorizationFeedback.groupBy({
        by: ['selectedCategory'],
        where: {
          companyId,
          createdAt: dateFilter
        },
        _count: {
          selectedCategory: true
        },
        orderBy: {
          _count: {
            selectedCategory: 'desc'
          }
        },
        take: 10
      })
    ]);

    const acceptanceRate = totalExpenses > 0 ? (aiSuggestions / totalExpenses) * 100 : 0;

    return {
      totalExpenses,
      aiSuggestionsUsed: aiSuggestions,
      acceptanceRate: Math.round(acceptanceRate * 100) / 100,
      topCategories: feedbackStats.map((stat: any) => ({
        category: stat.selectedCategory,
        count: stat._count.selectedCategory
      }))
    };
  }

  private buildCategorizationPrompt(
    expenseData: ExpenseData,
    existingCategories: any[],
    historicalExpenses: any[]
  ): string {
    const categories = existingCategories.map(cat => `${cat.name}${cat.description ? ` (${cat.description})` : ''}`).join(', ');

    const recentExamples = historicalExpenses.slice(0, 20).map(exp =>
      `${exp.description} -> ${exp.category}${exp.merchant ? ` (${exp.merchant})` : ''}`
    ).join('\n');

    return `
Analyze this expense and suggest the most appropriate category:

EXPENSE DETAILS:
- Description: ${expenseData.description}
- Merchant: ${expenseData.merchant || 'Unknown'}
- Amount: ${expenseData.amount ? `$${expenseData.amount}` : 'Unknown'}
- Payment Method: ${expenseData.paymentMethod || 'Unknown'}
- Date: ${expenseData.date ? expenseData.date.toISOString().split('T')[0] : 'Unknown'}
- Notes: ${expenseData.notes || 'None'}

AVAILABLE CATEGORIES:
${categories}

RECENT SIMILAR EXPENSES:
${recentExamples}

Please respond with a JSON object containing:
1. Primary suggestion with category, confidence score (0-100), and reasoning
2. Up to 2 alternative suggestions
3. Focus on business expense categorization best practices

Response format:
{
  "suggestions": [
    {
      "category": "Category Name",
      "confidence": 85,
      "reasoning": "Explanation of why this category fits"
    },
    {
      "category": "Alternative Category",
      "confidence": 65,
      "reasoning": "Why this could also fit"
    }
  ]
}
`;
  }

  private parseAIResponse(aiResponse: string, existingCategories: any[]): CategorySuggestion[] {
    try {
      const parsed = JSON.parse(aiResponse);

      if (!parsed.suggestions || !Array.isArray(parsed.suggestions)) {
        throw new Error('Invalid AI response format');
      }

      return parsed.suggestions.map((suggestion: any) => ({
        category: suggestion.category,
        confidence: Math.min(100, Math.max(0, suggestion.confidence || 0)),
        reasoning: suggestion.reasoning || 'AI-generated suggestion',
        alternatives: []
      })).slice(0, 3); // Limit to top 3 suggestions

    } catch (error) {
      console.error('Error parsing AI response:', error);
      return this.fallbackCategorization({ description: '', merchant: '' }, existingCategories);
    }
  }

  private fallbackCategorization(expenseData: ExpenseData, existingCategories: any[]): CategorySuggestion[] {
    // Simple keyword-based fallback categorization
    const text = `${expenseData.description} ${expenseData.merchant || ''}`.toLowerCase();

    const keywordMappings = {
      'Travel & Meals': ['restaurant', 'hotel', 'flight', 'taxi', 'uber', 'lyft', 'meal', 'dinner', 'lunch'],
      'Office Supplies': ['office', 'supplies', 'printer', 'paper', 'pens', 'stationery'],
      'Software': ['software', 'license', 'subscription', 'saas', 'cloud', 'aws', 'azure'],
      'Professional Services': ['consultant', 'lawyer', 'accounting', 'audit', 'training'],
      'Marketing': ['advertising', 'marketing', 'social media', 'website', 'seo'],
      'Equipment': ['computer', 'laptop', 'monitor', 'furniture', 'equipment']
    };

    const suggestions: CategorySuggestion[] = [];
    const availableCategories = existingCategories.map(cat => cat.name);

    // Find matching categories
    for (const [category, keywords] of Object.entries(keywordMappings)) {
      if (availableCategories.includes(category)) {
        const matches = keywords.filter(keyword => text.includes(keyword)).length;
        if (matches > 0) {
          suggestions.push({
            category,
            confidence: Math.min(80, matches * 20),
            reasoning: `Contains ${matches} matching keyword${matches > 1 ? 's' : ''}`,
            alternatives: []
          });
        }
      }
    }

    // If no matches found, suggest the most common category
    if (suggestions.length === 0 && availableCategories.length > 0) {
      suggestions.push({
        category: availableCategories[0],
        confidence: 30,
        reasoning: 'Fallback suggestion based on most common category',
        alternatives: availableCategories.slice(1, 3)
      });
    }

    return suggestions.slice(0, 3);
  }

  private getDateFilter(timeRange: string): any {
    const now = new Date();
    const ranges = {
      '7d': new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      '30d': new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
      '90d': new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000),
      '1y': new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
    };

    return {
      gte: ranges[timeRange as keyof typeof ranges] || ranges['30d']
    };
  }

  /**
   * Batch categorize multiple expenses
   */
  async batchCategorize(expenses: ExpenseData[], companyId: string): Promise<CategorySuggestion[][]> {
    const results: CategorySuggestion[][] = [];

    // Process in batches to avoid rate limits
    const batchSize = 5;
    for (let i = 0; i < expenses.length; i += batchSize) {
      const batch = expenses.slice(i, i + batchSize);
      const batchPromises = batch.map(expense => this.suggestCategories(expense, companyId));

      try {
        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults);
      } catch (error) {
        console.error(`Error processing batch ${i / batchSize + 1}:`, error);
        // Add empty suggestions for failed batch
        results.push(...batch.map(() => []));
      }

      // Small delay between batches
      if (i + batchSize < expenses.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return results;
  }
}
