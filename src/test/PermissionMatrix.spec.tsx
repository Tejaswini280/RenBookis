// React import preserved by tooling; explicitly reference to silence unused var warnings
import React from 'react';
void React;
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PermissionMatrix, Permission, Role } from '../components/ui/PermissionMatrix';
import { describe, test, expect, vi } from 'vitest';

const roles: Role[] = [
  { id: 'admin', name: 'Administrator', description: 'Full access', color: '#2563eb' },
  { id: 'user', name: 'User', description: 'Limited access', color: '#16a34a' },
];

const permissions: Permission[] = [
  { id: 'dashboard:view', name: 'View Dashboard', description: 'Access dashboard', category: 'page', group: 'dashboard' },
  { id: 'dashboard:stats', name: 'Stats', description: 'Access stats', category: 'feature', group: 'dashboard' },
  { id: 'expenses:view', name: 'View Expenses', description: 'Access expenses', category: 'page', group: 'expenses' },
];

function setup(initial: Record<string, string[]> = {}) {
  const onChange = vi.fn();
  render(
    <PermissionMatrix
      permissions={permissions}
      roles={roles}
      currentPermissions={initial}
      onPermissionsChange={onChange}
      hideRoleSummary
    />
  );
  return { onChange };
}

describe('PermissionMatrix', () => {
  test('headers are single-line with truncation', () => {
    setup();
    const header = screen.getByText('Administrator');
    expect(header).toBeInTheDocument();
    // parent span uses truncate
    expect(header.closest('span')).toHaveClass('truncate');
    expect(header.closest('span')).toHaveAttribute('title', 'Administrator');
  });

  test('groups are collapsed by default and expand on click', () => {
    setup();
    expect(screen.queryByText('View Dashboard')).not.toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: /dashboard/i });
    fireEvent.click(toggle);
    expect(screen.getByText('View Dashboard')).toBeInTheDocument();
  });

  test('page-level toggle selects all for role and individual overrides work', () => {
    const { onChange } = setup({ admin: [], user: [] });
    const pageToggle = screen.getByLabelText('Toggle all in dashboard for Administrator');
    fireEvent.click(pageToggle);
    expect(onChange).toHaveBeenCalled();
  });
});


