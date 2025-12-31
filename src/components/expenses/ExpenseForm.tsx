import React, { useEffect, useState } from 'react';
import { useForm, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar, Upload, DollarSign, Plus, Pencil, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { useExpenses } from '../../hooks/useExpenses';
import { useAuth } from '../../hooks/useAuth';
import { useFormValidation } from '../../hooks/useFormValidation';
import { useAICategorization } from '../../hooks/useAICategorization';
import type { Expense } from '../../types';
import { recordAuditEvent } from '../../utils/audit';
import { api } from '../../lib/api';
import { config } from '../../lib/config';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { LoadingOverlay, LoadingSpinner } from '../ui/LoadingStates';
import { expenseSchema } from '../../utils/validationSchemas';

type ExpenseFormData = z.infer<typeof expenseSchema>;

interface ExpenseFormProps {
  isOpen: boolean;
  onClose: () => void;
  expense?: Expense;
}

// OCR Data Types
interface OcrResult {
  amount?: number;
  date?: string;
  merchant?: string;
  category?: string;
  items?: Array<{ description: string; amount: number }>;
  confidence: Record<string, number>;
}

interface OcrConfidence {
  amount: number;
  date: number;
  merchant: number;
  category: number;
}

export const ExpenseForm: React.FC<ExpenseFormProps> = ({
  isOpen,
  onClose,
  expense
}) => {
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  const [ocrConfidence, setOcrConfidence] = useState<OcrConfidence | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showDeleteCategoryDialog, setShowDeleteCategoryDialog] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);
  const { categories, isSubmitting: isSubmittingExpenses, isUpdating, addExpense, updateExpense, addCategory, updateCategory, deleteCategory } = useExpenses();
  const { user } = useAuth();

  // AI categorization hook
  const {
    suggestions: aiSuggestions,
    isLoading: aiLoading,
    getSuggestions,
    sendFeedback,
    clearSuggestions,
    isAISupported
  } = useAICategorization();

  // Enhanced form validation with real-time feedback
  const { fieldStates, validateField, resetFieldState } = useFormValidation({
    debounceMs: 200,
    enableRealTimeValidation: true
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting: formIsSubmitting, isDirty },
    setValue,
    reset,
    watch,
    getValues,
  } = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseSchema) as unknown as Resolver<ExpenseFormData>,
    mode: 'onChange',
    defaultValues: expense ? {
      amount: expense.amount,
      currency: expense.currency || 'USD' as any,
      fxRate: expense.fxRate || 1,
      category: expense.category,
      description: expense.description,
      date: expense.date,
      merchant: expense.merchant || '',
      paymentMethod: expense.paymentMethod || 'Personal - Reimbursement',
      notes: expense.notes || '',
    } : {
      amount: 0,
      category: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'Personal - Reimbursement',
      currency: 'USD',
      fxRate: 1,
    }
  });

  // Combined loading state for form submission
  const isLoading = formIsSubmitting || isSubmittingExpenses;

  // Auto-fetch FX rate when currency changes (to base currency assumed USD)
  const currency = watch('currency');
  useEffect(() => {
    const fetchFx = async () => {
      try {
        if (!currency || currency === 'USD') { setValue('fxRate', 1 as any); return; }
        const data = await api.get(`/currency/rates?base=${encodeURIComponent(String(currency))}&to=USD`);
        if (data && typeof data.rate === 'number' && data.rate > 0) {
          setValue('fxRate', Number(data.rate) as any, { shouldDirty: true, shouldValidate: true });
        }
      } catch {}
    };
    fetchFx();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currency]);

  // Reinitialize when switching records
  useEffect(() => {
    if (expense) {
      reset({
        amount: expense.amount,
        currency: expense.currency || 'USD' as any,
        fxRate: expense.fxRate || 1,
        category: expense.category,
        description: expense.description,
        date: expense.date,
        merchant: expense.merchant || '',
        paymentMethod: expense.paymentMethod || 'Personal - Reimbursement',
        notes: expense.notes || '',
      });
    }
  }, [expense, reset]);

  // Reset validation states when form is reset
  useEffect(() => {
    if (!isDirty) {
      Object.keys(fieldStates).forEach(fieldName => {
        resetFieldState(fieldName);
      });
    }
  }, [isDirty, fieldStates, resetFieldState]);

  const draftKey = user ? `renbooks:draft:expense:${user.id}` : 'renbooks:draft:expense';

  useEffect(() => {
    if (!expense) {
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw) {
          const draft = JSON.parse(raw);
          reset({
            amount: draft.amount ?? 0,
            currency: draft.currency ?? 'USD' as any,
            fxRate: draft.fxRate ?? 1,
            category: draft.category ?? '',
            description: draft.description ?? '',
            date: draft.date ?? new Date().toISOString().split('T')[0],
            merchant: draft.merchant ?? '',
            paymentMethod: draft.paymentMethod ?? 'Personal - Reimbursement',
            notes: draft.notes ?? '',
          });
        }
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expense, draftKey]);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleSaveLocalDraft = () => {
    const values = getValues();
    try {
      localStorage.setItem(draftKey, JSON.stringify({ ...values, lastEditedAt: new Date().toISOString() }));
      alert('Draft saved locally. This draft will prefill when you reopen the form.');
    } catch {}
  };

  const handleAttemptClose = () => {
    if (isDirty) {
      setShowConfirmDialog(true);
      return;
    }
    onClose();
  };

  const handleConfirmDiscard = () => {
    setShowConfirmDialog(false);
    onClose();
  };

  const handleReceiptUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Enhanced file validation
    const allowed = ['image/png','image/jpeg','image/jpg','application/pdf'];
    if (!allowed.includes(file.type.toLowerCase())) {
      alert('Invalid file type. Please upload PNG, JPG, or PDF.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('File too large. Max size is 10MB.');
      return;
    }

    setReceiptFile(file);
    setIsProcessingOCR(true);
    setOcrResult(null);
    setOcrConfidence(null);

    try {
      // Upload file first via API client (cookies + CSRF handled)
      const uploaded = await api.upload('/files/upload', file);
      setValue('receiptUrl' as any, uploaded.url);

      // Enhanced OCR processing with confidence scores (cookies included by api client)
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`${config.apiBaseUrl}/ocr/extract`, { method: 'POST', body: form, credentials: 'include' as any });

      if (res.ok) {
        const data = await res.json();

        // Store OCR result with confidence scores
        const ocrResult: OcrResult = {
          amount: data.amount,
          date: data.date,
          merchant: data.merchant,
          category: data.category,
          items: data.items,
          confidence: data.confidence || {}
        };

        setOcrResult(ocrResult);

        // Set confidence scores for UI display
        if (data.confidence) {
          setOcrConfidence({
            amount: data.confidence.amount || 0,
            date: data.confidence.date || 0,
            merchant: data.confidence.merchant || 0,
            category: data.confidence.category || 0
          });
        }

        // Auto-fill form fields with OCR data (only if empty)
        if (data.merchant && !watch('merchant')) setValue('merchant', data.merchant);
        if (data.amount && !watch('amount')) setValue('amount', Number(data.amount));
        if (data.date && !watch('date')) setValue('date', data.date);
        if (data.category && !watch('category')) setValue('category', data.category);
        if (!watch('description')) {
          setValue('description', data.merchant ? `${data.merchant} receipt` : 'Receipt');
        }

        // Record OCR usage for analytics
        recordAuditEvent({
          action: 'ocr_processed',
          fileType: file.type,
          fileSize: file.size,
          confidence: data.confidence,
          success: true
        }) as any;
        ;

      } else {
        throw new Error('OCR processing failed');
      }

    } catch (e) {
      console.error('OCR processing error:', e);

      // Enhanced fallback with better defaults
      const fallbackData = {
        merchant: 'Unknown Merchant',
        amount: 0,
        date: new Date().toISOString().split('T')[0],
        category: 'Office Supplies',
        description: 'Receipt (OCR processing failed)'
      };

      setOcrResult({
        ...fallbackData,
        confidence: { amount: 0, date: 0, merchant: 0, category: 0 }
      });

      setOcrConfidence({
        amount: 0,
        date: 0,
        merchant: 0,
        category: 0
      });

      // Only set fallback values if fields are empty
      if (!watch('merchant')) setValue('merchant', fallbackData.merchant);
      if (!watch('amount')) setValue('amount', fallbackData.amount);
      if (!watch('date')) setValue('date', fallbackData.date);
      if (!watch('category')) setValue('category', fallbackData.category);
      if (!watch('description')) setValue('description', fallbackData.description);

      // Record OCR failure for analytics
      recordAuditEvent({
        action: 'ocr_failed',
        fileType: file.type,
        fileSize: file.size,
        error: e instanceof Error ? e.message : 'Unknown error'
      });

    } finally {
      setIsProcessingOCR(false);
    }
  };

  const onSubmit: SubmitHandler<ExpenseFormData> = async (data) => {
    if (!user) return;

    const expenseData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'> = {
      ...data,
      employeeId: user.id,
      employeeName: user.name,
      status: expense?.status || 'Draft',
      receiptUrl: receiptFile ? URL.createObjectURL(receiptFile) : expense?.receiptUrl,
      // Include OCR data for analytics and auditing
      ocrData: ocrResult ? {
        amount: ocrResult.amount,
        date: ocrResult.date,
        merchant: ocrResult.merchant,
        category: ocrResult.category,
        confidence: ocrResult.confidence
      } : undefined,
      ocrConfidence: ocrConfidence ? {
        amount: ocrConfidence.amount,
        date: ocrConfidence.date,
        merchant: ocrConfidence.merchant,
        category: ocrConfidence.category
      } : undefined,
    };

    try {
      if (expense) {
        const rawUpdates: Partial<Expense> = {
          amount: data.amount,
          currency: data.currency as any,
          fxRate: data.fxRate,
          category: data.category,
          description: data.description,
          date: data.date,
          merchant: data.merchant,
          paymentMethod: data.paymentMethod as any,
          notes: data.notes,
          receiptUrl: receiptFile ? URL.createObjectURL(receiptFile) : undefined,
        } as any;
        // Remove empty strings and undefined fields to match expected update shape in tests
        const updates = Object.fromEntries(
          Object.entries(rawUpdates).filter(([_, v]) => v !== undefined && v !== '')
        ) as Partial<Expense>;
        await updateExpense(expense.id, updates);
        recordAuditEvent({
          actorId: user.id,
          actorName: user.name,
          action: 'expense:updated',
          entityType: 'expense',
          entityId: expense.id,
        details: { amount: data.amount, category: data.category }
      });
    } else {
      await addExpense(expenseData);
      recordAuditEvent({
        actorId: user.id,
        actorName: user.name,
        action: 'expense:created',
        entityType: 'expense',
        details: { amount: data.amount, category: data.category }
      });
    }

    reset();
    setReceiptFile(null);
    // clear local draft after successful save
    try { localStorage.removeItem(draftKey); } catch {}
    onClose();
    } catch (error) {
      // Error handling is done in the hook via toast notifications
      console.error('Form submission failed:', error);
    }
  };
  const onSubmitPending: SubmitHandler<ExpenseFormData> = (data) => {
    if (!user) return;
    const expenseData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'> = {
      ...data,
      employeeId: user.id,
      employeeName: user.name,
      status: 'Pending' as const,
      receiptUrl: receiptFile ? URL.createObjectURL(receiptFile) : undefined,
    };
    addExpense(expenseData);
    recordAuditEvent({
      actorId: user.id,
      actorName: user.name,
      action: 'expense:submitted',
      entityType: 'expense',
      details: { amount: data.amount, category: data.category }
    });
    reset();
    setReceiptFile(null);
    try { localStorage.removeItem(draftKey); } catch {}
    onClose();
  };

  const categoryOptions = categories.map(cat => ({
    value: cat.name,
    label: cat.name
  }));

  // Category management local UI state
  const [isCatModalOpen, setCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catIdEditing, setCatIdEditing] = useState<string | null>(null);

  const openAddCategory = () => { setCatIdEditing(null); setCatName(''); setCatModalOpen(true); };
  const openEditCategory = (id: string) => {
    const existing = categories.find(c => c.id === id);
    if (!existing) return;
    setCatIdEditing(id);
    setCatName(existing.name);
    setCatModalOpen(true);
  };
  const saveCategory = async () => {
    if (!catName.trim()) return;
    if (catIdEditing) {
      await updateCategory(catIdEditing, { name: catName.trim() });
    } else {
      await addCategory({ name: catName.trim() });
    }
    setCatModalOpen(false);
  };
  const handleDeleteCategory = (id: string) => {
    setCategoryToDelete(id);
    setShowDeleteCategoryDialog(true);
  };

  const handleConfirmDeleteCategory = async () => {
    if (categoryToDelete) {
      await deleteCategory(categoryToDelete);
      setCategoryToDelete(null);
    }
    setShowDeleteCategoryDialog(false);
  };

  const paymentMethodOptions = [
    { value: 'Personal - Reimbursement', label: 'Personal - Reimbursement' },
    { value: 'Corporate Card', label: 'Corporate Card' },
    { value: 'Bank Transfer', label: 'Bank Transfer' },
    { value: 'Cash', label: 'Cash' },
  ];

  // AI Categorization handler
  const handleGetAISuggestions = async () => {
    const formData = getValues();
    await getSuggestions({
      description: formData.description,
      merchant: formData.merchant,
      amount: formData.amount,
      date: formData.date,
      paymentMethod: formData.paymentMethod,
      notes: formData.notes
    }, expense?.id);
  };

  // Handle AI suggestion selection
  const handleSelectAISuggestion = async (suggestion: any) => {
    setValue('category', suggestion.category);
    clearSuggestions();

    // Send feedback for learning
    if (isAISupported) {
      await sendFeedback({
        expenseDescription: getValues('description'),
        expenseMerchant: getValues('merchant'),
        expenseAmount: getValues('amount'),
        expensePaymentMethod: getValues('paymentMethod'),
        selectedCategory: suggestion.category,
        expenseId: expense?.id
      });
    }
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleAttemptClose} 
      title={expense ? 'Edit Expense' : 'Add New Expense'}
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
        {/* Receipt Upload */}
        <div className="border-2 border-dashed border-gray-300 dark:border-slate-600 rounded-lg p-6 text-center hover:border-gray-400 dark:hover:border-slate-500 transition-colors">
          <Upload className="mx-auto h-12 w-12 text-gray-400" />
          <div className="mt-4">
            <label htmlFor="receipt" className="cursor-pointer">
              <span className="mt-2 block text-sm font-medium text-gray-900 dark:text-gray-100">
                Upload Receipt (OCR Enabled)
              </span>
              <input
                id="receipt"
                type="file"
                accept="image/*,application/pdf"
                onChange={handleReceiptUpload}
                className="hidden"
              />
            </label>
            <p className="text-sm text-gray-500 dark:text-gray-400">PNG, JPG, PDF up to 10MB</p>
          </div>
          {receiptFile && (
            <div className="mt-4 text-sm text-green-600 dark:text-green-400">
              ✓ {receiptFile.name} uploaded
            </div>
          )}
          {isProcessingOCR && (
            <div className="mt-4 text-sm text-blue-600 dark:text-blue-400">
              🔍 Processing receipt with OCR...
            </div>
          )}
        </div>

        {/* OCR Confidence Display */}
        {ocrResult && ocrConfidence && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100">
                AI Extracted Data
              </h4>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {ocrConfidence.amount > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-600 dark:text-gray-400">Amount:</span>
                  <div className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${
                      ocrConfidence.amount >= 0.8 ? 'bg-green-500' :
                      ocrConfidence.amount >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}></div>
                    <span className="text-xs font-medium">
                      {Math.round(ocrConfidence.amount * 100)}%
                    </span>
                  </div>
                </div>
              )}

              {ocrConfidence.date > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-600 dark:text-gray-400">Date:</span>
                  <div className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${
                      ocrConfidence.date >= 0.8 ? 'bg-green-500' :
                      ocrConfidence.date >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}></div>
                    <span className="text-xs font-medium">
                      {Math.round(ocrConfidence.date * 100)}%
                    </span>
                  </div>
                </div>
              )}

              {ocrConfidence.merchant > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-600 dark:text-gray-400">Merchant:</span>
                  <div className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${
                      ocrConfidence.merchant >= 0.8 ? 'bg-green-500' :
                      ocrConfidence.merchant >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}></div>
                    <span className="text-xs font-medium">
                      {Math.round(ocrConfidence.merchant * 100)}%
                    </span>
                  </div>
                </div>
              )}

              {ocrConfidence.category > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-600 dark:text-gray-400">Category:</span>
                  <div className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${
                      ocrConfidence.category >= 0.8 ? 'bg-green-500' :
                      ocrConfidence.category >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}></div>
                    <span className="text-xs font-medium">
                      {Math.round(ocrConfidence.category * 100)}%
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              💡 AI extracted data has been auto-filled. Review and edit as needed.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Amount */}
          <Input
            label="Amount"
            type="number"
            step="0.01"
            icon={<DollarSign />}
            min={0.01}
            required
            {...register('amount', {
              valueAsNumber: true,
              onChange: (e) => validateField('amount', e.target.value, expenseSchema.shape.amount)
            })}
            error={errors.amount?.message}
            validationState={fieldStates.amount || 'default'}
          />

          {/* Currency */}
          <Select
            label="Currency"
            options={[
              { value: 'USD', label: 'USD' },
              { value: 'EUR', label: 'EUR' },
              { value: 'GBP', label: 'GBP' },
              { value: 'INR', label: 'INR' },
            ]}
            required
            {...register('currency', {
              onChange: (e) => validateField('currency', e.target.value, expenseSchema.shape.currency)
            })}
            error={errors.currency?.message}
            validationState={fieldStates.currency || 'default'}
          />

          {/* FX Rate */}
          <Input
            label="FX Rate (to base)"
            type="number"
            step="0.000001"
            {...register('fxRate', {
              valueAsNumber: true,
              onChange: (e) => validateField('fxRate', e.target.value, expenseSchema.shape.fxRate)
            })}
            validationState={fieldStates.fxRate || 'default'}
          />

          {/* Category */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="expense-category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Category *
              </label>
              {isAISupported && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleGetAISuggestions}
                  disabled={aiLoading || !getValues('description')}
                  title="Get AI category suggestions"
                >
                  {aiLoading ? (
                    <LoadingSpinner size="sm" className="mr-1" />
                  ) : (
                    <span className="mr-1">🤖</span>
                  )}
                  AI Suggest
                </Button>
              )}
            </div>
            <Select
              id="expense-category"
              options={[{ value: '', label: 'Select category' }, ...categoryOptions]}
              required
              {...register('category', {
                onChange: (e) => validateField('category', e.target.value, expenseSchema.shape.category)
              })}
              error={errors.category?.message}
              validationState={fieldStates.category || 'default'}
            />

            {/* AI Suggestions */}
            {aiSuggestions.length > 0 && (
              <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-blue-600 dark:text-blue-400">🤖</span>
                  <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    AI Suggestions
                  </span>
                </div>
                <div className="space-y-2">
                  {aiSuggestions.map((suggestion, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-white dark:bg-slate-800 rounded border border-blue-100 dark:border-blue-800">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900 dark:text-gray-100">
                            {suggestion.category}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            suggestion.confidence >= 80 ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                            suggestion.confidence >= 60 ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                            'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}>
                            {suggestion.confidence}% confidence
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          {suggestion.reasoning}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        onClick={() => handleSelectAISuggestion(suggestion)}
                        className="ml-3"
                      >
                        Use This
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  💡 AI learns from your selections to improve future suggestions
                </div>
              </div>
            )}

            <div className="flex items-center mt-2 space-x-2">
              <Button type="button" size="sm" variant="secondary" onClick={openAddCategory} title="Add Category">
                <Plus className="h-4 w-4" />
              </Button>
              {categories.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const current = categories.find(c => c.name === (getValues('category') || ''));
                    if (current) openEditCategory(current.id);
                  }}
                  title="Edit Category"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              )}
              {categories.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    const current = categories.find(c => c.name === (getValues('category') || ''));
                    if (current) handleDeleteCategory(current.id);
                  }}
                  title="Delete Category"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          {/* Date */}
          <Input
            label="Date"
            type="date"
            icon={<Calendar />}
            required
            {...register('date', {
              onChange: (e) => validateField('date', e.target.value, expenseSchema.shape.date)
            })}
            error={errors.date?.message}
            validationState={fieldStates.date || 'default'}
          />

          {/* Payment Method */}
          <Select
            label="Payment Method"
            options={paymentMethodOptions}
            required
            {...register('paymentMethod', {
              onChange: (e) => validateField('paymentMethod', e.target.value, expenseSchema.shape.paymentMethod)
            })}
            error={errors.paymentMethod?.message}
            validationState={fieldStates.paymentMethod || 'default'}
          />
        </div>

        {/* Description */}
        <Input
          label="Description"
          placeholder="Brief description of the expense"
          required
          {...register('description', {
            onChange: (e) => validateField('description', e.target.value, expenseSchema.shape.description)
          })}
          error={errors.description?.message}
          validationState={fieldStates.description || 'default'}
        />

        {/* Merchant */}
        <Input
          label="Merchant (Optional)"
          placeholder="Where was this purchased?"
          {...register('merchant', {
            onChange: (e) => validateField('merchant', e.target.value, expenseSchema.shape.merchant)
          })}
          error={errors.merchant?.message}
          validationState={fieldStates.merchant || 'default'}
        />

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
            Notes (Optional)
          </label>
          <textarea
            rows={3}
            className="block w-full rounded-lg border border-gray-300 dark:border-slate-700 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
            placeholder="Additional details about this expense..."
            {...register('notes')}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-4 pt-4">
          <Button type="button" variant="secondary" onClick={handleAttemptClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <LoadingSpinner size="sm" className="mr-2" />}
            {expense ? 'Update Expense' : 'Save as Draft'}
          </Button>
          {!expense && (
            <Button
              type="button"
              onClick={() => handleSubmit(onSubmitPending)()}
              disabled={isLoading}
            >
              Submit for Approval
            </Button>
          )}
        </div>
      </form>

      {/* Category Modal */}
      <Modal isOpen={isCatModalOpen} onClose={() => setCatModalOpen(false)} title={catIdEditing ? 'Edit Category' : 'Add Category'}>
        <div className="space-y-4">
          <Input label="Category Name" value={catName} onChange={(e) => setCatName(e.target.value)} required />
          <div className="flex justify-end space-x-3">
            <Button variant="secondary" onClick={() => setCatModalOpen(false)}>Cancel</Button>
            <Button onClick={saveCategory}>Save</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={showConfirmDialog}
        title="Discard Changes"
        description="You have unsaved changes. Are you sure you want to discard them?"
        confirmText="Discard"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowConfirmDialog(false)}
      />

      <ConfirmDialog
        open={showDeleteCategoryDialog}
        title="Delete Category"
        description="Are you sure you want to delete this category? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDeleteCategory}
        onCancel={() => setShowDeleteCategoryDialog(false)}
      />
    </Modal>
  );
};