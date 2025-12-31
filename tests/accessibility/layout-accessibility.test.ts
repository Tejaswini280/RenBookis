import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Layout } from '../../src/components/layout/Layout';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../../src/hooks/useAuth';

describe('Layout Accessibility', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  it('should include skip links for keyboard navigation', () => {
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter>
            <Layout />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    // Check for skip links
    const skipToMain = container.querySelector('a[href="#main-content"]');
    const skipToNav = container.querySelector('a[href="#navigation"]');

    expect(skipToMain).toBeInTheDocument();
    expect(skipToNav).toBeInTheDocument();
    expect(skipToMain).toHaveClass('sr-only');
    expect(skipToNav).toHaveClass('sr-only');
  });

  it('should have proper semantic roles and landmarks', () => {
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter>
            <Layout />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    // Check for main landmark
    const mainElement = container.querySelector('main[role="main"]');
    expect(mainElement).toBeInTheDocument();
    expect(mainElement).toHaveAttribute('id', 'main-content');
    expect(mainElement).toHaveAttribute('aria-label', 'Main content');

    // Check for navigation landmark
    const navElement = container.querySelector('[role="navigation"]');
    expect(navElement).toBeInTheDocument();
    expect(navElement).toHaveAttribute('id', 'navigation');
    expect(navElement).toHaveAttribute('aria-label', 'Main navigation');
  });

  it('should have focusable skip links that become visible on focus', () => {
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter>
            <Layout />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    const skipLink = container.querySelector('a[href="#main-content"]') as HTMLElement;

    // Initially should be screen reader only
    expect(skipLink).toHaveClass('sr-only');
    expect(skipLink).toHaveClass('focus:not-sr-only');

    // Should have proper focus styling
    expect(skipLink).toHaveClass('focus:absolute');
    expect(skipLink).toHaveClass('focus:z-50');
    expect(skipLink).toHaveClass('focus:bg-blue-600');
    expect(skipLink).toHaveClass('focus:text-white');
  });
});
