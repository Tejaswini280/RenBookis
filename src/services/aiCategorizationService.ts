import { api } from '../lib/api';

export interface ExpenseData {
  description: string;
  merchant?: string;
  amount?: number;
  date?: string;
  paymentMethod?: string;
  notes?: string;
}

export interface CategorySuggestion {
  category: string;
  confidence: number;
  reasoning: string;
  alternatives?: string[];
}

export interface AICategorizationResponse {
  suggestions: CategorySuggestion[];
  responseTime: number;
  cached?: boolean;
  fallback?: boolean;
}

export interface AIFeedbackData {
  expenseDescription: string;
  expenseMerchant?: string;
  expenseAmount?: number;
  expensePaymentMethod?: string;
  selectedCategory: string;
  expenseId?: string;
}

export interface AIAnalytics {
  totalExpenses: number;
  aiSuggestionsUsed: number;
  acceptanceRate: number;
  topCategories: Array<{
    category: string;
    count: number;
  }>;
}

class AICategorizationFrontendService {
  /**
   * Get AI-powered category suggestions for an expense
   */
  async getCategorySuggestions(
    expenseData: ExpenseData,
    expenseId?: string
  ): Promise<AICategorizationResponse> {
    try {
      const response = await api.post('/ai/categorize', {
        ...expenseData,
        expenseId
      });

      return response.data;
    } catch (error: any) {
      console.warn('AI categorization failed, using fallback:', error);
      throw error;
    }
  }

  /**
   * Get AI suggestions for an existing expense
   */
  async getSuggestionsForExpense(expenseId: string): Promise<AICategorizationResponse> {
    try {
      const response = await api.get(`/ai/suggestions/${expenseId}`);
      return response.data;
    } catch (error: any) {
      console.warn('Failed to get AI suggestions for expense:', error);
      throw error;
    }
  }

  /**
   * Send user feedback on AI categorization
   */
  async sendFeedback(feedbackData: AIFeedbackData): Promise<void> {
    try {
      await api.post('/ai/feedback', feedbackData);
    } catch (error: any) {
      console.warn('Failed to send AI feedback:', error);
      // Don't throw - feedback failure shouldn't break the app
    }
  }

  /**
   * Get AI categorization analytics (admin/manager only)
   */
  async getAnalytics(timeRange: string = '30d'): Promise<AIAnalytics> {
    try {
      const response = await api.get(`/ai/analytics?timeRange=${timeRange}`);
      return response.data;
    } catch (error: any) {
      console.warn('Failed to get AI analytics:', error);
      throw error;
    }
  }

  /**
   * Batch categorize multiple expenses
   */
  async batchCategorize(expenses: ExpenseData[]): Promise<CategorySuggestion[][]> {
    try {
      const response = await api.post('/ai/batch-categorize', { expenses });
      return response.data.suggestions;
    } catch (error: any) {
      console.warn('Batch categorization failed:', error);
      throw error;
    }
  }

  /**
   * Get a fallback suggestion based on simple keyword matching
   */
  getFallbackSuggestion(expenseData: ExpenseData): CategorySuggestion {
    const text = `${expenseData.description} ${expenseData.merchant || ''}`.toLowerCase();

    // Simple keyword-based categorization
    if (text.includes('lunch') || text.includes('dinner') || text.includes('restaurant') || text.includes('meal')) {
      return {
        category: 'Travel & Meals',
        confidence: 75,
        reasoning: 'Contains food/dining related keywords'
      };
    }

    if (text.includes('hotel') || text.includes('flight') || text.includes('taxi') || text.includes('uber') || text.includes('lyft')) {
      return {
        category: 'Travel & Meals',
        confidence: 80,
        reasoning: 'Contains travel-related keywords'
      };
    }

    if (text.includes('software') || text.includes('license') || text.includes('subscription') || text.includes('saas')) {
      return {
        category: 'Software',
        confidence: 85,
        reasoning: 'Contains software/tech related keywords'
      };
    }

    if (text.includes('office') || text.includes('supplies') || text.includes('printer') || text.includes('paper')) {
      return {
        category: 'Office Supplies',
        confidence: 70,
        reasoning: 'Contains office supply related keywords'
      };
    }

    // Default fallback
    return {
      category: 'Other',
      confidence: 30,
      reasoning: 'Default category when no specific match found'
    };
  }
}

export const aiCategorizationService = new AICategorizationFrontendService();
