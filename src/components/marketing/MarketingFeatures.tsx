import React from 'react';
import { motion } from 'framer-motion';
import {
  Receipt,
  Users,
  BarChart3,
  FileText,
  Shield,
  Zap,
  Cloud,
  Smartphone,
  Brain,
  Clock,
  CheckCircle
} from 'lucide-react';

export const MarketingFeatures: React.FC = () => {
  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Insights',
      description: 'Advanced machine learning algorithms analyze your financial data to provide actionable insights and automated categorization.',
      benefits: ['Smart expense categorization', 'Anomaly detection', 'Predictive analytics', 'Automated reporting'],
    },
    {
      icon: Receipt,
      title: 'Smart Expense Tracking',
      description: 'Effortlessly capture and organize expenses with OCR technology, receipt scanning, and intelligent data extraction.',
      benefits: ['OCR receipt scanning', 'Auto-categorization', 'Multi-currency support', 'Bulk import/export'],
    },
    {
      icon: Users,
      title: 'Team Collaboration',
      description: 'Enable seamless collaboration with role-based permissions, real-time updates, and comprehensive audit trails.',
      benefits: ['Role-based access', 'Real-time notifications', 'Audit logs', 'Team workflows'],
    },
    {
      icon: BarChart3,
      title: 'Advanced Analytics',
      description: 'Comprehensive financial dashboards with customizable reports, trend analysis, and forecasting capabilities.',
      benefits: ['Custom dashboards', 'Trend analysis', 'Budget tracking', 'Financial forecasting'],
    },
    {
      icon: Shield,
      title: 'Enterprise Security',
      description: 'Bank-grade security with end-to-end encryption, multi-factor authentication, and compliance with industry standards.',
      benefits: ['End-to-end encryption', 'MFA support', 'SOC 2 compliant', 'GDPR ready'],
    },
    {
      icon: Zap,
      title: 'Lightning Fast',
      description: 'Optimized performance with instant search, real-time updates, and seamless user experience across all devices.',
      benefits: ['Instant search', 'Real-time sync', 'Mobile optimized', 'Offline support'],
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
      },
    },
  };

  return (
    <section id="features" className="py-24 bg-gray-50 dark:bg-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-gray-100 mb-6">
            Everything You Need to
            <span className="block bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Manage Finances
            </span>
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Powerful features designed to streamline your financial operations,
            reduce manual work, and provide deep insights into your business performance.
          </p>
        </motion.div>

        {/* Features Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              variants={itemVariants}
              className="bg-white dark:bg-slate-700 rounded-lg p-6 shadow-lg hover:shadow-xl transition-shadow duration-300 group hover:scale-105 transition-transform"
            >
              <div className="flex items-center mb-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg group-hover:bg-blue-200 dark:group-hover:bg-blue-800 transition-colors duration-300">
                  <feature.icon className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="ml-4 text-xl font-semibold text-gray-900 dark:text-gray-100">
                  {feature.title}
                </h3>
              </div>

              <p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
                {feature.description}
              </p>

              <ul className="space-y-2">
                {feature.benefits.map((benefit, benefitIndex) => (
                  <motion.li
                    key={benefit}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: (index * 0.1) + (benefitIndex * 0.05) }}
                    className="flex items-center text-sm text-gray-600 dark:text-gray-400"
                  >
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                    {benefit}
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          ))}
        </motion.div>

        {/* Feature Highlights */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          viewport={{ once: true }}
          className="mt-20 grid grid-cols-1 lg:grid-cols-3 gap-8"
        >
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full mb-4">
              <Cloud className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Cloud-Native</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Access your data anywhere, anytime with our secure cloud infrastructure.
            </p>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 dark:bg-indigo-900 rounded-full mb-4">
              <Smartphone className="h-8 w-8 text-indigo-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Mobile First</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Optimized for mobile devices with native-like performance and usability.
            </p>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full mb-4">
              <Clock className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Always Available</h3>
            <p className="text-gray-600 dark:text-gray-400">
              99.9% uptime guarantee with global CDN and redundant infrastructure.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
