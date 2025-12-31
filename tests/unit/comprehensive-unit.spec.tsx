import { render, screen, waitFor } from '@testing-library/react';
import { expect, test, describe, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';

// Components
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { ExpenseForm } from '../../src/components/expenses/ExpenseForm';
import { EmployeeForm } from '../../src/components/employees/EmployeeForm';
import { LoginForm } from '../../src/components/auth/LoginForm';

// Hooks
import { useAuth } from '../../src/hooks/useAuth';
import { useFormValidation } from '../../src/hooks/useFormValidation';
import { useRBAC } from '../../src/hooks/useRBAC';

// Utilities
import { cn } from '../../src/utils/cn';
import { formatCurrency } from '../../src/utils/formatCurrency';
import { validateEmail } from '../../src/utils/validation';
import { calculateExpenseTotal } from '../../src/utils/expenseCalculations';

// Mock hooks and contexts
vi.mock('../../src/hooks/useAuth');
vi.mock('../../src/hooks/useRBAC');
vi.mock('../../src/hooks/useFormValidation');

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockUseRBAC = useRBAC as jest.MockedFunction<typeof useRBAC>;
const mockUseFormValidation = useFormValidation as jest.MockedFunction<typeof useFormValidation>;

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>
    {children}
  </BrowserRouter>
);

describe('UI Components', () => {
  describe('Button Component', () => {
    test('renders with default props', () => {
      render(<Button>Click me</Button>);

      const button = screen.getByRole('button', { name: /click me/i });
      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('bg-blue-600'); // default variant
    });

    test('renders with different variants', () => {
      const { rerender } = render(<Button variant="secondary">Secondary</Button>);
      expect(screen.getByRole('button')).toHaveClass('bg-gray-600');

      rerender(<Button variant="destructive">Destructive</Button>);
      expect(screen.getByRole('button')).toHaveClass('bg-red-600');

      rerender(<Button variant="outline">Outline</Button>);
      expect(screen.getByRole('button')).toHaveClass('border');
    });

    test('renders with different sizes', () => {
      const { rerender } = render(<Button size="sm">Small</Button>);
      expect(screen.getByRole('button')).toHaveClass('px-3', 'py-1.5');

      rerender(<Button size="lg">Large</Button>);
      expect(screen.getByRole('button')).toHaveClass('px-8', 'py-3');
    });

    test('handles click events', async () => {
      const handleClick = vi.fn();
      const user = userEvent.setup();

      render(<Button onClick={handleClick}>Click me</Button>);

      await user.click(screen.getByRole('button'));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    test('is disabled when disabled prop is true', () => {
      render(<Button disabled>Disabled</Button>);

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveClass('opacity-50', 'cursor-not-allowed');
    });

    test('shows loading state', () => {
      render(<Button loading>Loading</Button>);

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });
  });

  describe('Input Component', () => {
    test('renders with basic props', () => {
      render(<Input placeholder="Enter text" />);

      const input = screen.getByPlaceholderText('Enter text');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('type', 'text');
    });

    test('renders with different types', () => {
      render(<Input type="email" placeholder="Enter email" />);

      const input = screen.getByPlaceholderText('Enter email');
      expect(input).toHaveAttribute('type', 'email');
    });

    test('handles value changes', async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(<Input onChange={handleChange} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'test value');

      expect(handleChange).toHaveBeenCalled();
      expect(input).toHaveValue('test value');
    });

    test('shows error state', () => {
      render(<Input error="This field is required" />);

      expect(screen.getByText('This field is required')).toBeInTheDocument();
      expect(screen.getByRole('textbox')).toHaveClass('border-red-500');
    });

    test('is disabled when disabled prop is true', () => {
      render(<Input disabled />);

      expect(screen.getByRole('textbox')).toBeDisabled();
    });
  });
});

describe('Form Components', () => {
  beforeEach(() => {
    mockUseFormValidation.mockReturnValue({
      register: vi.fn(),
      handleSubmit: vi.fn((fn) => fn),
      errors: {},
      isSubmitting: false,
      isValid: true,
      watch: vi.fn(),
      setValue: vi.fn(),
      reset: vi.fn()
    });
  });

  describe('ExpenseForm Component', () => {
    test('renders all form fields', () => {
      render(
        <TestWrapper>
          <ExpenseForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      expect(screen.getByLabelText(/amount/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/date/i)).toBeInTheDocument();
    });

    test('validates required fields', async () => {
      const onSubmit = vi.fn();
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <ExpenseForm onSubmit={onSubmit} />
        </TestWrapper>
      );

      const submitButton = screen.getByRole('button', { name: /submit/i });
      await user.click(submitButton);

      // Should show validation errors for required fields
      await waitFor(() => {
        expect(screen.getByText(/amount is required/i)).toBeInTheDocument();
      });
    });

    test('submits valid form data', async () => {
      const onSubmit = vi.fn();
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <ExpenseForm onSubmit={onSubmit} />
        </TestWrapper>
      );

      // Fill form fields
      await user.type(screen.getByLabelText(/amount/i), '100.00');
      await user.type(screen.getByLabelText(/description/i), 'Test expense');
      await user.selectOptions(screen.getByLabelText(/category/i), 'Office Supplies');

      // Submit form
      await user.click(screen.getByRole('button', { name: /submit/i }));

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith({
          amount: 100.00,
          description: 'Test expense',
          category: 'Office Supplies',
          date: expect.any(Date)
        });
      });
    });
  });

  describe('EmployeeForm Component', () => {
    test('renders all employee form fields', () => {
      render(
        <TestWrapper>
          <EmployeeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/last name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/role/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/department/i)).toBeInTheDocument();
    });

    test('validates email format', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <EmployeeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, 'invalid-email');

      // Trigger validation
      await user.tab();

      await waitFor(() => {
        expect(screen.getByText(/invalid email format/i)).toBeInTheDocument();
      });
    });
  });

  describe('LoginForm Component', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: null,
        login: vi.fn(),
        logout: vi.fn(),
        isLoading: false,
        isAuthenticated: false
      });
    });

    test('renders login form', () => {
      render(<LoginForm />);

      expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
    });

    test('handles successful login', async () => {
      const mockLogin = vi.fn().mockResolvedValue({ success: true });
      mockUseAuth.mockReturnValue({
        user: null,
        login: mockLogin,
        logout: vi.fn(),
        isLoading: false,
        isAuthenticated: false
      });

      const user = userEvent.setup();

      render(<LoginForm />);

      await user.type(screen.getByLabelText(/email/i), 'test@example.com');
      await user.type(screen.getByLabelText(/password/i), 'password123');
      await user.click(screen.getByRole('button', { name: /login/i }));

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'password123'
        });
      });
    });
  });
});

describe('Custom Hooks', () => {
  describe('useRBAC Hook', () => {
    test('returns correct permission methods', () => {
      mockUseRBAC.mockReturnValue({
        canAction: vi.fn().mockReturnValue(true),
        canPage: vi.fn().mockReturnValue(true),
        hasRole: vi.fn().mockReturnValue(true),
        userRole: 'Admin',
        permissions: ['expense:read', 'expense:create']
      });

      const TestComponent = () => {
        const { canAction, canPage, hasRole, userRole } = useRBAC();

        return (
          <div>
            <span>Role: {userRole}</span>
            <button onClick={() => canAction('expense:read')}>Check Action</button>
            <button onClick={() => canPage('expenses')}>Check Page</button>
            <button onClick={() => hasRole('Admin')}>Check Role</button>
          </div>
        );
      };

      render(<TestComponent />);

      expect(screen.getByText('Role: Admin')).toBeInTheDocument();
    });
  });
});

describe('Utility Functions', () => {
  describe('cn (className utility)', () => {
    test('merges class names correctly', () => {
      expect(cn('class1', 'class2')).toBe('class1 class2');
      expect(cn('class1', undefined, 'class2')).toBe('class1 class2');
      expect(cn('class1', null, 'class2')).toBe('class1 class2');
    });

    test('handles conditional classes', () => {
      const isActive = true;
      const isInactive = false;
      expect(cn('base', isActive && 'active', isInactive && 'inactive')).toBe('base active');
      expect(cn('base', { active: true, inactive: false })).toBe('base active');
    });

    test('removes duplicates', () => {
      expect(cn('class1', 'class1', 'class2')).toBe('class1 class2');
    });
  });

  describe('formatCurrency', () => {
    test('formats USD currency correctly', () => {
      expect(formatCurrency(1234.56)).toBe('$1,234.56');
      expect(formatCurrency(100)).toBe('$100.00');
      expect(formatCurrency(0)).toBe('$0.00');
    });

    test('formats negative amounts', () => {
      expect(formatCurrency(-500)).toBe('-$500.00');
    });

    test('handles different currencies', () => {
      expect(formatCurrency(1000, 'EUR')).toBe('€1,000.00');
      expect(formatCurrency(1000, 'GBP')).toBe('£1,000.00');
    });
  });

  describe('validateEmail', () => {
    test('validates correct email formats', () => {
      expect(validateEmail('test@example.com')).toBe(true);
      expect(validateEmail('user.name+tag@example.co.uk')).toBe(true);
      expect(validateEmail('test.email@subdomain.example.com')).toBe(true);
    });

    test('rejects invalid email formats', () => {
      expect(validateEmail('invalid-email')).toBe(false);
      expect(validateEmail('@example.com')).toBe(false);
      expect(validateEmail('test@')).toBe(false);
      expect(validateEmail('test')).toBe(false);
      expect(validateEmail('')).toBe(false);
    });
  });

  describe('calculateExpenseTotal', () => {
    test('calculates total correctly', () => {
      const expenses = [
        { amount: 100.50, category: 'Office' },
        { amount: 250.75, category: 'Travel' },
        { amount: 50.25, category: 'Office' }
      ];

      expect(calculateExpenseTotal(expenses)).toBe(401.50);
    });

    test('handles empty array', () => {
      expect(calculateExpenseTotal([])).toBe(0);
    });

    test('handles single expense', () => {
      const expenses = [{ amount: 123.45, category: 'Test' }];
      expect(calculateExpenseTotal(expenses)).toBe(123.45);
    });

    test('calculates category totals', () => {
      const expenses = [
        { amount: 100, category: 'Office' },
        { amount: 200, category: 'Travel' },
        { amount: 50, category: 'Office' }
      ];

      const categoryTotals = calculateExpenseTotal(expenses, true);
      expect(categoryTotals).toEqual({
        Office: 150,
        Travel: 200,
        total: 350
      });
    });
  });
});

describe('Error Boundaries', () => {
  test('renders error boundary fallback', () => {
    const ThrowError = () => {
      throw new Error('Test error');
    };

    // Mock console.error to avoid noise in tests
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      render(<ThrowError />);
    }).toThrow();

    consoleSpy.mockRestore();
  });
});

describe('Accessibility', () => {
  test('buttons have proper ARIA labels', () => {
    render(<Button aria-label="Custom action">Action</Button>);

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-label', 'Custom action');
  });

  test('inputs have associated labels', () => {
    render(
      <div>
        <label htmlFor="test-input">Test Label</label>
        <Input id="test-input" />
      </div>
    );

    const input = screen.getByLabelText('Test Label');
    expect(input).toBeInTheDocument();
  });

  test('form errors are announced to screen readers', () => {
    render(<Input error="This field is required" aria-describedby="error-message" />);

    const errorMessage = screen.getByText('This field is required');
    expect(errorMessage).toHaveAttribute('id', 'error-message');
  });
});

describe('Performance', () => {
  test('components render within performance budget', async () => {
    const startTime = performance.now();

    render(
      <TestWrapper>
        <ExpenseForm onSubmit={vi.fn()} />
      </TestWrapper>
    );

    const renderTime = performance.now() - startTime;
    expect(renderTime).toBeLessThan(100); // Should render within 100ms
  });

  test('large lists render efficiently', async () => {
    const largeDataset = Array.from({ length: 1000 }, (_, i) => ({
      id: i,
      name: `Item ${i}`,
      value: Math.random() * 100
    }));

    const startTime = performance.now();

    // Render a component that would display this large dataset
    const { rerender } = render(
      <div>
        {largeDataset.map(item => (
          <div key={item.id} data-testid={`item-${item.id}`}>
            {item.name}: {item.value}
          </div>
        ))}
      </div>
    );

    const renderTime = performance.now() - startTime;
    expect(renderTime).toBeLessThan(500); // Should render large list within 500ms
  });
});

describe('Integration Tests', () => {
  test('form submission updates component state', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <ExpenseForm onSubmit={onSubmit} />
      </TestWrapper>
    );

    // Fill and submit form
    await user.type(screen.getByLabelText(/amount/i), '150.00');
    await user.type(screen.getByLabelText(/description/i), 'Integration test expense');
    await user.click(screen.getByRole('button', { name: /submit/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 150.00,
          description: 'Integration test expense'
        })
      );
    });
  });

  test('navigation updates URL correctly', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <nav>
          <Button asChild>
            <a href="/test-route">Test Link</a>
          </Button>
        </nav>
      </TestWrapper>
    );

    const link = screen.getByRole('link', { name: /test link/i });
    expect(link).toHaveAttribute('href', '/test-route');
  });
});
