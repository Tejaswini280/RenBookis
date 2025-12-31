import React, { useEffect, useState, useCallback } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { MobileNavigation } from './MobileNavigation';

export const Layout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const location = useLocation();

  const toggleMobileNav = useCallback(() => {
    setMobileNavOpen(prev => !prev);
  }, []);

  const closeMobileNav = useCallback(() => {
    setMobileNavOpen(false);
  }, []);

  // Close mobile navigation on route changes
  useEffect(() => {
    closeMobileNav();
  }, [location.pathname, closeMobileNav]);

  return (
    <>
      {/* Skip Links for Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-md focus:shadow-lg [data-theme='RedAIssa']:focus:bg-[#E50914]"
      >
        Skip to main content
      </a>
      <a
        href="#navigation"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-32 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-md focus:shadow-lg"
      >
        Skip to navigation
      </a>

      <div className="flex h-screen bg-gray-50 dark:bg-slate-900 [data-theme='RedAIssa']:dark:bg-black overflow-hidden">
        {/* Desktop Sidebar - Only show on lg screens and above */}
        <div className="hidden lg:block" id="navigation" role="navigation" aria-label="Main navigation">
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        </div>

        {/* Mobile Navigation - Only show on mobile/tablet */}
        <MobileNavigation isOpen={mobileNavOpen} onClose={closeMobileNav} />

        <div className="flex-1 flex flex-col overflow-hidden min-w-0 lg:ml-0">
          <Header onMenuClick={toggleMobileNav} />

          <main
            id="main-content"
            className="flex-1 overflow-y-auto p-2 sm:p-4 md:p-6 lg:p-8 min-h-0 bg-white dark:bg-slate-900 [data-theme='RedAIssa']:dark:bg-black"
            role="main"
            aria-label="Main content"
          >
            <div className="w-full max-w-full mx-auto">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </>
  );
};