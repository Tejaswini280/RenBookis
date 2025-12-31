import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  Users,
  FileText,
  Settings,
  CreditCard,
  BarChart3,
  TrendingUp,
  Building2,
  Clock,
  Shield,
  Bell,
  Network,
  ChevronDown,
  ChevronRight,
  DollarSign,
  Heart,
  // Calendar
} from 'lucide-react';
import { clsx } from 'clsx';
import { useRBAC } from '../../hooks/useRBAC';


// Navigation organized into 5 logical hubs
const navigation = [
  // Hub 1: Dashboard (Executive Overview)
  {
    name: 'Dashboard',
    href: 'dashboard',
    page: 'dashboard',
    icon: LayoutDashboard,
    hub: 'dashboard'
  },

  // Hub 2: Finance (Consolidated Financial Operations)
  {
    name: 'Finance',
    href: 'finance',
    page: 'finance',
    icon: DollarSign,
    hub: 'finance',
    children: [
      { name: 'Expenses', href: 'expenses', page: 'expenses', icon: Receipt },
      { name: 'Billing', href: 'billing', page: 'billing', icon: CreditCard, required: 'invoice:updateStatus' },
      { name: 'Vendors', href: 'vendors', page: 'vendors', icon: Building2 },
      { name: 'Bills', href: 'bills', page: 'bills', icon: FileText },
      { name: 'Bank Reconciliation', href: 'bank', page: 'bank', icon: CreditCard, required: 'expense:approve' },
      { name: 'Reports', href: 'reports', page: 'reports', icon: BarChart3, required: 'expense:approve' },
      { name: 'Advanced Analytics', href: 'advanced-analytics', page: 'advanced-analytics', icon: TrendingUp, required: 'expense:approve' },
    ]
  },

  // Hub 3: People (HR & Workforce Management)
  {
    name: 'People',
    href: 'people',
    page: 'people',
    icon: Users,
    hub: 'people',
    children: [
      { name: 'Employees', href: 'employees', page: 'employees', icon: Users, required: 'leave:approve' },
      { name: 'Time Tracking', href: 'time-tracking', page: 'time-tracking', icon: Clock },
      { name: 'Work Tracking', href: 'work-tracking', page: 'work-tracking', icon: Clock, required: 'session:read' },
      { name: 'Payroll', href: 'payroll', page: 'payroll', icon: DollarSign, required: 'payroll:read' },
      { name: 'Benefits', href: 'benefits', page: 'benefits', icon: Heart, required: 'employees:read' },
      { name: 'Analytics Dashboard', href: 'analytics-dashboard', page: 'analytics-dashboard', icon: BarChart3, required: 'employees:read' },
    ]
  },

  // Hub 4: Projects (Project & Resource Management)
  {
    name: 'Projects',
    href: 'projects',
    page: 'projects',
    icon: Building2,
    hub: 'projects',
    children: [
      { name: 'Project Management', href: 'projects', page: 'projects', icon: Building2, required: 'expense:approve' },
      { name: 'Resource Allocation', href: 'resources', page: 'resources', icon: Users },
      { name: 'Time Allocation', href: 'project-time', page: 'project-time', icon: Clock },
      { name: 'Documents', href: 'project-docs', page: 'project-docs', icon: FileText },
      { name: 'Project Analytics', href: 'project-analytics', page: 'project-analytics', icon: TrendingUp },
    ]
  },

  // Hub 5: Admin (System Administration)
  {
    name: 'Admin',
    href: 'admin',
    page: 'admin',
    icon: Shield,
    hub: 'admin',
    children: [
      { name: 'Settings', href: 'settings', page: 'settings', icon: Settings, required: 'settings:update' },
      { name: 'RBAC Management', href: 'rbac', page: 'rbac', icon: Shield, required: 'rbac:manage' },
      { name: 'Companies', href: 'companies', page: 'companies', icon: Building2, required: 'expense:approve' },
      { name: 'Multi-Company', href: 'multi-company', page: 'multi-company', icon: Network, required: 'expense:approve' },
      { name: 'Integrations', href: 'integrations', page: 'integrations', icon: Settings },
      { name: 'SuperAdmin', href: 'superadmin', page: 'superadmin', icon: Shield },
      { name: 'Security', href: 'security', page: 'security', icon: Shield },
    ]
  },
];

// Legacy items moved to appropriate hubs - keeping minimal bottom navigation
const bottomNavigation = [
  { name: 'Notifications', href: 'notifications', page: 'notifications', icon: Bell },
];

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { canAction, canPage } = useRBAC();
  const [expandedHubs, setExpandedHubs] = useState<Set<string>>(new Set(['dashboard'])); // Dashboard expanded by default

  const toggleHub = (hubName: string) => {
    const newExpanded = new Set(expandedHubs);
    if (newExpanded.has(hubName)) {
      newExpanded.delete(hubName);
    } else {
      newExpanded.add(hubName);
    }
    setExpandedHubs(newExpanded);
  };

  // Filter navigation items based on permissions
  // Avoid mutating the static navigation structure when filtering children
  const filteredNav = navigation.map((item: any) => ({ ...item, children: item.children ? [...item.children] : undefined })).filter((item: any) => {
    // Check hub-level permission first
    if (!canPage(item.page)) return false;

    // Filter children based on their permissions
    if (item.children) {
      item.children = item.children.filter((child: any) =>
        canPage(child.page) && (!child.required || canAction(child.required as any))
      );
      // Keep hub if it has accessible children or is accessible itself
      return item.children.length > 0;
    }

    return true;
  });

  const filteredBottom = bottomNavigation.filter((item: any) =>
    canPage(item.page) && (!item.required || canAction(item.required as any))
  );
  return (
    <>
      {/* Mobile backdrop - Only show on mobile/tablet */}
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden" onClick={onClose} />
      )}

      {/* Sidebar - Only render on lg screens and above */}
      <div className="hidden lg:block">
        <div
          className={clsx(
            'fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:h-screen',
            {
              'translate-x-0': isOpen,
              '-translate-x-full': !isOpen,
            }
          )}
        >
          <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-slate-800 flex-shrink-0">
              <div className="flex items-center">
                <Building2 className="h-8 w-8 text-blue-600 [data-theme='RedAIssa']:text-[#E50914]" />
                <span className="ml-3 text-xl font-bold text-gray-900 dark:text-gray-100">RenBooks</span>
              </div>
            </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto">
            <nav className="px-4 py-6 space-y-1">
              {filteredNav.map((item) => (
                <div key={item.name}>
                  {/* Hub Header */}
                  {item.children ? (
                    <div
                      onClick={() => toggleHub(item.hub)}
                      data-testid={`nav-${item.hub}`}
                      className={clsx(
                        'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200 cursor-pointer',
                        {
                          'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] text-[#E50914] dark:bg-[rgba(229,9,20,0.1)] dark:text-[#E50914])': expandedHubs.has(item.hub),
                          'text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-white': !expandedHubs.has(item.hub),
                        }
                      )}
                    >
                      <item.icon className="h-5 w-5 mr-3 flex-shrink-0" />
                      <span className="flex-1">{item.name}</span>
                      <div className="ml-2">
                        {expandedHubs.has(item.hub) ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </div>
                    </div>
                  ) : (
                    <NavLink
                      to={item.href}
                      onClick={onClose}
                      className={({ isActive }) =>
                        clsx(
                          'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
                          {
                            'bg-blue-50 text-blue-700 border-r-2 border-blue-600 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-500 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] text-[#E50914] border-[#E50914] dark:bg-[rgba(229,9,20,0.1)] dark:text-[#E50914] dark:border-[#E50914])': isActive,
                            'text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-white': !isActive,
                          }
                        )
                      }
                    >
                      <item.icon className="h-5 w-5 mr-3 flex-shrink-0" />
                      <span className="flex-1">{item.name}</span>
                    </NavLink>
                  )}

                  {/* Hub Children */}
                  {item.children && expandedHubs.has(item.hub) && (
                    <div className="ml-6 mt-1 space-y-1">
                      {item.children.map((child: any) => (
                        <NavLink
                          key={child.name}
                          to={child.href}
                          onClick={onClose}
                          data-testid={`nav-${child.page}`}
                          className={({ isActive }) =>
                            clsx(
                              'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
                              {
                                'bg-blue-50 text-blue-700 border-r-2 border-blue-600 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-500 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] text-[#E50914] border-[#E50914] dark:bg-[rgba(229,9,20,0.1)] dark:text-[#E50914] dark:border-[#E50914])': isActive,
                                'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-slate-800 dark:hover:text-white': !isActive,
                              }
                            )
                          }
                        >
                          <child.icon className="h-4 w-4 mr-3 flex-shrink-0" />
                          {child.name}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </nav>
          </div>

          {/* Bottom Navigation */}
          <div className="px-4 pb-6 space-y-1 border-t border-gray-200 dark:border-slate-800 pt-6 flex-shrink-0">
            {filteredBottom.map((item: any) => (
              <NavLink
                key={item.name}
                to={item.href}
                onClick={onClose}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
                    {
                      'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] text-[#E50914] dark:bg-[rgba(229,9,20,0.1)] dark:text-[#E50914])': isActive,
                      'text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-white': !isActive,
                    }
                  )
                }
              >
                <item.icon className="h-5 w-5 mr-3" />
                {item.name}
              </NavLink>
            ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};