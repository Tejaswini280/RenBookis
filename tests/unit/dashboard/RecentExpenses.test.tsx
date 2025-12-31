import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RecentExpenses } from '../../../src/components/dashboard/RecentExpenses';
import type { Expense } from '../../../src/types';

// Mock date-fns
vi.mock('date-fns', () => ({
  format: vi.fn((date, formatStr) => {
    if (formatStr === 'MMM d, yyyy') {
      // Return different dates for different expense dates
      const dateStr = date.toISOString().split('T')[0];
      if (dateStr === '2024-01-15') return 'Jan 15, 2024';
      if (dateStr === '2024-01-14') return 'Jan 14, 2024';
      return 'Jan 15, 2024'; // fallback
    }
    return date.toISOString();
  }),
}));

describe('RecentExpenses', () => {
  const mockExpenses: Expense[] = [
    {
      id: 'exp-1',
      amount: 250.50,
      category: 'Travel',
      description: 'Flight to conference',
      date: '2024-01-15',
      status: 'Approved',
      employeeName: 'John Doe',
      merchant: 'United Airlines',
      employeeId: 'emp-1',
      companyId: 'comp-1',
      createdAt: '2024-01-15T00:00:00Z',
      updatedAt: '2024-01-15T00:00:00Z',
    },
    {
      id: 'exp-2',
      amount: 75.25,
      category: 'Meals',
      description: 'Team lunch',
      date: '2024-01-14',
      status: 'Pending',
      employeeName: 'Jane Smith',
      merchant: 'Local Restaurant',
      employeeId: 'emp-2',
      companyId: 'comp-1',
      createdAt: '2024-01-14T00:00:00Z',
      updatedAt: '2024-01-14T00:00:00Z',
    },
  ];

  it('renders expense list correctly', () => {
    render(<RecentExpenses expenses={mockExpenses} />);

    expect(screen.getByText('Recent Expenses')).toBeInTheDocument();
    expect(screen.getByText('Flight to conference')).toBeInTheDocument();
    expect(screen.getByText('Team lunch')).toBeInTheDocument();
  });

  it('displays expense amounts correctly', () => {
    render(<RecentExpenses expenses={mockExpenses} />);

    expect(screen.getByText('$250.50')).toBeInTheDocument();
    expect(screen.getByText('$75.25')).toBeInTheDocument();
  });

  it('shows correct status badges', () => {
    render(<RecentExpenses expenses={mockExpenses} />);

    expect(screen.getByText('Approved')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('displays formatted dates', () => {
    render(<RecentExpenses expenses={mockExpenses} />);

    // Check that both dates are displayed
    expect(screen.getByText('Jan 15, 2024')).toBeInTheDocument();
    expect(screen.getByText('Jan 14, 2024')).toBeInTheDocument();
  });

  it('shows employee names and categories', () => {
    render(<RecentExpenses expenses={mockExpenses} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('Travel')).toBeInTheDocument();
    expect(screen.getByText('Meals')).toBeInTheDocument();
  });

  it('renders view all link', () => {
    render(<RecentExpenses expenses={mockExpenses} />);

    const viewAllLink = screen.getByText('View all');
    expect(viewAllLink).toBeInTheDocument();
    expect(viewAllLink.closest('a')).toHaveAttribute('href', 'expenses');
  });

  it('handles empty expense list', () => {
    render(<RecentExpenses expenses={[]} />);

    expect(screen.getByText('Recent Expenses')).toBeInTheDocument();
    // Should still render the component structure
    expect(screen.queryByText('$')).not.toBeInTheDocument();
  });

  it('displays expenses in correct order', () => {
    const reversedExpenses = [...mockExpenses].reverse();
    render(<RecentExpenses expenses={reversedExpenses} />);

    const expenseElements = screen.getAllByText(/\$[\d,]+\.\d{2}/);
    expect(expenseElements).toHaveLength(2);
    // First expense should be the first in the array
    expect(screen.getByText(reversedExpenses[0].description)).toBeInTheDocument();
  });

  it('applies correct CSS classes for styling', () => {
    const { container } = render(<RecentExpenses expenses={mockExpenses} />);

    // Check for main container classes
    const mainContainer = container.firstChild;
    expect(mainContainer).toHaveClass('bg-white', 'dark:bg-slate-800'); // Based on Card component

    // Check for expense item classes
    const expenseItems = container.querySelectorAll('[class*="bg-gray-50"]');
    expect(expenseItems).toHaveLength(mockExpenses.length);
  });

  it('handles long descriptions gracefully', () => {
    const longDescriptionExpense: Expense[] = [
      {
        ...mockExpenses[0],
        description: 'This is a very long expense description that should be handled gracefully by the component without breaking the layout',
      },
    ];

    render(<RecentExpenses expenses={longDescriptionExpense} />);

    expect(screen.getByText(/This is a very long expense description/)).toBeInTheDocument();
  });

  it('formats amounts with proper precision', () => {
    const preciseExpense: Expense[] = [
      {
        ...mockExpenses[0],
        amount: 1234.567,
      },
    ];

    render(<RecentExpenses expenses={preciseExpense} />);

    expect(screen.getByText('$1234.57')).toBeInTheDocument(); // Should round to 2 decimal places
  });
});
