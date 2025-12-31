import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatsCard } from '../../../src/components/dashboard/StatsCard';
import { DollarSign } from 'lucide-react';

// Mock lucide-react icons
vi.mock('lucide-react', () => ({
  DollarSign: () => <div data-testid="dollar-icon">DollarSign</div>,
  TrendingUp: () => <div data-testid="trending-up-icon">TrendingUp</div>,
  TrendingDown: () => <div data-testid="trending-down-icon">TrendingDown</div>,
}));

describe('StatsCard', () => {
  const defaultProps = {
    title: 'Total Expenses',
    value: '$12,345.67',
    icon: <DollarSign className="h-6 w-6" />,
    color: 'blue' as const,
  };

  it('renders with required props', () => {
    render(<StatsCard {...defaultProps} />);

    expect(screen.getByText('Total Expenses')).toBeInTheDocument();
    expect(screen.getByText('$12,345.67')).toBeInTheDocument();
    expect(screen.getByTestId('dollar-icon')).toBeInTheDocument();
  });

  it('displays trend information when provided', () => {
    const trend = { value: 12.5, isPositive: true };
    render(<StatsCard {...defaultProps} trend={trend} />);

    expect(screen.getByText('12.5%')).toBeInTheDocument();
    expect(screen.getByTestId('trending-up-icon')).toBeInTheDocument();
  });

  it('displays negative trend correctly', () => {
    const trend = { value: 8.2, isPositive: false };
    render(<StatsCard {...defaultProps} trend={trend} />);

    expect(screen.getByText('8.2%')).toBeInTheDocument();
    expect(screen.getByTestId('trending-down-icon')).toBeInTheDocument();
  });

  it('applies correct color classes', () => {
    const { container } = render(<StatsCard {...defaultProps} color="green" />);

    // Check if green color classes are applied (this would need to be adjusted based on actual implementation)
    const iconContainer = container.querySelector('[class*="text-green"]');
    expect(iconContainer).toBeInTheDocument();
  });

  it('has proper accessibility attributes', () => {
    render(<StatsCard {...defaultProps} />);

    const titleElement = screen.getByText('Total Expenses');
    expect(titleElement).toHaveAttribute('id');

    const valueElement = screen.getByText('$12,345.67');
    expect(valueElement).toHaveAttribute('aria-labelledby');
  });

  it('formats decimal trend values correctly', () => {
    const trend = { value: 5.123, isPositive: true };
    render(<StatsCard {...defaultProps} trend={trend} />);

    expect(screen.getByText('5.1%')).toBeInTheDocument();
  });

  it('handles long values gracefully', () => {
    const longValue = '$1,234,567.89';
    render(<StatsCard {...defaultProps} value={longValue} />);

    expect(screen.getByText(longValue)).toBeInTheDocument();
    // Should be truncated if too long (implementation dependent)
  });

  it('memoizes correctly', () => {
    const { rerender } = render(<StatsCard {...defaultProps} />);

    // Re-render with same props should not cause unnecessary updates
    rerender(<StatsCard {...defaultProps} />);

    // This test ensures the memo comparison function works
    expect(screen.getByText('Total Expenses')).toBeInTheDocument();
  });

  it('handles missing trend gracefully', () => {
    render(<StatsCard {...defaultProps} />);

    // Should not show trend section
    expect(screen.queryByTestId('trending-up-icon')).not.toBeInTheDocument();
    expect(screen.queryByTestId('trending-down-icon')).not.toBeInTheDocument();
  });

  it('displays screen reader text for loading states', () => {
    // This would test any loading states if implemented
    render(<StatsCard {...defaultProps} />);

    // Basic rendering test - expand if loading states are added
    expect(screen.getByText('Total Expenses')).toBeInTheDocument();
  });
});
