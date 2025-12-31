import React, { useEffect } from 'react';
import { MarketingLayout } from '../components/marketing/MarketingLayout';
import { MarketingHero } from '../components/marketing/MarketingHero';
import { MarketingFeatures } from '../components/marketing/MarketingFeatures';
import { MarketingPricing } from '../components/marketing/MarketingPricing';
import { MarketingAbout } from '../components/marketing/MarketingAbout';
import { MarketingContact } from '../components/marketing/MarketingContact';
import { Helmet } from 'react-helmet-async';

export const MarketingHome: React.FC = () => {
  useEffect(() => {
    // Add structured data for SEO
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "name": "RenBooks",
      "description": "AI-powered bookkeeping platform for modern businesses",
      "url": "https://renbooks.ai",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "Web",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD",
        "description": "Free tier available, paid plans start at $24/month"
      },
      "creator": {
        "@type": "Organization",
        "name": "RenBooks",
        "url": "https://renbooks.ai"
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": "4.9",
        "ratingCount": "2500"
      }
    });
    document.head.appendChild(script);

    return () => {
      document.head.removeChild(script);
    };
  }, []);

  return (
    <MarketingLayout>
      <Helmet>
        <title>RenBooks - Modern Bookkeeping Reimagined | AI-Powered Expense Management</title>
        <meta
          name="description"
          content="Streamline your financial operations with AI-powered expense tracking, intelligent insights, and real-time collaboration. Modern bookkeeping platform for growing businesses."
        />
        <meta name="keywords" content="bookkeeping, expense management, financial software, AI accounting, business finance, expense tracking" />
        <meta name="author" content="RenBooks" />

        {/* Open Graph / Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://renbooks.ai/" />
        <meta property="og:title" content="RenBooks - Modern Bookkeeping Reimagined" />
        <meta
          property="og:description"
          content="AI-powered bookkeeping platform for modern businesses. Track expenses, manage invoices, and gain financial insights instantly."
        />
        <meta property="og:image" content="https://renbooks.ai/og-image.jpg" />

        {/* Twitter */}
        <meta property="twitter:card" content="summary_large_image" />
        <meta property="twitter:url" content="https://renbooks.ai/" />
        <meta property="twitter:title" content="RenBooks - Modern Bookkeeping Reimagined" />
        <meta
          property="twitter:description"
          content="AI-powered bookkeeping platform for modern businesses."
        />
        <meta property="twitter:image" content="https://renbooks.ai/og-image.jpg" />

        {/* Additional SEO */}
        <link rel="canonical" href="https://renbooks.ai/" />
        <meta name="robots" content="index, follow" />
        <meta name="language" content="English" />
        <meta name="revisit-after" content="7 days" />
        <meta name="theme-color" content="#3b82f6" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />

        {/* Favicon */}
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />

        {/* Preconnect to external domains for performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </Helmet>

      <main>
        <MarketingHero />
        <MarketingFeatures />
        <MarketingPricing />
        <MarketingAbout />
        <MarketingContact />
      </main>
    </MarketingLayout>
  );
};
