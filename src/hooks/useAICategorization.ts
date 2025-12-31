import { useState, useCallback } from 'react';
import { aiCategorizationService, ExpenseData, CategorySuggestion, AIFeedbackData } from '../services/aiCategorizationService';
import { useToast } from './use-toast';

export interface UseAICategorizationReturn {
  suggestions: CategorySuggestion[];
  isLoading: boolean;
  error: string | null;
  getSuggestions: (expenseData: ExpenseData, expenseId?: string) => Promise<void>;
  getSuggestionsForExpense: (expenseId: string) => Promise<void>;
  sendFeedback: (feedbackData: AIFeedbackData) => Promise<void>;
  clearSuggestions: () => void;
  isAISupported: boolean;
}

export const useAICategorization = (): UseAICategorizationReturn => {
  const [suggestions, setSuggestions] = useState<CategorySuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { addToast } = useToast() as any;

  // Check if AI features are supported (OpenAI API key configured)
  const isAISupported = Boolean(import.meta.env.VITE_OPENAI_API_KEY);

  const getSuggestions = useCallback(async (expenseData: ExpenseData, expenseId?: string) => {
    if (!isAISupported) {
      // Use fallback categorization
      const fallbackSuggestion = aiCategorizationService.getFallbackSuggestion(expenseData);
      setSuggestions([fallbackSuggestion]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await aiCategorizationService.getCategorySuggestions(expenseData, expenseId);
      setSuggestions(response.suggestions);

      if (response.fallback) {
        addToast({
          type: 'info',
          title: 'AI Unavailable',
          description: 'Using intelligent fallback suggestions'
        });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to get AI suggestions');
      addToast({
        type: 'error',
        title: 'AI Categorization Failed',
        description: 'Unable to get category suggestions'
      });

      // Use fallback categorization on error
      const fallbackSuggestion = aiCategorizationService.getFallbackSuggestion(expenseData);
      setSuggestions([fallbackSuggestion]);
    } finally {
      setIsLoading(false);
    }
  }, [isAISupported, addToast]);

  const getSuggestionsForExpense = useCallback(async (expenseId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await aiCategorizationService.getSuggestionsForExpense(expenseId);
      setSuggestions(response.suggestions);

      if (response.cached) {
        addToast({
          type: 'info',
          title: 'Cached Suggestions',
          description: 'Using previously generated AI suggestions'
        });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to get AI suggestions');
      addToast({
        type: 'error',
        title: 'AI Suggestions Failed',
        description: 'Unable to get AI suggestions for this expense'
      });
    } finally {
      setIsLoading(false);
    }
  }, [addToast]);

  const sendFeedback = useCallback(async (feedbackData: AIFeedbackData) => {
    try {
      await aiCategorizationService.sendFeedback(feedbackData);
      // Optionally show success feedback
    } catch (err: any) {
      console.warn('Failed to send AI feedback:', err);
      // Don't show error to user as feedback failure shouldn't interrupt workflow
    }
  }, []);

  const clearSuggestions = useCallback(() => {
    setSuggestions([]);
    setError(null);
  }, []);

  return {
    suggestions,
    isLoading,
    error,
    getSuggestions,
    getSuggestionsForExpense,
    sendFeedback,
    clearSuggestions,
    isAISupported
  };
};

// Hook for batch categorization
export const useAIBatchCategorization = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { addToast } = useToast() as any;

  const batchCategorize = useCallback(async (expenses: ExpenseData[]) => {
    setIsLoading(true);
    setError(null);

    try {
      const suggestions = await aiCategorizationService.batchCategorize(expenses);
      return suggestions;
    } catch (err: any) {
      setError(err.message || 'Failed to batch categorize expenses');
      addToast({
        type: 'error',
        title: 'Batch Categorization Failed',
        description: 'Unable to categorize multiple expenses'
      });
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [addToast]);

  return {
    batchCategorize,
    isLoading,
    error
  };
};

// Hook for AI analytics
export const useAIAnalytics = () => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { addToast } = useToast() as any;

  const getAnalytics = useCallback(async (timeRange: string = '30d') => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await aiCategorizationService.getAnalytics(timeRange);
      setAnalytics(data);
      return data;
    } catch (err: any) {
      setError(err.message || 'Failed to get AI analytics');
      addToast({
        type: 'error',
        title: 'Analytics Failed',
        description: 'Unable to load AI categorization analytics'
      });
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [addToast]);

  return {
    analytics,
    isLoading,
    error,
    getAnalytics
  };
};
