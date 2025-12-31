import React from 'react';
import { motion } from 'framer-motion';
import { MarketingNavbar } from './MarketingNavbar.tsx';
import { MarketingFooter } from './MarketingFooter.tsx';

interface MarketingLayoutProps {
  children: React.ReactNode;
}

export const MarketingLayout: React.FC<MarketingLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-white">
      <MarketingNavbar />
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        {children}
      </motion.main>
      <MarketingFooter />
    </div>
  );
};
