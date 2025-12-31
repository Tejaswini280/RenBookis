import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

interface UseTabUrlSyncOptions {
  defaultTab?: string;
  tabParam?: string;
  validTabs?: string[];
  onTabChange?: (tab: string) => void;
}

/**
 * Custom hook for synchronizing tab state with URL parameters
 * Provides consistent navigation and deep linking support
 */
export const useTabUrlSync = (options: UseTabUrlSyncOptions = {}) => {
  const {
    defaultTab = 'dashboard',
    tabParam = 'tab',
    validTabs = [],
    onTabChange
  } = options;

  const [searchParams, setSearchParams] = useSearchParams();
  const isUpdatingFromUrl = useRef(false);

  const [currentTab, setCurrentTab] = useState<string>(() => {
    const urlTab = searchParams.get(tabParam);
    if (urlTab && (!validTabs.length || validTabs.includes(urlTab))) {
      return urlTab;
    }
    return defaultTab;
  });


  // Sync URL with current tab state (delayed to prevent conflicts)
  useEffect(() => {
    // Skip if we're currently updating from URL to prevent conflicts
    if (isUpdatingFromUrl.current) {
      return;
    }

    const currentUrlTab = searchParams.get(tabParam);

    // If URL tab is different from current tab, update URL after a delay
    if (currentUrlTab !== currentTab) {
      const timeoutId = setTimeout(() => {
        const newParams = new URLSearchParams(searchParams);

        if (currentTab === defaultTab) {
          // Remove parameter if it's the default tab
          newParams.delete(tabParam);
        } else {
          newParams.set(tabParam, currentTab);
        }

        setSearchParams(newParams, { replace: true });
      }, 100); // Longer delay to ensure state is stable

      return () => clearTimeout(timeoutId);
    }
  }, [currentTab, defaultTab, tabParam, searchParams, setSearchParams]);

  // Listen for URL changes (browser back/forward, direct links)
  useEffect(() => {
    const urlTab = searchParams.get(tabParam);

    if (urlTab && urlTab !== currentTab) {
      // Validate tab if validation is enabled
      if (!validTabs.length || validTabs.includes(urlTab)) {
        isUpdatingFromUrl.current = true;
        setCurrentTab(urlTab);
        onTabChange?.(urlTab);
        // Reset the flag after a short delay to allow the URL sync effect to run
        setTimeout(() => {
          isUpdatingFromUrl.current = false;
        }, 0);
      } else {
        // Invalid tab in URL, redirect to default
        const newParams = new URLSearchParams(searchParams);
        newParams.delete(tabParam);
        setSearchParams(newParams, { replace: true });
        isUpdatingFromUrl.current = true;
        setCurrentTab(defaultTab);
        onTabChange?.(defaultTab);
        setTimeout(() => {
          isUpdatingFromUrl.current = false;
        }, 0);
      }
    } else if (!urlTab && currentTab !== defaultTab) {
      // URL has no tab param but we're not on default, sync to default
      isUpdatingFromUrl.current = true;
      setCurrentTab(defaultTab);
      onTabChange?.(defaultTab);
      setTimeout(() => {
        isUpdatingFromUrl.current = false;
      }, 0);
    }
  }, [searchParams, tabParam, currentTab, defaultTab, validTabs, setSearchParams, onTabChange]);

  const setTab = (tab: string) => {
    if (validTabs.length && !validTabs.includes(tab)) {
      console.warn(`Invalid tab: ${tab}. Valid tabs:`, validTabs);
      return;
    }

    setCurrentTab(tab);
    onTabChange?.(tab);
  };

  const resetToDefault = () => {
    setTab(defaultTab);
  };

  return {
    currentTab,
    setTab,
    resetToDefault,
    isDefaultTab: currentTab === defaultTab
  };
};
