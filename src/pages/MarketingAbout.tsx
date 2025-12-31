import React from 'react';
import { Helmet } from 'react-helmet-async';
import { MarketingLayout } from '../components/marketing/MarketingLayout';
import { MarketingAbout as MarketingAboutComponent } from '../components/marketing/MarketingAbout';
import { MarketingFooter } from '../components/marketing/MarketingFooter';

export const MarketingAbout: React.FC = () => {
  return (
    <>
      <Helmet>
        <title>About RenBooks - Modern Bookkeeping Reimagined</title>
        <meta name="description" content="Learn about RenBooks' mission to revolutionize bookkeeping with AI-powered automation, real-time insights, and modern financial management." />
        <meta name="keywords" content="bookkeeping, accounting software, financial management, AI automation, business finance" />
        <link rel="canonical" href="https://renbooks.com/about" />
      </Helmet>

      <MarketingLayout>
        <MarketingAboutComponent />
        <MarketingFooter />
      </MarketingLayout>
    </>
  );
};
