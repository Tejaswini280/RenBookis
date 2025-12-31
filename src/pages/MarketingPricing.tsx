import React from 'react';
import { Helmet } from 'react-helmet-async';
import { MarketingLayout } from '../components/marketing/MarketingLayout';
import { MarketingPricing as MarketingPricingComponent } from '../components/marketing/MarketingPricing';
import { MarketingFooter } from '../components/marketing/MarketingFooter';

export const MarketingPricing: React.FC = () => {
  return (
    <>
      <Helmet>
        <title>Pricing - RenBooks | Transparent Bookkeeping Solutions</title>
        <meta name="description" content="Choose the perfect plan for your business. Transparent pricing with no hidden fees. Start free and scale as you grow." />
        <meta name="keywords" content="bookkeeping pricing, accounting software pricing, business finance pricing, subscription plans" />
        <link rel="canonical" href="https://renbooks.com/pricing" />
      </Helmet>

      <MarketingLayout>
        <MarketingPricingComponent />
        <MarketingFooter />
      </MarketingLayout>
    </>
  );
};
