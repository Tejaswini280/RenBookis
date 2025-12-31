import React from 'react';
import { Helmet } from 'react-helmet-async';
import { MarketingLayout } from '../components/marketing/MarketingLayout';
import { MarketingContact as MarketingContactComponent } from '../components/marketing/MarketingContact';
import { MarketingFooter } from '../components/marketing/MarketingFooter';

export const MarketingContact: React.FC = () => {
  return (
    <>
      <Helmet>
        <title>Contact Us - RenBooks | Get in Touch</title>
        <meta name="description" content="Ready to transform your bookkeeping? Contact our team to learn how RenBooks can streamline your financial operations." />
        <meta name="keywords" content="contact bookkeeping, accounting support, financial software help, customer service" />
        <link rel="canonical" href="https://renbooks.com/contact" />
      </Helmet>

      <MarketingLayout>
        <MarketingContactComponent />
        <MarketingFooter />
      </MarketingLayout>
    </>
  );
};
