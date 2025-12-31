import React, { createContext, useContext, ReactNode } from 'react';

interface TabsContextType {
  activeTab: string;
  setActiveTab: (value: string) => void;
}

const TabsContext = createContext<TabsContextType | undefined>(undefined);

const useTabsContext = () => {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('TabsTrigger/TabsContent must be used within Tabs');
  }
  return context;
};

interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ value, onValueChange, children, className = '' }) => {
  return (
    <TabsContext.Provider value={{ activeTab: value, setActiveTab: onValueChange }}>
      <div className={className}>
        {children}
      </div>
    </TabsContext.Provider>
  );
};

interface TabsListProps {
  children: ReactNode;
  className?: string;
}

export const TabsList: React.FC<TabsListProps> = ({ children, className = '' }) => {
  // Check if className contains grid classes
  const usesGrid = className.includes('grid');
  const baseClasses = usesGrid
    ? 'bg-gray-100 dark:bg-slate-800 p-1 rounded-lg overflow-hidden'
    : 'flex bg-gray-100 dark:bg-slate-800 p-1 rounded-lg overflow-hidden';

  return (
    <div className={`${baseClasses} ${className}`}>
      {React.Children.map(children, (child) =>
        React.isValidElement(child) ? React.cloneElement(child as React.ReactElement<any>) : child
      )}
    </div>
  );
};

interface TabsTriggerProps {
  value: string;
  children: ReactNode;
  className?: string;
}

export const TabsTrigger: React.FC<TabsTriggerProps> = ({ value, children, className = '' }) => {
  const { activeTab, setActiveTab } = useTabsContext();
  const isActive = activeTab === value;

  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setActiveTab(value);
      }}
      className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 cursor-pointer relative ${
        isActive
          ? 'bg-white text-blue-600 dark:bg-slate-700 dark:text-blue-400 shadow-sm border-b-2 border-blue-600 dark:border-blue-400 z-10'
          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50 dark:text-gray-300 dark:hover:text-white dark:hover:bg-slate-700'
      } ${className}`}
    >
      {children}
    </button>
  );
};

interface TabsContentProps {
  value: string;
  children: ReactNode;
  className?: string;
}

export const TabsContent: React.FC<TabsContentProps> = ({ value, children, className = '' }) => {
  const { activeTab } = useTabsContext();

  if (activeTab !== value) return null;

  return (
    <div className={className}>
      {children}
    </div>
  );
};
