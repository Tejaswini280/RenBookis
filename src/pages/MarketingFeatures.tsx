import React from 'react';
import { Helmet } from 'react-helmet-async';
import { MarketingLayout } from '../components/marketing/MarketingLayout';
import { MarketingFeatures as MarketingFeaturesComponent } from '../components/marketing/MarketingFeatures';
import { MarketingFooter } from '../components/marketing/MarketingFooter';

export const MarketingFeatures: React.FC = () => {
  return (
    <>
      <Helmet>
        <title>Features - RenBooks | AI-Powered Bookkeeping Solutions</title>
        <meta name="description" content="Discover powerful features including AI-powered expense tracking, real-time analytics, automated workflows, and comprehensive financial insights." />
        <meta name="keywords" content="expense tracking, AI bookkeeping, financial analytics, automated workflows, real-time insights" />
        <link rel="canonical" href="https://renbooks.com/features" />
      </Helmet>

      <MarketingLayout>
        <MarketingFeaturesComponent />
        <MarketingFooter />
      </MarketingLayout>
    </>
  );
};
