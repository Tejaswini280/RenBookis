import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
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
  X,
  ChevronDown,
  ChevronRight,
  Search,
  Bell,
  User
} from 'lucide-react';
import { clsx } from 'clsx';
import { useRBAC } from '../../hooks/useRBAC';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui/Button';

import { GlobalSearch } from '../search/GlobalSearch';

// Navigation organized into 5 logical hubs - same as in Sidebar.tsx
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
    icon: CreditCard,
    hub: 'finance',
    children: [
      { name: 'Expenses', href: 'expenses', page: 'expenses', icon: Receipt },
      { name: 'Billing', href: 'billing', page: 'billing', icon: CreditCard, required: 'invoice:updateStatus' },
      { name: 'Vendors', href: 'vendors', page: 'vendors', icon: Building2 },
      { name: 'Bills', href: 'bills', page: 'bills', icon: FileText },
      { name: 'Bank Reconciliation', href: 'bank-feeds', page: 'bank-feeds', icon: CreditCard, required: 'expense:approve' },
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
      { name: 'Payroll', href: 'payroll', page: 'payroll', icon: CreditCard, required: 'payroll:read' },
      { name: 'Benefits', href: 'benefits', page: 'benefits', icon: FileText, required: 'employees:read' },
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
    icon: Settings,
    hub: 'admin',
    children: [
      { name: 'Settings', href: 'settings', page: 'settings', icon: Settings, required: 'settings:update' },
      { name: 'RBAC Management', href: 'rbac', page: 'rbac', icon: Settings, required: 'rbac:manage' },
      { name: 'Multi-Company', href: 'multi-company', page: 'multi-company', icon: Settings, required: 'expense:approve' },
      { name: 'Integrations', href: 'integrations', page: 'integrations', icon: Settings },
      { name: 'SuperAdmin', href: 'superadmin', page: 'superadmin', icon: Settings },
      { name: 'Security', href: 'security', page: 'security', icon: Settings },
    ]
  },
];

// Legacy items moved to appropriate hubs - keeping minimal bottom navigation
const bottomNavigation = [
  { name: 'Notifications', href: 'notifications', page: 'notifications', icon: Bell },
];

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileNavigation: React.FC<MobileNavigationProps> = ({ isOpen, onClose }) => {
  const { canAction, canPage } = useRBAC();
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [expandedHubs, setExpandedHubs] = useState<Set<string>>(new Set(['dashboard'])); // Dashboard expanded by default
  const navRef = useRef<HTMLDivElement>(null);
  const prevPathnameRef = useRef<string>('');

  // Check if we're on mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024); // lg breakpoint
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);



  // Toggle hub expansion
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

  // Navigation is now organized into core and secondary sections
  // Core navigation is always visible, secondary is collapsible

  // Handle swipe to close
  useEffect(() => {
    if (!isOpen || !navRef.current) return;

    let startX = 0;
    let currentX = 0;
    let isDragging = false;

    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      isDragging = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;
      currentX = e.touches[0].clientX;
      const diff = startX - currentX;
      
      if (diff > 50) { // Swipe left to close
        onClose();
        isDragging = false;
      }
    };

    const handleTouchEnd = () => {
      isDragging = false;
    };

    const element = navRef.current;
    element.addEventListener('touchstart', handleTouchStart);
    element.addEventListener('touchmove', handleTouchMove);
    element.addEventListener('touchend', handleTouchEnd);

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isOpen, onClose]);

  // Close navigation on route change - but only when actually navigating to a different page
  useEffect(() => {
    const currentPathname = location.pathname;
    
    // Only close if we're actually navigating to a different page and navigation is open
    if (isOpen && prevPathnameRef.current && prevPathnameRef.current !== currentPathname) {
      // Add a delay to allow the navigation to complete
      const timeoutId = setTimeout(() => {
        onClose();
      }, 300);
      return () => clearTimeout(timeoutId);
    }
    
    // Update the previous pathname
    prevPathnameRef.current = currentPathname;
  }, [location.pathname, isOpen, onClose]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);


  const handleSearchResultClick = (result: any) => {
    setIsSearchOpen(false);
    onClose();
    // Navigate to result URL
    window.location.href = result.url;
  };


  // Only show on mobile devices
  if (!isMobile) {
    return null;
  }

  if (!isOpen) {
    return null;
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden backdrop-transition"
        onClick={onClose}
      />

      {/* Navigation Panel */}
      <div
        ref={navRef}
        className={clsx(
          'fixed inset-y-0 left-0 z-50 w-80 bg-white dark:bg-slate-900 shadow-xl transform lg:hidden sidebar-transition sidebar-container',
          {
            'translate-x-0': isOpen,
            '-translate-x-full': !isOpen,
          }
        )}
        onClick={(e) => {
          // Prevent closing when clicking inside the navigation panel
          e.stopPropagation();
        }}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <div className="flex items-center">
              <Building2 className="h-8 w-8 text-blue-600 [data-theme='RedAIssa']:text-[#E50914]" />
              <span className="ml-3 text-xl font-bold text-gray-900 dark:text-gray-100">RenBooks</span>
            </div>
            <div className="flex items-center space-x-2">
  
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
          </div>

          {/* User Profile Section */}
          <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 [data-theme='RedAIssa']:bg-[#E50914] rounded-full flex items-center justify-center">
                <User className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {user?.name || 'User'}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {user?.email || 'user@example.com'}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsSearchOpen(true)}
                className="flex-1"
              >
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsProfileOpen(true)}
                className="flex-1"
              >
                <Bell className="h-4 w-4 mr-2" />
                Notifications
              </Button>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto">
            <nav className="px-4 py-4 space-y-1" role="navigation" aria-label="Mobile navigation">
              {filteredNav.map((item) => (
                <div key={item.name} className="mb-2">
                  {/* Hub Header */}
                  {item.children ? (
                    <div
                      onClick={() => toggleHub(item.hub)}
                      className={clsx(
                        'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200 cursor-pointer',
                        {
                          'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] text-[#E50914] dark:bg-[rgba(229,9,20,0.1)] dark:text-[#E50914])': expandedHubs.has(item.hub),
                          'text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-white': !expandedHubs.has(item.hub),
                        }
                      )}
                      aria-expanded={expandedHubs.has(item.hub)}
                      aria-controls={`${item.hub}-navigation`}
                    >
                      <item.icon className="h-5 w-5 mr-3 flex-shrink-0" aria-hidden="true" />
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
                      aria-current={location.pathname.endsWith('/' + item.href) ? 'page' : undefined}
                    >
                      <item.icon className="h-5 w-5 mr-3 flex-shrink-0" aria-hidden="true" />
                      <span className="flex-1">{item.name}</span>
                    </NavLink>
                  )}

                  {/* Hub Children */}
                  {item.children && expandedHubs.has(item.hub) && (
                    <div 
                      id={`${item.hub}-navigation`}
                      className="ml-6 mt-1 space-y-1"
                    >
                      {item.children.map((child: any) => (
                        <NavLink
                          key={child.name}
                          to={child.href}
                          onClick={onClose}
                          className={({ isActive }) =>
                            clsx(
                              'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
                              {
                                'bg-blue-50 text-blue-700 border-r-2 border-blue-600 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-500 [data-theme="RedAIssa"]:(bg-[rgba(229,9,20,0.05)] text-[#E50914] border-[#E50914] dark:bg-[rgba(229,9,20,0.1)] dark:text-[#E50914] dark:border-[#E50914])': isActive,
                                'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-slate-800 dark:hover:text-white': !isActive,
                              }
                            )
                          }
                          aria-current={location.pathname.endsWith('/' + child.href) ? 'page' : undefined}
                        >
                          <child.icon className="h-4 w-4 mr-3 flex-shrink-0" aria-hidden="true" />
                          {child.name}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {/* Bottom Navigation */}
              {filteredBottom.length > 0 && (
                <div className="pt-4 border-t border-gray-200 dark:border-slate-700">
                  <div className="space-y-1" role="list">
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
                        aria-current={location.pathname.endsWith('/' + item.href) ? 'page' : undefined}
                      >
                        <item.icon className="h-5 w-5 mr-3" aria-hidden="true" />
                        {item.name}
                      </NavLink>
                    ))}
                  </div>
                </div>
              )}
            </nav>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200">
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <User className="h-4 w-4 mr-3" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>

      {/* Global Search Modal */}
      <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onResultClick={handleSearchResultClick}
      />

      {/* Profile Modal (placeholder) */}
      {isProfileOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Notifications</h3>
            <p className="text-gray-600 mb-4">No new notifications</p>
            <Button onClick={() => setIsProfileOpen(false)}>Close</Button>
          </div>
        </div>
      )}
    </>
  );
};
